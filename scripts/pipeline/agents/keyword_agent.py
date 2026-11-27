"""Keyword Agent — keeps data/keywords.json from running dry.

When the number of uncovered keywords drops below LOW_WATER, this agent asks the LLM for
a fresh batch of commercial long-tail queries built from the current catalog (including
newly imported store products), the conditions we cover, and the kinds of question people
actually ask. New entries are de-duplicated against everything already in the backlog and
everything already published, then appended to the backlog file.
"""

from __future__ import annotations

import json
import logging
import re
from typing import List

from scripts.pipeline.agents.base_agent import call_llm
from scripts.pipeline.config import KEYWORDS_PATH, RESEARCH_MODEL

log = logging.getLogger(__name__)

LOW_WATER = 30      # replenish when fewer uncovered keywords than this remain
BATCH_SIZE = 40     # how many new keywords to request at a time

CONDITIONS = [
    "knee osteoarthritis", "hand arthritis", "rheumatoid arthritis flare", "lower back pain", "neck and shoulder tension",
    "sciatica", "plantar fasciitis", "tennis elbow", "golfer's elbow", "rotator cuff pain", "hip bursitis", "shin splints",
    "post-workout soreness", "muscle strain", "sprained ankle", "diabetic neuropathy", "post-shingles nerve pain",
    "fibromyalgia", "carpal tunnel", "TMJ jaw pain", "growing pains in teens", "gout flare", "bruising after injury",
    "eczema itch", "psoriasis plaques", "athlete's foot", "jock itch", "ringworm", "minor burns", "cuts and scrapes",
    "insect bites", "cold sores", "hemorrhoids", "diaper rash", "acne", "dry cracked heels", "chapped lips",
]

QUESTION_SHAPES = [
    "X vs Y (two named products)",
    "best [form] for [condition] in Canada",
    "can you use X with/after/before Y (heat, ice, massage, oral painkillers, blood thinners, pregnancy)",
    "how often / how much / how long for X",
    "is X safe for [seniors, kids, pregnancy, diabetics, kidney disease]",
    "X for [specific condition] does it work",
    "where to buy X in Canada / is X available in Canada",
    "X ingredients explained / what is the active ingredient in X",
    "professional vs retail version of X",
    "price per gram / which size of X is the best value",
]

_SYSTEM = """You generate search queries for TopicalMD, a Canadian site about topical treatments (pain-relief gels, creams, patches, roll-ons, and over-the-counter skin ointments) that also sells many of them.

Produce realistic queries that a Canadian would type into Google or ask an AI assistant when they are close to buying or deciding how to use a product. Prefer specific over generic. Every query must be answerable with an article of one of these types: "comparison" (X vs Y), "best-for" (roundup for a condition), "review" (one product), "faq" (a direct question).

Return valid JSON only."""


def _norm(k: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9 ]", " ", k.lower())).strip()


def _load_backlog() -> dict:
    try:
        return json.load(open(KEYWORDS_PATH))
    except FileNotFoundError:
        return {"keywords": []}


def _save_backlog(data: dict) -> None:
    data["count"] = len(data["keywords"])
    with open(KEYWORDS_PATH, "w") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        f.write("\n")


def replenish(products: list, covered_keywords: List[str], uncovered_count: int, dry_run: bool = False) -> int:
    """Top up the backlog if it is running low. Returns the number of keywords added."""
    if uncovered_count >= LOW_WATER:
        return 0

    data = _load_backlog()
    existing = {_norm(k["keyword"]) for k in data["keywords"]} | {_norm(k) for k in covered_keywords}

    store = [p for p in products if (p.get("store") or {}).get("enabled")]
    brands = sorted({p.get("brand") for p in products if p.get("brand")})
    store_names = [p["product_name"] for p in store][:40]
    all_names = [p["product_name"] for p in products][:80]

    user = f"""## Brands we cover
{json.dumps(brands)}

## Products we SELL (prioritise these in reviews, comparisons and CTAs)
{json.dumps(store_names, indent=1)}

## Other products we write about
{json.dumps(all_names, indent=1)}

## Conditions
{json.dumps(CONDITIONS)}

## Query shapes that convert
{json.dumps(QUESTION_SHAPES, indent=1)}

## Already in the backlog or published (do NOT repeat or lightly reword these)
{json.dumps(sorted(existing)[:400], indent=0)}

## Task
Generate {BATCH_SIZE} NEW queries. Mix: ~30% comparison, ~25% best-for, ~15% review, ~30% faq.
At least half should involve a product we sell. Include a few for the skin/ointment side (eczema, antifungal, wound care) only if a matching product exists in the lists above; otherwise stay on pain relief.

Return JSON: {{"keywords": [{{"keyword": "...", "content_type": "comparison|best-for|review|faq", "domain": "joint_pain|muscle_pain|product_review", "products": ["Product Name", ...], "priority": 1|2|3}}]}}
- "products" must be names copied exactly from the lists above (1-4 per keyword).
- priority 1 = high purchase intent, 3 = informational."""

    result = call_llm(_SYSTEM, user, json_mode=True, model=RESEARCH_MODEL)
    raw = result["content"].get("keywords", [])

    added = []
    for k in raw:
        kw = _norm(k.get("keyword", ""))
        if not kw or kw in existing or len(kw) < 8:
            continue
        ctype = k.get("content_type", "faq")
        if ctype not in ("comparison", "best-for", "review", "faq"):
            ctype = "faq"
        domain = k.get("domain", "product_review")
        if domain not in ("joint_pain", "muscle_pain", "product_review"):
            domain = "product_review"
        existing.add(kw)
        added.append(
            {
                "keyword": kw,
                "content_type": ctype,
                "domain": domain,
                "products": [p for p in k.get("products", []) if isinstance(p, str)][:4],
                "priority": int(k.get("priority", 2)) if str(k.get("priority", 2)).isdigit() else 2,
                "region": "CA",
                "source": "keyword_agent",
            }
        )

    if added and not dry_run:
        data["keywords"].extend(added)
        data["keywords"].sort(key=lambda e: (e.get("priority", 2), e.get("content_type", ""), e["keyword"]))
        _save_backlog(data)
    log.info("Keyword agent added %d keywords (%s)", len(added), "dry run, not saved" if dry_run else "saved")
    return len(added)
