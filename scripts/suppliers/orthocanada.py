"""OrthoCanada (orthocanada.com) — Magento 2 storefront, Canadian physio distributor."""

from scripts.suppliers.magento import MagentoSupplier


class OrthoCanada(MagentoSupplier):
    key = "orthocanada"
    display_name = "OrthoCanada"
    base_url = "https://www.orthocanada.com"
    category_urls = [
        "https://www.orthocanada.com/en/topical-creams",
        "https://www.orthocanada.com/en/biofreeze-professional-topical-gel",
    ]
    exclude_name_patterns = [
        r"\bultrasound gel\b",
        r"\belectrode gel\b",
        r"\bmassage (cream|lotion|oil|gel)\b",
    ]
