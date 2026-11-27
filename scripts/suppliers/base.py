"""Base classes shared by all supplier adapters."""

from __future__ import annotations

import html
import json
import logging
import re
import time
from dataclasses import dataclass, asdict, field
from typing import Iterable, List, Optional

import requests

log = logging.getLogger(__name__)

USER_AGENT = (
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/124.0 Safari/537.36 TopicalMD-catalog-sync/1.0"
)


@dataclass
class SupplierListing:
    """One purchasable item at a supplier, as publicly listed."""

    supplier: str
    supplier_product_id: str
    supplier_sku: Optional[str]
    name: str
    brand: Optional[str]
    url: str
    image_url: Optional[str]
    retail_cad: Optional[float]          # public price shown to anonymous visitors
    list_cad: Optional[float]            # non-sale / RRP price when shown
    in_stock: bool
    weight_g: Optional[float]
    gtin: Optional[str]
    description: Optional[str]
    categories: List[str] = field(default_factory=list)
    fetched_at: str = ""

    def to_dict(self) -> dict:
        return asdict(self)


# Common name patterns for items we never want to resell (clinic displays, testers, bulk)
DEFAULT_EXCLUDE_PATTERNS = [
    r"\bdisplay\b",
    r"\btester\b",
    r"\bsample\b",
    r"\bdispensing pump\b",
    r"\bcase of\b",
    r"\bcs\b$",
    r"\b1 gallon\b|\bgallon\b",
    r"\b32 ?oz\b",
    r"\b16 ?oz\b.*\bpump\b",
    r"\bbulk\b",
]


class BaseSupplier:
    key: str = "base"
    display_name: str = "Base"
    base_url: str = ""
    # URL path fragments that identify topical / analgesic product pages
    include_url_patterns: List[str] = []
    # Extra name-based exclusions on top of DEFAULT_EXCLUDE_PATTERNS
    exclude_name_patterns: List[str] = []
    request_delay_s: float = 0.8
    timeout_s: int = 30

    def __init__(self, session: Optional[requests.Session] = None):
        self.session = session or requests.Session()
        self.session.headers.update({"User-Agent": USER_AGENT, "Accept": "text/html,application/xml,*/*"})
        self._last_request = 0.0

    # ── HTTP helpers ───────────────────────────────────────────────────────
    def get(self, url: str, **kwargs) -> requests.Response:
        wait = self.request_delay_s - (time.time() - self._last_request)
        if wait > 0:
            time.sleep(wait)
        resp = self.session.get(url, timeout=self.timeout_s, allow_redirects=True, **kwargs)
        self._last_request = time.time()
        resp.raise_for_status()
        return resp

    # ── Filters ────────────────────────────────────────────────────────────
    def url_is_candidate(self, url: str) -> bool:
        if not self.include_url_patterns:
            return True
        low = url.lower()
        return any(p in low for p in self.include_url_patterns)

    def name_is_excluded(self, name: str) -> bool:
        low = name.lower()
        for pat in DEFAULT_EXCLUDE_PATTERNS + self.exclude_name_patterns:
            if re.search(pat, low):
                return True
        return False

    # ── Interface ─────────────────────────────────────────────────────────
    def product_urls(self) -> Iterable[str]:
        raise NotImplementedError

    def parse_product(self, url: str, html_text: str) -> Optional[SupplierListing]:
        raise NotImplementedError

    def fetch_listings(self, limit: Optional[int] = None) -> List[SupplierListing]:
        listings: List[SupplierListing] = []
        seen = set()
        for url in self.product_urls():
            if url in seen or not self.url_is_candidate(url):
                continue
            seen.add(url)
            try:
                resp = self.get(url)
                listing = self.parse_product(resp.url, resp.text)
            except Exception as e:  # noqa: BLE001 — one bad page must not kill the pull
                log.warning("[%s] failed %s: %s", self.key, url, e)
                continue
            if not listing:
                continue
            if self.name_is_excluded(listing.name):
                log.debug("[%s] excluded by name: %s", self.key, listing.name)
                continue
            listing.fetched_at = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
            listings.append(listing)
            log.info("[%s] %s — $%s", self.key, listing.name, listing.retail_cad)
            if limit and len(listings) >= limit:
                break
        return listings


# ── Shared parsing utilities ──────────────────────────────────────────────
def meta_content(html_text: str, *names: str) -> Optional[str]:
    """Return the content of the first <meta> whose name/property matches any of names."""
    for n in names:
        m = re.search(
            r'<meta[^>]+(?:property|name)=["\']%s["\'][^>]+content=["\']([^"\']*)["\']' % re.escape(n),
            html_text,
            re.I,
        )
        if not m:
            m = re.search(
                r'<meta[^>]+content=["\']([^"\']*)["\'][^>]+(?:property|name)=["\']%s["\']' % re.escape(n),
                html_text,
                re.I,
            )
        if m:
            return html.unescape(m.group(1)).strip()
    return None


def json_ld_blocks(html_text: str) -> List[dict]:
    """Parse every application/ld+json block (BigCommerce HTML-escapes them)."""
    out: List[dict] = []
    for m in re.finditer(r'<script[^>]*type=["\']application/ld\+json["\'][^>]*>(.*?)</script>', html_text, re.S | re.I):
        raw = html.unescape(m.group(1)).strip()
        if not raw:
            continue
        try:
            data = json.loads(raw)
        except json.JSONDecodeError:
            continue
        if isinstance(data, list):
            out.extend(d for d in data if isinstance(d, dict))
        elif isinstance(data, dict):
            if "@graph" in data and isinstance(data["@graph"], list):
                out.extend(d for d in data["@graph"] if isinstance(d, dict))
            else:
                out.append(data)
    return out


def to_float(value) -> Optional[float]:
    if value is None:
        return None
    if isinstance(value, (int, float)):
        return float(value)
    s = re.sub(r"[^0-9.]", "", str(value))
    try:
        return float(s) if s else None
    except ValueError:
        return None


def guess_brand(name: str, known_brands: Iterable[str]) -> Optional[str]:
    low = name.lower()
    for b in known_brands:
        if low.startswith(b.lower()) or f" {b.lower()} " in f" {low} ":
            return b
    return None


KNOWN_TOPICAL_BRANDS = [
    "Biofreeze", "Cryoderm", "Medistik", "Motion Medicine", "Voltaren", "Rub A535", "Antiphlogistine",
    "Tiger Balm", "Lakota", "Myoflex", "Aspercreme", "Icy Hot", "Bengay", "Salonpas", "Penetrex",
    "Arnicare", "Boiron", "Zostrix", "Deep Relief", "Absorbine", "Blue Emu", "Sombra", "Flexall",
    "Biotone", "Prossage", "Therablend", "Physiax", "China-Gel", "Perform", "Theragesic", "Mineral Ice",
    "Kool 'n Fit", "Stopain", "Lidoderm", "Emla", "Polysporin", "Traumeel", "T-Relief",
    "Fisiocrem", "Zax's", "Rapid Aid", "Vitarub", "Epsomgel", "MuscleCare", "Dr. Ho's", "Myoflex",
]
