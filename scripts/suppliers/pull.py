#!/usr/bin/env python3
"""Pull public listings from one or all suppliers into data/suppliers/<key>.json.

Usage:
    python -m scripts.suppliers.pull                 # all suppliers
    python -m scripts.suppliers.pull vitality_depot  # one supplier
    python -m scripts.suppliers.pull --limit 5       # quick smoke test
"""

import argparse
import json
import logging
import sys
from pathlib import Path

from scripts.suppliers import REGISTRY

ROOT = Path(__file__).resolve().parent.parent.parent
OUT_DIR = ROOT / "data" / "suppliers"


def pull(key: str, limit=None) -> int:
    cls = REGISTRY[key]
    supplier = cls()
    listings = supplier.fetch_listings(limit=limit)
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    out = OUT_DIR / f"{key}.json"
    json.dump(
        {"supplier": key, "display_name": cls.display_name, "count": len(listings), "listings": [l.to_dict() for l in listings]},
        open(out, "w"),
        indent=2,
        ensure_ascii=False,
    )
    logging.getLogger(__name__).info("[%s] wrote %d listings to %s", key, len(listings), out.relative_to(ROOT))
    return len(listings)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("suppliers", nargs="*", help="supplier keys (default: all)")
    ap.add_argument("--limit", type=int, default=None)
    ap.add_argument("-v", "--verbose", action="store_true")
    args = ap.parse_args()
    logging.basicConfig(level=logging.DEBUG if args.verbose else logging.INFO, format="%(levelname)s %(message)s")

    keys = args.suppliers or list(REGISTRY)
    unknown = [k for k in keys if k not in REGISTRY]
    if unknown:
        print(f"Unknown supplier(s): {unknown}. Known: {list(REGISTRY)}")
        sys.exit(2)
    total = 0
    for k in keys:
        try:
            total += pull(k, limit=args.limit)
        except Exception as e:  # noqa: BLE001
            logging.getLogger(__name__).error("[%s] pull failed: %s", k, e)
    print(f"Done. {total} listings pulled.")


if __name__ == "__main__":
    main()
