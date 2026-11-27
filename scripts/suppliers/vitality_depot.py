"""Vitality Depot (vitalitydepot.ca) — BigCommerce storefront, Canadian clinic distributor."""

from scripts.suppliers.bigcommerce import BigCommerceSupplier


class VitalityDepot(BigCommerceSupplier):
    key = "vitality_depot"
    display_name = "Vitality Depot"
    base_url = "https://vitalitydepot.ca"
    # Only crawl product URLs in the analgesic / pain-cream sections
    include_url_patterns = [
        "/analgesics-and-pain-creams/",
        "/analgesics/",
        "/pain-relief-creams",
        "/hot-cold-packs/",
    ]
    exclude_name_patterns = [
        r"bath salts",
        r"counter[- ]top",
        r"\bkit\b",
    ]
