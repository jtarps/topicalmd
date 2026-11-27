"""Generic Magento 2 storefront adapter.

Magento category pages render product tiles with price and link; product pages carry
schema.org Product JSON-LD and/or `data-price-amount` attributes. We crawl configured
category URLs (with pagination) and then each product page.
"""

from __future__ import annotations

import re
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


class MagentoSupplier(BaseSupplier):
    category_urls: List[str] = []
    max_category_pages = 10

    def product_urls(self) -> Iterable[str]:
        seen = set()
        for cat in self.category_urls:
            for page in range(1, self.max_category_pages + 1):
                url = cat if page == 1 else f"{cat}{'&' if '?' in cat else '?'}p={page}"
                try:
                    resp = self.get(url)
                except Exception:  # noqa: BLE001
                    break
                links = re.findall(r'class="product-item-link"[^>]*href="([^"]+)"', resp.text)
                if not links:
                    links = re.findall(r'<a[^>]+class="[^"]*product[^"]*"[^>]+href="([^"]+)"', resp.text)
                new = [l for l in links if l not in seen]
                if not new:
                    break
                for l in new:
                    seen.add(l)
                    yield l
                if 'class="action  next"' not in resp.text and 'title="Next"' not in resp.text:
                    break

    def parse_product(self, url: str, html_text: str) -> Optional[SupplierListing]:
        product = None
        for block in json_ld_blocks(html_text):
            if block.get("@type") == "Product":
                product = block
                break

        title = (product or {}).get("name") or meta_content(html_text, "og:title") or ""
        title = re.sub(r"\s*[-|]\s*OrthoCanada.*$", "", title).strip()
        if not title:
            h1 = re.search(r'<h1[^>]*class="page-title"[^>]*>(.*?)</h1>', html_text, re.S)
            if h1:
                title = re.sub(r"<[^>]+>", "", h1.group(1)).strip()
        if not title:
            return None

        price = None
        in_stock = True
        sku = (product or {}).get("sku")
        gtin = (product or {}).get("gtin13") or (product or {}).get("gtin")
        pid = None
        if product:
            offers = product.get("offers")
            if isinstance(offers, list) and offers:
                offers = offers[0]
            if isinstance(offers, dict):
                price = to_float(offers.get("price") or offers.get("lowPrice"))
                avail = str(offers.get("availability") or "")
                in_stock = "InStock" in avail or avail == ""
            pid = product.get("productID") or product.get("@id")
        if price is None:
            m = re.search(r'data-price-amount="([0-9.]+)"', html_text)
            price = to_float(m.group(1)) if m else to_float(meta_content(html_text, "product:price:amount"))
        if not pid:
            m = re.search(r'name="product"\s+value="(\d+)"', html_text) or re.search(r'"productId"\s*:\s*"?(\d+)', html_text)
            pid = m.group(1) if m else (sku or url.rstrip("/").split("/")[-1])
        if not sku:
            m = re.search(r'itemprop="sku"[^>]*>([^<]+)<', html_text)
            sku = m.group(1).strip() if m else None
        # Magento renders <div class="stock available|unavailable"> on the product page
        stock_cls = re.search(r'class="stock\s+(available|unavailable)"', html_text)
        if stock_cls:
            in_stock = stock_cls.group(1) == "available"

        image = (product or {}).get("image")
        if isinstance(image, list):
            image = image[0] if image else None
        image = image or meta_content(html_text, "og:image")

        brand = None
        b = (product or {}).get("brand")
        if isinstance(b, dict):
            brand = b.get("name")
        elif isinstance(b, str):
            brand = b
        brand = brand or guess_brand(title, KNOWN_TOPICAL_BRANDS)

        description = (product or {}).get("description") or meta_content(html_text, "description")

        return SupplierListing(
            supplier=self.key,
            supplier_product_id=str(pid),
            supplier_sku=sku,
            name=title,
            brand=brand,
            url=url,
            image_url=image,
            retail_cad=price,
            list_cad=None,
            in_stock=in_stock,
            weight_g=None,
            gtin=str(gtin) if gtin else None,
            description=description[:500] if description else None,
            categories=[],
        )
