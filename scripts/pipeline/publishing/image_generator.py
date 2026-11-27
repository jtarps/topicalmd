"""Image acquisition — downloads catalog product photos or generates editorial images via DALL-E 3."""

import logging
from typing import Optional

import requests
from openai import OpenAI

from scripts.pipeline.config import (
    DALLE_IMAGE_QUALITY,
    DALLE_IMAGE_SIZE,
    OPENAI_API_KEY,
)
from scripts.pipeline.publishing.sanity_client import upload_image

log = logging.getLogger(__name__)

_oai = OpenAI(api_key=OPENAI_API_KEY) if OPENAI_API_KEY else None

# ── DALL-E prompt templates per content type ────────────────────────────────
_DALLE_PROMPTS = {
    "best-for": (
        "A clean, modern medical illustration showing {topic}. "
        "Minimal style, soft blue-green palette, no text, no faces, "
        "suitable as a blog hero image. Professional healthcare aesthetic."
    ),
    "comparison": (
        "A clean split-view product photography layout showing two topical pain relief products "
        "side by side on a white background. Minimal, no text, studio lighting."
    ),
    "faq": (
        "A clean infographic-style illustration representing common questions about {topic}. "
        "Minimal design, question mark motifs, soft pastel medical palette, no text."
    ),
    "review": (
        "A product photography style image of a generic topical pain cream tube "
        "on a clean white background with soft shadows. Studio lighting, minimal."
    ),
}


def fetch_product_image(image_url: str) -> Optional[bytes]:
    """Download the product photo referenced in our catalog (usually the supplier's CDN)."""
    if not image_url:
        return None
    try:
        resp = requests.get(image_url, timeout=20, headers={"User-Agent": "TopicalMD-pipeline/2.0"})
        if resp.status_code == 200 and len(resp.content) > 1000 and resp.headers.get("Content-Type", "").startswith("image/"):
            log.info("Fetched product image %s", image_url)
            return resp.content
        log.warning("Product image fetch returned %s for %s", resp.status_code, image_url)
    except requests.RequestException as e:
        log.warning("Failed to fetch product image %s: %s", image_url, e)
    return None


def generate_editorial_image(topic: str, content_type: str) -> Optional[bytes]:
    """Generate an editorial hero image using DALL-E 3. Returns image bytes or None."""
    if not _oai:
        log.warning("OpenAI client not configured — skipping image generation")
        return None

    template = _DALLE_PROMPTS.get(content_type, _DALLE_PROMPTS["best-for"])
    prompt = template.format(topic=topic)

    try:
        response = _oai.images.generate(
            model="dall-e-3",
            prompt=prompt,
            size=DALLE_IMAGE_SIZE,
            quality=DALLE_IMAGE_QUALITY,
            n=1,
        )
        image_url = response.data[0].url
        img_resp = requests.get(image_url, timeout=30)
        img_resp.raise_for_status()
        log.info("Generated DALL-E image for '%s' (%s)", topic, content_type)
        return img_resp.content
    except Exception as e:
        log.error("DALL-E image generation failed: %s", e)
        return None


def acquire_image(
    topic: str,
    content_type: str,
    product_image_url: Optional[str] = None,
    dry_run: bool = False,
) -> Optional[dict]:
    """Get an image — the catalog product photo for reviews, DALL-E for editorial — and upload to Sanity.

    Returns a Sanity image reference dict like {"_type": "image", "asset": {"_type": "reference", "_ref": "image-..."}}
    or None if no image could be acquired.
    """
    image_bytes: Optional[bytes] = None
    filename = "image.jpg"

    # Strategy 1: use the product photo from our catalog / supplier feed
    if product_image_url:
        image_bytes = fetch_product_image(product_image_url)
        if image_bytes:
            filename = "product-photo.jpg"

    # Strategy 2: generate editorial image via DALL-E
    if image_bytes is None:
        image_bytes = generate_editorial_image(topic, content_type)
        if image_bytes:
            filename = f"editorial-{content_type}.jpg"

    if image_bytes is None:
        return None

    if dry_run:
        log.info("DRY RUN — would upload %d bytes as %s", len(image_bytes), filename)
        return {"_type": "image", "asset": {"_type": "reference", "_ref": "image-dry-run"}}

    asset_id = upload_image(image_bytes, filename)
    if not asset_id:
        return None

    return {
        "_type": "image",
        "asset": {"_type": "reference", "_ref": asset_id},
    }
