"""Data contract for the Research Agent output."""

from typing import TypedDict, List, Optional
from typing_extensions import NotRequired


class ResearchBrief(TypedDict):
    topic: str                    # e.g. "Voltaren vs Biofreeze: Which Works Better for Knee Pain?"
    content_type: str             # review | best-for | comparison | faq
    domain: str                   # joint_pain | muscle_pain | product_review
    target_product: Optional[str] # product name (for reviews) or None
    target_keyword: str           # the exact search query this article answers
    keywords: List[str]           # supporting SEO keywords
    gap_reason: str               # why this content is needed
    relevant_products: List[dict] # subset of the catalog for the writer (includes store info)
    refresh_slug: NotRequired[Optional[str]]  # when set, regenerate the existing article at this slug in place
