"""Stage 1 — Research Agent: turns the keyword backlog into research briefs.

Topic selection is demand-driven: we take the highest-priority keywords from
data/keywords.json that no existing document already targets (tracked via the
`targetKeyword` field in Sanity), then ask the LLM only to shape each one into a
brief. If the backlog is exhausted the agent falls back to CMS gap analysis.
"""

import json
import logging
import re
from typing import List, Optional

from scripts.pipeline.agents import keyword_agent
from scripts.pipeline.agents.base_agent import call_llm, load_prompt
from scripts.pipeline.config import KEYWORDS_PATH, PRODUCTS_PATH, RESEARCH_MODEL
from scripts.pipeline.models import ResearchBrief
from scripts.pipeline.publishing import sanity_client
from scripts.pipeline.publishing.sanity_queries import (
    CONTENT_COUNTS_BY_TYPE,
    COVERED_TARGET_KEYWORDS,
    EXISTING_COMPARISON_SLUGS,
    EXISTING_FAQ_SLUGS,
    EXISTING_REVIEW_SLUGS,
    EXISTING_USECASE_SLUGS,
    OLDEST_ARTICLES,
    PRODUCTS_WITHOUT_REVIEWS,
    STORE_PRODUCTS,
)

REFRESH_AFTER_DAYS = 180
_TYPE_TO_CONTENT = {"review": "review", "useCase": "best-for", "comparison": "comparison", "faq": "faq"}

log = logging.getLogger(__name__)


def _load_products() -> list:
    with open(PRODUCTS_PATH, "r") as f:
        data = json.load(f)
    return data.get("products", [])


def _load_keywords() -> list:
    try:
        with open(KEYWORDS_PATH, "r") as f:
            return json.load(f).get("keywords", [])
    except FileNotFoundError:
        log.warning("No keyword backlog at %s — run scripts/build_keywords.py", KEYWORDS_PATH)
        return []


def _gather_state(dry_run: bool = False) -> dict:
    """Query Sanity for what already exists. In dry_run mode, return empty placeholders."""
    empty = {
        "products_without_reviews": [],
        "content_counts": {},
        "existing_slugs": [],
        "covered_keywords": [],
        "store_products": [],
    }
    if dry_run:
        return empty
    try:
        slugs = []
        for q in (EXISTING_USECASE_SLUGS, EXISTING_REVIEW_SLUGS, EXISTING_COMPARISON_SLUGS, EXISTING_FAQ_SLUGS):
            slugs.extend(sanity_client.query(q) or [])
        return {
            "products_without_reviews": sanity_client.query(PRODUCTS_WITHOUT_REVIEWS) or [],
            "content_counts": sanity_client.query(CONTENT_COUNTS_BY_TYPE) or {},
            "existing_slugs": slugs,
            "covered_keywords": [k.lower() for k in (sanity_client.query(COVERED_TARGET_KEYWORDS) or []) if k],
            "store_products": sanity_client.query(STORE_PRODUCTS) or [],
        }
    except Exception as e:  # noqa: BLE001
        log.warning("Could not query Sanity: %s — using keyword backlog only", e)
        return empty


def _slug_covers_keyword(keyword: str, slugs: List[str]) -> bool:
    """Cheap heuristic: a keyword is covered if most of its words appear in an existing slug."""
    words = [w for w in re.findall(r"[a-z0-9]+", keyword.lower()) if len(w) > 2 and w not in {"the", "for", "and", "with", "you", "can", "does", "how", "what", "best", "vs", "review"}]
    if not words:
        return False
    for slug in slugs:
        hits = sum(1 for w in words if w in slug)
        if hits >= max(2, int(len(words) * 0.75)):
            return True
    return False


def _pick_keywords(keywords: list, state: dict, domain_filter: str, n: int) -> list:
    covered = set(state["covered_keywords"])
    picked = []
    for kw in keywords:
        if domain_filter != "all" and kw.get("domain") != domain_filter:
            continue
        if kw["keyword"].lower() in covered:
            continue
        if _slug_covers_keyword(kw["keyword"], state["existing_slugs"]):
            continue
        picked.append(kw)
        if len(picked) >= n:
            break
    return picked


def _product_summary(products: list) -> list:
    out = []
    for p in products:
        st = p.get("store") or {}
        out.append(
            {
                "product_name": p["product_name"],
                "brand": p.get("brand", ""),
                "category": p.get("category", ""),
                "use_case": p.get("use_case", ""),
                "active_ingredient": p.get("active_ingredient", ""),
                "mechanism": p.get("mechanism", ""),
                "sold_in_store": bool(st.get("enabled")),
                "price_cad": st.get("price_cad"),
            }
        )
    return out


def _refresh_briefs(state: dict, product_lookup: dict, n: int) -> List[ResearchBrief]:
    """Build briefs that regenerate the oldest published articles in place."""
    from datetime import datetime, timedelta, timezone

    try:
        docs = sanity_client.query(OLDEST_ARTICLES, {"limit": n}) or []
    except Exception as e:  # noqa: BLE001
        log.warning("Could not query oldest articles: %s", e)
        return []
    cutoff = datetime.now(timezone.utc) - timedelta(days=REFRESH_AFTER_DAYS)
    briefs: List[ResearchBrief] = []
    for d in docs:
        published = d.get("publishedAt")
        try:
            if published and datetime.fromisoformat(published.replace("Z", "+00:00")) > cutoff:
                continue
        except ValueError:
            pass
        content_type = _TYPE_TO_CONTENT.get(d.get("_type"), "faq")
        related = [p for name, p in product_lookup.items() if name.lower() in (d.get("title") or "").lower()][:6]
        if not related and d.get("productName") and d["productName"] in product_lookup:
            related = [product_lookup[d["productName"]]]
        briefs.append(
            ResearchBrief(
                topic=d.get("title") or d.get("targetKeyword") or "Updated guide",
                content_type=content_type,
                domain="product_review" if content_type in ("review", "comparison") else "joint_pain",
                target_product=d.get("productName"),
                target_keyword=(d.get("targetKeyword") or d.get("title") or "").lower(),
                keywords=[d.get("targetKeyword") or d.get("title") or ""],
                gap_reason=f"Refresh: last updated {published or 'unknown'}",
                relevant_products=related,
                refresh_slug=d.get("slug"),
            )
        )
    return briefs


def run(
    domain_filter: str = "all",
    dry_run: bool = False,
    max_briefs: int = 3,
) -> tuple:
    """Run the research agent.

    Returns (list[ResearchBrief], total_tokens_used).
    """
    products = _load_products()
    keywords = _load_keywords()
    state = _gather_state(dry_run=dry_run)
    product_lookup = {p["product_name"]: p for p in products}
    brand_lookup = {}
    for p in products:
        brand_lookup.setdefault((p.get("brand") or "").lower(), []).append(p)

    # Keep the backlog topped up so the pipeline never idles
    uncovered = _pick_keywords(keywords, state, "all", 10_000)
    try:
        added = keyword_agent.replenish(products, state["covered_keywords"], len(uncovered), dry_run=dry_run)
        if added:
            keywords = _load_keywords()
    except Exception as e:  # noqa: BLE001
        log.warning("Keyword replenishment failed: %s", e)

    picked = _pick_keywords(keywords, state, domain_filter, max_briefs)
    mode = "keywords" if picked else "gaps"
    log.info("Research mode: %s (%d backlog keywords, %d uncovered, %d already covered)", mode, len(keywords), len(uncovered), len(state["covered_keywords"]))

    # Last resort: refresh the oldest articles so the site never goes stale
    if not picked and not state["products_without_reviews"] and not dry_run:
        refresh = _refresh_briefs(state, product_lookup, max_briefs)
        if refresh:
            log.info("Research mode: refresh — updating %d oldest articles", len(refresh))
            return refresh, 0

    if picked:
        task = f"""## Target keywords (one article each, in this order)
{json.dumps(picked, indent=2)}

For EACH keyword produce one brief. Keep content_type and domain exactly as given.
Set target_keyword to the keyword string exactly as given.
Set target_product to the single product name (from the catalog) when content_type is "review", otherwise null.
Choose relevant_products from the catalog by product_name; prefer products with sold_in_store = true where they genuinely fit, but never exclude a better-fitting product just because we do not sell it."""
    else:
        task = f"""## No uncovered keywords remain — fall back to content gaps
Products without reviews: {json.dumps(state['products_without_reviews'][:20], indent=2)}
Content counts: {json.dumps(state['content_counts'], indent=2)}
Existing slugs: {json.dumps(state['existing_slugs'][:60])}

Suggest exactly {max_briefs} high-priority articles. Favour reviews of products with sold_in_store = true that have no review yet. Set target_keyword to the realistic search query the article should rank for."""

    user_prompt = f"""Here is the product catalog and the current task.

## Product catalog
{json.dumps(_product_summary(products), indent=2)}

## Domain filter
{domain_filter}

{task}

For each article provide:
- topic: a specific, click-worthy article title that answers the query (not a generic headline)
- content_type: one of "review", "best-for", "comparison", "faq"
- domain: one of "joint_pain", "muscle_pain", "product_review"
- target_product: product name if a review, otherwise null
- target_keyword: the exact search query the article is written to answer
- keywords: 3-5 supporting SEO keywords/phrases
- gap_reason: one sentence on why this content is worth writing
- relevant_products: list of 2-8 product_name strings from the catalog

Return a JSON object with a single key "briefs" containing the array."""

    system = load_prompt("research_system.txt")
    result = call_llm(system, user_prompt, json_mode=True, model=RESEARCH_MODEL)
    raw_briefs = result["content"].get("briefs", [])

    briefs: List[ResearchBrief] = []
    for i, rb in enumerate(raw_briefs[:max_briefs]):
        relevant = []
        for name in rb.get("relevant_products", []):
            if name in product_lookup:
                relevant.append(product_lookup[name])
            elif name.lower() in brand_lookup:
                relevant.extend(brand_lookup[name.lower()][:2])
        # dedupe preserving order
        seen = set()
        relevant = [p for p in relevant if not (p["product_name"] in seen or seen.add(p["product_name"]))]

        kw_src = picked[i] if i < len(picked) else {}
        briefs.append(
            ResearchBrief(
                topic=rb["topic"],
                content_type=kw_src.get("content_type") or rb["content_type"],
                domain=kw_src.get("domain") or rb["domain"],
                target_product=rb.get("target_product"),
                target_keyword=(kw_src.get("keyword") or rb.get("target_keyword") or rb["topic"]).lower(),
                keywords=rb.get("keywords", []),
                gap_reason=rb.get("gap_reason", ""),
                relevant_products=relevant,
            )
        )

    total_tokens = result["input_tokens"] + result["output_tokens"]
    log.info("Research agent produced %d briefs (%d tokens)", len(briefs), total_tokens)
    return briefs, total_tokens
