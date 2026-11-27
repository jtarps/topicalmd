"""Generic Shopify storefront adapter.

Every Shopify store exposes `/products.json?limit=250&page=N` publicly. Configure a subclass
with `base_url`, optional `collection_handles` (to crawl `/collections/<handle>/products.json`
instead of the whole store) and `include_keywords` to keep only topical products.

Example:

    class Lierre(ShopifySupplier):
        key = "lierre"
        display_name = "Lierre.ca"
        base_url = "https://www.lierre.ca"
        collection_handles = ["topical-analgesics", "pain-relief"]
"""

from __future__ import annotations

import time
from typing import Iterable, List, Optional

from scripts.suppliers.base import KNOWN_TOPICAL_BRANDS, BaseSupplier, SupplierListing, guess_brand, to_float


class ShopifySupplier(BaseSupplier):
    collection_handles: List[str] = []
    include_keywords: List[str] = [
        "gel", "cream", "balm", "rub", "roll-on", "roll on", "patch", "ointment", "lotion", "spray",
        "biofreeze", "cryoderm", "medistik", "voltaren", "arnica", "menthol", "capsaicin", "lidocaine",
    ]
    max_pages = 20

    def _endpoints(self) -> Iterable[str]:
        base = self.base_url.rstrip("/")
        if self.collection_handles:
            for h in self.collection_handles:
                yield f"{base}/collections/{h}/products.json"
        else:
            yield f"{base}/products.json"

    def product_urls(self) -> Iterable[str]:  # not used — Shopify gives us JSON directly
        return []

    def _title_ok(self, title: str, product_type: str, tags: List[str]) -> bool:
        hay = " ".join([title, product_type, " ".join(tags)]).lower()
        return any(k in hay for k in self.include_keywords)

    def fetch_listings(self, limit: Optional[int] = None) -> List[SupplierListing]:
        listings: List[SupplierListing] = []
        seen = set()
        for endpoint in self._endpoints():
            for page in range(1, self.max_pages + 1):
                resp = self.get(endpoint, params={"limit": 250, "page": page})
                products = resp.json().get("products", [])
                if not products:
                    break
                for p in products:
                    if p["id"] in seen:
                        continue
                    seen.add(p["id"])
                    title = p.get("title", "")
                    if not self._title_ok(title, p.get("product_type", ""), p.get("tags", [])) or self.name_is_excluded(title):
                        continue
                    image = (p.get("images") or [{}])[0].get("src")
                    brand = p.get("vendor") or guess_brand(title, KNOWN_TOPICAL_BRANDS)
                    url = f"{self.base_url.rstrip('/')}/products/{p.get('handle')}"
                    for v in p.get("variants", []):
                        vtitle = title if v.get("title") in (None, "Default Title") else f"{title} - {v['title']}"
                        if self.name_is_excluded(vtitle):
                            continue
                        grams = v.get("grams")
                        listings.append(
                            SupplierListing(
                                supplier=self.key,
                                supplier_product_id=f"{p['id']}:{v['id']}",
                                supplier_sku=v.get("sku") or None,
                                name=vtitle,
                                brand=brand,
                                url=url + (f"?variant={v['id']}" if v.get("title") not in (None, "Default Title") else ""),
                                image_url=image,
                                retail_cad=to_float(v.get("price")),
                                list_cad=to_float(v.get("compare_at_price")),
                                in_stock=bool(v.get("available", True)),
                                weight_g=float(grams) if grams else None,
                                gtin=v.get("barcode") or None,
                                description=None,
                                categories=[p.get("product_type", "")] if p.get("product_type") else [],
                                fetched_at=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                            )
                        )
                        if limit and len(listings) >= limit:
                            return listings
        return listings
