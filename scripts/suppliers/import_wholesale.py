#!/usr/bin/env python3
"""Import a wholesale price list (brand-direct, Faire, distributor spreadsheet) as a supplier feed.

Not every supplier has a storefront we can crawl. For brands that email you a price list,
or marketplaces like Faire where you log in, drop a CSV in data/suppliers/wholesale/ and run:

    python -m scripts.suppliers.import_wholesale data/suppliers/wholesale/lakota.csv

The CSV needs these columns (extra columns are ignored):
    supplier_key, product_name, brand, size, sku, gtin, wholesale_cost_cad, msrp_cad, in_stock, url, image_url, weight_g

`wholesale_cost_cad` is what you pay; `msrp_cad` is the price the public normally sees. The
sync engine then prices from MSRP with your undercut rule but uses the real wholesale cost
for margin, so no provider_discount_pct guess is needed for these.
"""

import argparse
import csv
import json
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
OUT_DIR = ROOT / "data" / "suppliers"


def to_bool(v) -> bool:
    return str(v).strip().lower() not in ("0", "false", "no", "n", "out", "oos", "")


def to_float(v):
    try:
        return float(str(v).replace("$", "").replace(",", "").strip()) if str(v).strip() else None
    except ValueError:
        return None


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("csv_path")
    args = ap.parse_args()

    rows = list(csv.DictReader(open(args.csv_path, newline="", encoding="utf-8-sig")))
    if not rows:
        raise SystemExit("CSV is empty")
    key = (rows[0].get("supplier_key") or Path(args.csv_path).stem).strip()
    now = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    listings = []
    for i, r in enumerate(rows):
        name = (r.get("product_name") or "").strip()
        if not name:
            continue
        listings.append(
            {
                "supplier": key,
                "supplier_product_id": (r.get("sku") or f"{key}-{i}").strip(),
                "supplier_sku": (r.get("sku") or "").strip() or None,
                "name": f"{name} {r.get('size', '').strip()}".strip() if r.get("size") and r["size"].strip() not in name else name,
                "brand": (r.get("brand") or "").strip() or None,
                "url": (r.get("url") or "").strip() or None,
                "image_url": (r.get("image_url") or "").strip() or None,
                "retail_cad": to_float(r.get("msrp_cad")),
                "list_cad": to_float(r.get("msrp_cad")),
                "cost_cad": to_float(r.get("wholesale_cost_cad")),
                "in_stock": to_bool(r.get("in_stock", "yes")),
                "weight_g": to_float(r.get("weight_g")),
                "gtin": (r.get("gtin") or "").strip() or None,
                "description": None,
                "categories": ["wholesale"],
                "fetched_at": now,
            }
        )
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    out = OUT_DIR / f"{key}.json"
    json.dump({"supplier": key, "display_name": key.replace("_", " ").title(), "count": len(listings), "listings": listings, "source": "wholesale_csv"}, open(out, "w"), indent=2, ensure_ascii=False)
    print(f"wrote {len(listings)} listings to {out.relative_to(ROOT)}; now run: python -m scripts.suppliers.sync_catalog --report")


if __name__ == "__main__":
    main()
