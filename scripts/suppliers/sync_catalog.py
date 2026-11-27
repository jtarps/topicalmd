#!/usr/bin/env python3
"""Merge supplier listings into our catalog and (optionally) Sanity.

Replaces the old manual flow (copy supplier listings into Excel, upload to Shopify).

For every supplier listing in data/suppliers/<key>.json:
  1. Match it to an existing product in data/products.json (GTIN, then supplier id, then fuzzy name),
     or create a new catalog entry.
  2. Estimate our cost  = supplier retail × (1 − provider_discount_pct[supplier])
     (or use supplier_cost_cad if you have typed the real cost in).
  3. Set our price      = supplier retail × (1 − undercut_pct), rounded to .99
  4. Enable the product in the store only if margin ≥ min_margin_pct AND ≥ min_margin_cad,
     the item is in stock, and the price is within [min_price_cad, max_price_cad].
  5. Where several suppliers carry the same product, pick the cheapest in-stock one.

Usage:
    python -m scripts.suppliers.sync_catalog            # update data/products.json only
    python -m scripts.suppliers.sync_catalog --push     # also upsert into Sanity
    python -m scripts.suppliers.sync_catalog --report   # print margin table, change nothing
"""

from __future__ import annotations

import argparse
import json
import logging
import math
import re
import sys
from datetime import datetime, timezone
from difflib import SequenceMatcher
from pathlib import Path
from typing import Dict, List, Optional

from slugify import slugify

ROOT = Path(__file__).resolve().parent.parent.parent
PRODUCTS_PATH = ROOT / "data" / "products.json"
SUPPLIERS_DIR = ROOT / "data" / "suppliers"
RULES_PATH = SUPPLIERS_DIR / "pricing_rules.json"

log = logging.getLogger(__name__)


# ── helpers ───────────────────────────────────────────────────────────────
def _norm(s: str) -> str:
    s = s.lower()
    s = re.sub(r"\(.*?\)", " ", s)
    s = s.replace("/", " ").replace("-", " ")
    s = re.sub(r"\b(ml|g|oz|tube|bottle|jar|roll on|roll-on|pump|spray|professional|pro)\b", " ", s)
    s = re.sub(r"[^a-z0-9 ]", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def _size_tokens(s: str) -> set:
    return set(re.findall(r"\d+(?:\.\d+)?\s?(?:ml|g|oz)", s.lower().replace(" ", "")))


def name_similarity(a: str, b: str) -> float:
    base = SequenceMatcher(None, _norm(a), _norm(b)).ratio()
    sa, sb = _size_tokens(a), _size_tokens(b)
    if sa and sb and not (sa & sb):
        base -= 0.25  # same product family but different size is a different SKU
    return base


def round_price(x: float, ending: float) -> float:
    whole = math.floor(x)
    cand = whole + ending
    if cand > x:
        cand -= 1
    return round(max(cand, ending), 2)


def extract_size(name: str) -> Optional[str]:
    m = re.search(r"(\d+(?:\.\d+)?\s?(?:ml|g|oz|L))(?:\s*/\s*(\d+(?:\.\d+)?\s?(?:ml|g|oz)))?", name, re.I)
    if not m:
        return None
    return m.group(0).strip()


# ── core ─────────────────────────────────────────────────────────────────
def load_rules() -> dict:
    return json.load(open(RULES_PATH))


def load_products() -> dict:
    return json.load(open(PRODUCTS_PATH))


def load_listings() -> List[dict]:
    out: List[dict] = []
    for f in sorted(SUPPLIERS_DIR.glob("*.json")):
        if f.name in ("pricing_rules.json", "contacts.json") or f.name.startswith("example"):
            continue
        data = json.load(open(f))
        out.extend(data.get("listings", []))
    return out


def price_for(listing: dict, rules: dict, known_cost: Optional[float]) -> dict:
    retail = listing.get("retail_cad")
    if not retail:
        return {"enabled": False, "reason": "no public price"}
    discounts = rules.get("provider_discount_pct") or {}
    disc = discounts.get(listing["supplier"], discounts.get("_default", 0.0)) or 0.0
    cost = known_cost if known_cost else round(retail * (1 - disc), 2)
    price = round_price(retail * (1 - rules.get("undercut_pct", 0.0)), rules.get("price_ending", 0.99))
    margin = price - cost
    margin_pct = margin / cost if cost else 0
    ok = True
    reason = "ok"
    if not listing.get("in_stock", True):
        ok, reason = False, "out of stock at supplier"
    elif price < rules.get("min_price_cad", 0):
        ok, reason = False, f"price {price} below min"
    elif price > rules.get("max_price_cad", 1e9):
        ok, reason = False, f"price {price} above max"
    elif margin < rules.get("min_margin_cad", 0) or margin_pct < rules.get("min_margin_pct", 0):
        ok, reason = False, f"margin {margin:.2f} ({margin_pct:.0%}) too thin — set provider_discount_pct for {listing['supplier']}"
    return {
        "enabled": ok,
        "reason": reason,
        "price_cad": price,
        "compare_at_cad": listing.get("list_cad") or retail,
        "supplier_retail_cad": retail,
        "supplier_cost_cad": cost,
        "margin_cad": round(margin, 2),
        "margin_pct": round(margin_pct, 3),
    }


def find_match(listing: dict, products: List[dict], threshold: float) -> Optional[dict]:
    gtin = listing.get("gtin")
    if gtin:
        for p in products:
            if (p.get("store") or {}).get("gtin") == gtin:
                return p
    for p in products:
        st = p.get("store") or {}
        if st.get("supplier") == listing["supplier"] and st.get("supplier_product_id") == listing["supplier_product_id"]:
            return p
        for alt in p.get("supplier_offers", []):
            if alt.get("supplier") == listing["supplier"] and alt.get("supplier_product_id") == listing["supplier_product_id"]:
                return p
    best, best_score = None, 0.0
    for p in products:
        score = name_similarity(listing["name"], p["product_name"])
        if score > best_score:
            best, best_score = p, score
    return best if best_score >= threshold else None


def new_product_from_listing(listing: dict) -> dict:
    name = listing["name"]
    return {
        "product_name": name,
        "brand": listing.get("brand") or "",
        "type": "",
        "active_ingredient": "",
        "use_case": "",
        "price_range": "",
        "category": "analgesics",
        "form": "",
        "mechanism": "",
        "application_type": "topical",
        "otc_rx": "OTC",
        "is_generic": False,
        "size_g": None,
        "size": extract_size(name),
        "notes": listing.get("description") or "",
        "available_in": "Canada",
        "slug": slugify(name)[:96],
        "image_url": listing.get("image_url"),
        "source": "supplier_import",
        "needs_enrichment": True,
        "store": {},
        "supplier_offers": [],
    }


def sync(push: bool = False, report_only: bool = False, assume_discount: Optional[float] = None) -> dict:
    rules = load_rules()
    if assume_discount is not None:
        # Preview only: pretend every supplier gives this discount so margins can be eyeballed
        rules["provider_discount_pct"] = {k: assume_discount for k in (rules.get("provider_discount_pct") or {})}
        rules["provider_discount_pct"].setdefault("_default", assume_discount)
        report_only = True
    catalog = load_products()
    products: List[dict] = catalog["products"]
    listings = load_listings()
    if not listings:
        log.error("No supplier listings found in %s. Run `python -m scripts.suppliers.pull` first.", SUPPLIERS_DIR)
        sys.exit(1)

    now = datetime.now(timezone.utc).isoformat()
    created, updated, enabled = 0, 0, 0
    rows = []

    # group listings by matched product
    offers_by_product: Dict[int, List[dict]] = {}
    for l in listings:
        match = find_match(l, products, rules.get("name_match_threshold", 0.86))
        if match is None:
            match = new_product_from_listing(l)
            products.append(match)
            created += 1
        idx = products.index(match)
        known_cost = l.get("cost_cad") or None
        for alt in match.get("supplier_offers", []):
            if alt.get("supplier") == l["supplier"] and alt.get("manual_cost_cad"):
                known_cost = alt["manual_cost_cad"]
        pricing = price_for(l, rules, known_cost)
        offer = {
            "supplier": l["supplier"],
            "supplier_product_id": l["supplier_product_id"],
            "supplier_sku": l.get("supplier_sku"),
            "supplier_url": l["url"],
            "image_url": l.get("image_url"),
            "gtin": l.get("gtin"),
            "weight_g": l.get("weight_g"),
            "in_stock": l.get("in_stock", True),
            "fetched_at": l.get("fetched_at"),
            "manual_cost_cad": known_cost,
            **pricing,
        }
        offers_by_product.setdefault(idx, []).append(offer)

    for idx, offers in offers_by_product.items():
        p = products[idx]
        # keep manual costs typed in earlier
        prior = {o.get("supplier"): o for o in p.get("supplier_offers", [])}
        for o in offers:
            if prior.get(o["supplier"], {}).get("manual_cost_cad") and not o.get("manual_cost_cad"):
                o["manual_cost_cad"] = prior[o["supplier"]]["manual_cost_cad"]
        p["supplier_offers"] = offers
        viable = [o for o in offers if o["enabled"]]
        best = min(viable, key=lambda o: o["supplier_cost_cad"]) if viable else min(offers, key=lambda o: o.get("supplier_retail_cad") or 1e9)
        store = p.setdefault("store", {})
        store.update(
            {
                "enabled": bool(viable),
                "price_cad": best.get("price_cad"),
                "compare_at_cad": best.get("compare_at_cad"),
                "sku": store.get("sku") or f"TMD-{slugify(p['product_name'])[:40].upper()}",
                "gtin": best.get("gtin") or store.get("gtin"),
                "in_stock": best.get("in_stock", True),
                "weight_g": best.get("weight_g") or store.get("weight_g") or p.get("size_g"),
                "supplier": best["supplier"],
                "supplier_sku": best.get("supplier_sku"),
                "supplier_product_id": best["supplier_product_id"],
                "supplier_url": best["supplier_url"],
                "supplier_retail_cad": best.get("supplier_retail_cad"),
                "supplier_cost_cad": best.get("supplier_cost_cad"),
                "last_synced": now,
                "disable_reason": None if viable else best.get("reason"),
            }
        )
        if not p.get("image_url") and best.get("image_url"):
            p["image_url"] = best["image_url"]
        if not p.get("size") and extract_size(p["product_name"]):
            p["size"] = extract_size(p["product_name"])
        updated += 1
        if viable:
            enabled += 1
        rows.append((p["product_name"][:48], best["supplier"], best.get("supplier_retail_cad"), best.get("supplier_cost_cad"), best.get("price_cad"), best.get("margin_cad"), "ON" if viable else f"off: {best.get('reason')}"))

    rows.sort(key=lambda r: (r[6] != "ON", r[0]))
    print(f"\n{'Product':48} {'Supplier':15} {'Retail':>8} {'Cost':>8} {'Ours':>8} {'Margin':>8}  Status")
    print("-" * 115)
    for r in rows:
        print(f"{r[0]:48} {r[1]:15} {r[2] or 0:8.2f} {r[3] or 0:8.2f} {r[4] or 0:8.2f} {r[5] or 0:8.2f}  {r[6]}")
    print(f"\n{created} new products, {updated} updated, {enabled} enabled for sale.")

    if report_only:
        return {"created": created, "updated": updated, "enabled": enabled}

    json.dump(catalog, open(PRODUCTS_PATH, "w"), indent=2, ensure_ascii=False)
    log.info("Wrote %s", PRODUCTS_PATH.relative_to(ROOT))

    if push:
        push_to_sanity([products[i] for i in offers_by_product])
    return {"created": created, "updated": updated, "enabled": enabled}


def product_patch(p: dict) -> dict:
    """Fields we own on the Sanity product document (never touches editorial fields)."""
    st = p.get("store") or {}
    patch = {
        "name": p["product_name"],
        "slug": {"_type": "slug", "current": p["slug"]},
        "brand": p.get("brand") or None,
        "size": p.get("size") or (str(p["size_g"]) + " g" if p.get("size_g") else None),
        "externalImageUrl": p.get("image_url") or None,
        "storeEnabled": bool(st.get("enabled")),
        "priceCad": st.get("price_cad"),
        "compareAtPriceCad": st.get("compare_at_cad"),
        "sku": st.get("sku"),
        "gtin": st.get("gtin"),
        "inStock": st.get("in_stock", True),
        "weightGrams": st.get("weight_g"),
        "shipsTo": ["CA"],
        "supplier": st.get("supplier"),
        "supplierSku": st.get("supplier_sku"),
        "supplierProductId": st.get("supplier_product_id"),
        "supplierUrl": st.get("supplier_url"),
        "supplierRetailCad": st.get("supplier_retail_cad"),
        "supplierCostCad": st.get("supplier_cost_cad"),
        "supplierLastSynced": st.get("last_synced"),
    }
    if p.get("source") == "supplier_import":
        patch.update(
            {
                "category": p.get("category") or "analgesics",
                "applicationType": "topical",
                "OTC": True,
                "notes": p.get("notes") or None,
                "region": ["Canada"],
            }
        )
    return {k: v for k, v in patch.items() if v is not None}


def push_to_sanity(products: List[dict]) -> None:
    from scripts.pipeline.publishing.sanity_client import mutate

    mutations = []
    for p in products:
        doc_id = f"product-{slugify(p['product_name'])}"
        mutations.append({"createIfNotExists": {"_id": doc_id, "_type": "product", "name": p["product_name"]}})
        mutations.append({"patch": {"id": doc_id, "set": product_patch(p)}})
    for i in range(0, len(mutations), 200):
        mutate(mutations[i : i + 200])
    log.info("Pushed %d products to Sanity", len(products))


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--push", action="store_true", help="also upsert products into Sanity")
    ap.add_argument("--report", action="store_true", help="print pricing table only, change nothing")
    ap.add_argument("--assume-discount", type=float, default=None, metavar="PCT",
                    help="preview margins assuming every supplier gives this discount (e.g. 0.30); implies --report")
    ap.add_argument("-v", "--verbose", action="store_true")
    args = ap.parse_args()
    logging.basicConfig(level=logging.DEBUG if args.verbose else logging.INFO, format="%(levelname)s %(message)s")
    sync(push=args.push, report_only=args.report, assume_discount=args.assume_discount)


if __name__ == "__main__":
    main()
