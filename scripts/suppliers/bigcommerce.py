"""Generic BigCommerce storefront adapter.

BigCommerce stores expose:
  * /xmlsitemap.php?type=products&page=N  — every product URL
  * a `BCData` JSON blob on each product page with sku, gtin, weight, stock and prices
  * standard og:* meta tags for title / image / availability
"""

from __future__ import annotations

import json
import re

import requests
from typing import Iterable, List, Optional

from scripts.suppliers.base import (
    KNOWN_TOPICAL_BRANDS,
    BaseSupplier,
    SupplierListing,
    guess_brand,
    json_ld_blocks,
    meta_content,
    to_float,
)


class BigCommerceSupplier(BaseSupplier):
    sitemap_path = "/xmlsitemap.php?type=products&page={page}"
    max_sitemap_pages = 10

    def product_urls(self) -> Iterable[str]:
        for page in range(1, self.max_sitemap_pages + 1):
            url = self.base_url.rstrip("/") + self.sitemap_path.format(page=page)
            try:
                resp = self.get(url)
            except requests.HTTPError:
                break  # BigCommerce 404s once the pages run out
            locs = re.findall(r"<loc>([^<]+)</loc>", resp.text)
            if not locs:
                break
            for loc in locs:
                yield loc.replace("&amp;", "&").strip()

    def parse_product(self, url: str, html_text: str) -> Optional[SupplierListing]:
        bc = None
        m = re.search(r"var BCData = (\{.*?\});\s*</script>", html_text, re.S)
        if m:
            try:
                bc = json.loads(m.group(1)).get("product_attributes", {})
            except json.JSONDecodeError:
                bc = None

        title = meta_content(html_text, "og:title") or ""
        title = re.sub(r"\s*[-|]\s*Vitality Depot.*$", "", title).strip()
        if not title:
            h1 = re.search(r"<h1[^>]*>(.*?)</h1>", html_text, re.S)
            if h1:
                title = re.sub(r"<[^>]+>", "", h1.group(1)).strip()
        if not title:
            return None

        price = None
        list_price = None
        in_stock = True
        sku = None
        gtin = None
        weight_g = None
        if bc:
            p = bc.get("price") or {}
            price = to_float((p.get("without_tax") or {}).get("value"))
            list_price = to_float((p.get("non_sale_price_without_tax") or p.get("rrp_without_tax") or {}).get("value"))
            in_stock = bool(bc.get("instock", True)) and bool(bc.get("purchasable", True))
            sku = bc.get("sku") or None
            gtin = bc.get("gtin") or bc.get("upc") or None
            w = bc.get("weight") or {}
            if w.get("value") is not None:
                unit = (w.get("formatted") or "").upper()
                val = to_float(w.get("value"))
                if val is not None:
                    weight_g = round(val * 453.592, 1) if "LB" in unit else (round(val * 28.3495, 1) if "OZ" in unit else val)
        if price is None:
            price = to_float(meta_content(html_text, "product:price:amount", "og:price:amount"))
        avail = (meta_content(html_text, "og:availability") or "").lower()
        if avail and "instock" not in avail and "in_stock" not in avail:
            in_stock = False

        image = meta_content(html_text, "og:image")
        description = meta_content(html_text, "description")

        pid = None
        for block in json_ld_blocks(html_text):
            if block.get("@type") == "Product":
                pid = str(block.get("productID") or block.get("sku") or "") or None
                gtin = gtin or block.get("gtin13") or block.get("gtin")
        if not pid:
            m2 = re.search(r"/products/(\d+)/images/", html_text)
            pid = m2.group(1) if m2 else (sku or url.rstrip("/").split("/")[-1])

        brand = meta_content(html_text, "product:brand") or guess_brand(title, KNOWN_TOPICAL_BRANDS)

        cats = []
        for block in json_ld_blocks(html_text):
            if block.get("@type") == "BreadcrumbList":
                for item in block.get("itemListElement", []):
                    name = (item.get("item") or {}).get("name") or item.get("name")
                    if name:
                        cats.append(str(name))
        if not cats:
            parts = [p for p in url.replace(self.base_url, "").split("/") if p]
            cats = parts[:-1]

        return SupplierListing(
            supplier=self.key,
            supplier_product_id=str(pid),
            supplier_sku=sku,
            name=title,
            brand=brand,
            url=url,
            image_url=image,
            retail_cad=price,
            list_cad=list_price,
            in_stock=in_stock,
            weight_g=weight_g,
            gtin=str(gtin) if gtin else None,
            description=description,
            categories=cats,
        )
