"""Pre-built GROQ queries for gap detection and content inventory."""

# Products that have no review document pointing at them
PRODUCTS_WITHOUT_REVIEWS = """
*[_type == "product"]{
  _id, name, brand, category, activeIngredient, storeEnabled, priceCad, "slug": slug.current
} | order(storeEnabled desc, name asc)
[!(_id in *[_type == "review"].product._ref)]
"""

# Count of published content by document type
CONTENT_COUNTS_BY_TYPE = """
{
  "reviews": count(*[_type == "review"]),
  "useCases": count(*[_type == "useCase"]),
  "comparisons": count(*[_type == "comparison"]),
  "faqs": count(*[_type == "faq"]),
  "ingredients": count(*[_type == "ingredient"]),
  "products": count(*[_type == "product"]),
  "storeProducts": count(*[_type == "product" && storeEnabled == true])
}
"""

# Existing use-case slugs (to avoid duplicating best-for guides)
EXISTING_USECASE_SLUGS = """
*[_type == "useCase"].slug.current
"""

# Existing review slugs
EXISTING_REVIEW_SLUGS = """
*[_type == "review"].slug.current
"""

# Existing comparison slugs
EXISTING_COMPARISON_SLUGS = """
*[_type == "comparison"].slug.current
"""

# Existing FAQ slugs
EXISTING_FAQ_SLUGS = """
*[_type == "faq"].slug.current
"""

# Keywords already covered by any content document (published or draft)
COVERED_TARGET_KEYWORDS = """
*[_type in ["review", "useCase", "comparison", "faq"] && defined(targetKeyword)].targetKeyword
"""

# Oldest published articles, for the refresh fallback
OLDEST_ARTICLES = """
*[_type in ["review", "useCase", "comparison", "faq"] && !(_id in path("drafts.**"))] | order(publishedAt asc) [0...$limit] {
  _id, _type, title, publishedAt, targetKeyword, "slug": slug.current, "productName": product->name
}
"""

# All products with their basic info (for research agent)
ALL_PRODUCTS = """
*[_type == "product"]{
  _id, name, brand, category, activeIngredient, mechanism, storeEnabled, priceCad, "slug": slug.current
} | order(name asc)
"""

# Products currently sold in the store (for writer CTAs)
STORE_PRODUCTS = """
*[_type == "product" && storeEnabled == true && defined(priceCad)]{
  _id, name, brand, priceCad, inStock, size, activeIngredient, "slug": slug.current
} | order(brand asc, name asc)
"""

# Use-case categories currently covered
USECASE_CATEGORIES = """
*[_type == "useCase"].categories[]
"""

# Find a product by exact name (case-insensitive)
PRODUCT_BY_NAME = """
*[_type == "product" && lower(name) == lower($name)][0]{
  _id, name, brand, "slug": slug.current, storeEnabled, externalImageUrl
}
"""

# Find a product by partial name match (for fuzzy lookups)
PRODUCT_BY_NAME_CONTAINS = """
*[_type == "product" && lower(name) match lower($term)]{
  _id, name, brand, "slug": slug.current, storeEnabled, externalImageUrl
} | order(storeEnabled desc, name asc)[0..4]
"""

# All existing reviews with their slugs and product names (for internal linking)
EXISTING_REVIEWS_WITH_PRODUCTS = """
*[_type == "review"]{
  "slug": slug.current,
  title,
  "productName": product->name
} | order(title asc)
"""
