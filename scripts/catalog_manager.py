"""Product catalog access.

Reads data/products.json (the master catalog, maintained by scripts/suppliers/sync_catalog.py)
and answers "which product is this?" questions for the content pipeline and legacy scripts.
"""

from __future__ import annotations

import json
import os
from difflib import SequenceMatcher
from pathlib import Path
from typing import Dict, List, Optional

DEFAULT_PATH = Path(__file__).resolve().parent.parent / "data" / "products.json"


class ProductCatalog:
    def __init__(self, path: str | os.PathLike = DEFAULT_PATH):
        self.path = Path(path)
        self.data = self._load()

    def _load(self) -> Dict:
        if self.path.exists():
            with open(self.path, "r", encoding="utf-8") as f:
                return json.load(f)
        return {"products": []}

    @staticmethod
    def _sim(a: str, b: str) -> float:
        return SequenceMatcher(None, a.lower(), b.lower()).ratio()

    @property
    def products(self) -> List[Dict]:
        return self.data.get("products", [])

    def sellable(self) -> List[Dict]:
        """Products currently enabled in the store."""
        return [p for p in self.products if (p.get("store") or {}).get("enabled")]

    def find_product(self, name: str, brand: Optional[str] = None, threshold: float = 0.8) -> Optional[Dict]:
        best, best_score = None, 0.0
        for p in self.products:
            score = self._sim(name, p["product_name"])
            if brand and p.get("brand"):
                score = (score * 2 + self._sim(brand, p["brand"]) * 0.5) / 2.5
            if score > best_score:
                best, best_score = p, score
        return best if best and best_score >= threshold else None

    def store_info(self, name: str, brand: Optional[str] = None) -> Optional[Dict]:
        """Store fields (price, slug, enabled) for a product, or None if not found."""
        p = self.find_product(name, brand)
        if not p:
            return None
        st = p.get("store") or {}
        return {
            "slug": p.get("slug"),
            "enabled": bool(st.get("enabled")),
            "price_cad": st.get("price_cad"),
            "in_stock": st.get("in_stock", True),
            "shop_url": f"/shop/{p.get('slug')}" if st.get("enabled") else None,
        }

    def save(self) -> None:
        with open(self.path, "w", encoding="utf-8") as f:
            json.dump(self.data, f, indent=2, ensure_ascii=False)
