"""Supplier catalog adapters.

Each adapter pulls public product listings from a distributor's storefront into a
normalised list of SupplierListing dicts. The sync step (sync_catalog.py) then applies
pricing rules and pushes sellable products into our catalog and Sanity.

Adding a supplier: subclass BigCommerceSupplier / MagentoSupplier (or BaseSupplier for a
new platform), register it in REGISTRY below, and allow its hostname in the environment.
"""

from scripts.suppliers.vitality_depot import VitalityDepot
from scripts.suppliers.orthocanada import OrthoCanada

REGISTRY = {
    VitalityDepot.key: VitalityDepot,
    OrthoCanada.key: OrthoCanada,
}

__all__ = ["REGISTRY"]
