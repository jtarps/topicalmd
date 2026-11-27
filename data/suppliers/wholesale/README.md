# Wholesale price lists

Drop one CSV per supplier here and import it with
`python -m scripts.suppliers.import_wholesale data/suppliers/wholesale/<file>.csv`.

Required columns (see `example_brand_direct.csv`):

| column | meaning |
| --- | --- |
| supplier_key | short id, e.g. `lakota_direct`, `faire` |
| product_name | as it should appear in the store |
| brand | |
| size | e.g. `120 ml` |
| sku | supplier SKU, used on purchase orders |
| gtin | UPC/EAN if known (lets us match across suppliers) |
| wholesale_cost_cad | what we pay per unit |
| msrp_cad | public price (we price from this with the undercut rule) |
| in_stock | yes/no |
| url | ordering link if any |
| image_url | product photo URL |
| weight_g | shipping weight |

The sync engine uses `wholesale_cost_cad` as the real cost, so `provider_discount_pct` is
not needed for these suppliers.
