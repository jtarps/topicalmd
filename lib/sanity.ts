import { createClient } from "next-sanity"

export const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || process.env.SANITY_PROJECT_ID,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || process.env.SANITY_DATASET || "production",
  apiVersion: "2023-05-03",
  useCdn: process.env.NODE_ENV === "production",
  token: process.env.SANITY_API_TOKEN,
})

// Homepage data
export async function getHomepageData() {
  try {
    return await client.fetch(`{
      "featuredReviews": *[_type == "review"] | order(publishedAt desc) [0...3] {
        _id,
        title,
        "slug": slug.current,
        excerpt,
        mainImage
      },
      "featuredUseCases": *[_type == "useCase"] | order(publishedAt desc) [0...3] {
        _id,
        title,
        "slug": slug.current,
        excerpt,
        mainImage
      },
      "featuredComparisons": *[_type == "comparison"] | order(publishedAt desc) [0...3] {
        _id,
        title,
        "slug": slug.current,
        excerpt,
        mainImage
      },
      "featuredIngredients": *[_type == "ingredient"] | order(publishedAt desc) [0...2] {
        _id,
        title,
        "slug": slug.current,
        excerpt,
        mainImage
      },
      "featuredFaqs": *[_type == "faq"] | order(publishedAt desc) [0...2] {
        _id,
        title,
        "slug": slug.current,
        excerpt
      }
    }`)
  } catch (error) {
    console.error("Error fetching homepage data:", error)
    // Return empty data structure to prevent errors
    return {
      featuredReviews: [],
      featuredUseCases: [],
      featuredComparisons: [],
      featuredIngredients: [],
      featuredFaqs: [],
    }
  }
}

// Reviews
export async function getAllReviewSlugs() {
  try {
    const slugs = await client.fetch(`*[_type == "review"].slug.current`)
    return slugs
  } catch (error) {
    console.error("Error fetching review slugs:", error)
    return []
  }
}

export async function getReview(slug: string) {
  try {
    return await client.fetch(
      `
      *[_type == "review" && slug.current == $slug][0] {
        _id,
        title,
        "slug": slug.current,
        excerpt,
        mainImage,
        rating,
        publishedAt,
        reviewedBy,
        content,
        product->{
          _id,
          name,
          image,
          price,
          brand,
          size,
          activeIngredient,
          shortDescription,
          "slug": slug.current,
          storeEnabled,
          priceCad,
          compareAtPriceCad,
          inStock,
          externalImageUrl,
        },
        pros,
        cons,
        helpfulYes,
        helpfulNo,
        "relatedContent": *[_type in ["review", "useCase", "comparison", "ingredient", "faq"] && references(^._id)] {
          _id,
          title,
          "slug": slug.current,
          _type
        }
      }
    `,
      { slug },
    )
  } catch (error) {
    console.error(`Error fetching review with slug ${slug}:`, error)
    return null
  }
}

// Use Cases
export async function getAllUseCaseSlugs() {
  try {
    const slugs = await client.fetch(`*[_type == "useCase"].slug.current`)
    return slugs
  } catch (error) {
    console.error("Error fetching useCase slugs:", error)
    return []
  }
}

export async function getUseCase(slug: string) {
  try {
    return await client.fetch(
      `
      *[_type == "useCase" && slug.current == $slug][0] {
        _id,
        title,
        "slug": slug.current,
        excerpt,
        mainImage,
        introduction,
        content,
        categories,
        "recommendedProducts": *[_type == "product" && references(^._id)] {
          _id,
          name,
          image,
          price,
          brand,
          shortDescription,
          "reviewSlug": *[_type == "review" && references(^._id)][0].slug.current,
          "slug": slug.current,
          storeEnabled,
          priceCad,
          compareAtPriceCad,
          inStock,
          externalImageUrl,
        },
        "relatedContent": *[_type in ["review", "useCase", "comparison", "ingredient", "faq"] && references(^._id)] {
          _id,
          title,
          "slug": slug.current,
          _type
        }
      }
    `,
      { slug },
    )
  } catch (error) {
    console.error(`Error fetching useCase with slug ${slug}:`, error)
    return null
  }
}

// Comparisons
export async function getAllComparisonSlugs() {
  try {
    const slugs = await client.fetch(`*[_type == "comparison"].slug.current`)
    return slugs
  } catch (error) {
    console.error("Error fetching comparison slugs:", error)
    return []
  }
}

export async function getComparison(slug: string) {
  try {
    return await client.fetch(
      `
      *[_type == "comparison" && slug.current == $slug][0] {
        _id,
        title,
        "slug": slug.current,
        excerpt,
        mainImage,
        introduction,
        content,
        "products": products[]{
          "_id": product->_id,
          "name": product->name,
          "image": product->image,
          "price": product->price,
          "brand": product->brand,
          "size": product->size,
          "slug": product->slug.current,
          "storeEnabled": product->storeEnabled,
          "priceCad": product->priceCad,
          "compareAtPriceCad": product->compareAtPriceCad,
          "inStock": product->inStock,
          "externalImageUrl": product->externalImageUrl,
          values
        },
        criteria,
        "winner": winner->{
          name,
          image
        },
        winnerReason,
        "relatedContent": *[_type in ["review", "useCase", "comparison", "ingredient", "faq"] && references(^._id)] {
          _id,
          title,
          "slug": slug.current,
          _type
        }
      }
    `,
      { slug },
    )
  } catch (error) {
    console.error(`Error fetching comparison with slug ${slug}:`, error)
    return null
  }
}

// Ingredients
export async function getAllIngredientSlugs() {
  try {
    const slugs = await client.fetch(`*[_type == "ingredient"].slug.current`)
    return slugs
  } catch (error) {
    console.error("Error fetching ingredient slugs:", error)
    return []
  }
}

export async function getIngredient(slug: string) {
  try {
    return await client.fetch(
      `
      *[_type == "ingredient" && slug.current == $slug][0] {
        _id,
        title,
        "slug": slug.current,
        excerpt,
        mainImage,
        content,
        scientificName,
        origin,
        category,
        benefits,
        sideEffects,
        "relatedContent": *[_type in ["review", "useCase", "comparison", "ingredient", "faq"] && references(^._id)] {
          _id,
          title,
          "slug": slug.current,
          _type
        }
      }
    `,
      { slug },
    )
  } catch (error) {
    console.error(`Error fetching ingredient with slug ${slug}:`, error)
    return null
  }
}

// FAQs
export async function getAllFaqSlugs() {
  try {
    const slugs = await client.fetch(`*[_type == "faq"].slug.current`)
    return slugs
  } catch (error) {
    console.error("Error fetching FAQ slugs:", error)
    return []
  }
}

export async function getFaq(slug: string) {
  try {
    return await client.fetch(
      `
      *[_type == "faq" && slug.current == $slug][0] {
        _id,
        title,
        "slug": slug.current,
        excerpt,
        answer,
        sources,
        "relatedFaqs": *[_type == "faq" && references(^._id)] {
          _id,
          title,
          "slug": slug.current
        },
        "relatedContent": *[_type in ["review", "useCase", "comparison", "ingredient"] && references(^._id)] {
          _id,
          title,
          "slug": slug.current,
          _type
        }
      }
    `,
      { slug },
    )
  } catch (error) {
    console.error(`Error fetching FAQ with slug ${slug}:`, error)
    return null
  }
}

// Condition category pages - find use cases by category slug
export async function getUseCasesByCategory(categorySlug: string) {
  try {
    return await client.fetch(
      `
      {
        "useCases": *[_type == "useCase" && $categorySlug in categories] | order(publishedAt desc) {
          _id,
          title,
          "slug": slug.current,
          excerpt,
          mainImage,
          categories
        },
        "relatedProducts": *[_type == "product" && $categorySlug in useCases[]->categories] {
          _id,
          name,
          image,
          price,
          brand,
          shortDescription,
          "reviewSlug": *[_type == "review" && references(^._id)][0].slug.current,
          "slug": slug.current,
          storeEnabled,
          priceCad,
          compareAtPriceCad,
          inStock,
          externalImageUrl,
        },
        "relatedReviews": *[_type == "review" && $categorySlug in product->useCases[]->categories] | order(publishedAt desc) [0...6] {
          _id,
          title,
          "slug": slug.current,
          excerpt,
          mainImage,
          rating
        }
      }
    `,
      { categorySlug },
    )
  } catch (error) {
    console.error(`Error fetching use cases for category ${categorySlug}:`, error)
    return { useCases: [], relatedProducts: [], relatedReviews: [] }
  }
}

// Get all products for comparison tool
export async function getAllProducts() {
  try {
    return await client.fetch(`
      *[_type == "product"] | order(name asc) {
        _id,
        name,
        image,
        brand,
        price,
        size,
        form,
        activeIngredient,
        OTC,
        "slug": slug.current,
          storeEnabled,
          priceCad,
          compareAtPriceCad,
          inStock,
          externalImageUrl,
        "reviewSlug": *[_type == "review" && references(^._id)][0].slug.current,
        "ingredients": ingredients[]->{ _id, title, "slug": slug.current }
      }
    `)
  } catch (error) {
    console.error("Error fetching all products:", error)
    return []
  }
}

// Get all content for reviews page
export async function getAllReviews() {
  try {
    return await client.fetch(`
      *[_type == "review"] | order(publishedAt desc) {
        _id,
        title,
        "slug": slug.current,
        excerpt,
        mainImage,
        rating,
        product->{
          brand
        }
      }
    `)
  } catch (error) {
    console.error("Error fetching all reviews:", error)
    return []
  }
}

// Get all content for best-for page
export async function getAllUseCases() {
  try {
    return await client.fetch(`
      *[_type == "useCase"] | order(publishedAt desc) {
        _id,
        title,
        "slug": slug.current,
        excerpt,
        mainImage,
        categories
      }
    `)
  } catch (error) {
    console.error("Error fetching all use cases:", error)
    return []
  }
}

// Get all content for comparisons page
export async function getAllComparisons() {
  try {
    return await client.fetch(`
      *[_type == "comparison"] | order(publishedAt desc) {
        _id,
        title,
        "slug": slug.current,
        excerpt,
        mainImage
      }
    `)
  } catch (error) {
    console.error("Error fetching all comparisons:", error)
    return []
  }
}

// Get all content for ingredients page
export async function getAllIngredients() {
  try {
    return await client.fetch(`
      *[_type == "ingredient"] | order(title asc) {
        _id,
        title,
        "slug": slug.current,
        excerpt,
        mainImage,
        category
      }
    `)
  } catch (error) {
    console.error("Error fetching all ingredients:", error)
    return []
  }
}

// Get all content for FAQs page
export async function getAllFaqs() {
  try {
    return await client.fetch(`
      *[_type == "faq"] | order(publishedAt desc) {
        _id,
        title,
        "slug": slug.current,
        excerpt
      }
    `)
  } catch (error) {
    console.error("Error fetching all FAQs:", error)
    return []
  }
}


// ── Store ────────────────────────────────────────────────────────────────
const STORE_PRODUCT_PROJECTION = `
  _id,
  name,
  "slug": slug.current,
  image,
  externalImageUrl,
  shortDescription,
  brand,
  size,
  form,
  activeIngredient,
  mechanism,
  category,
  OTC,
  notes,
  storeEnabled,
  priceCad,
  compareAtPriceCad,
  sku,
  gtin,
  inStock,
  weightGrams,
  shipsTo,
  supplier,
  "ingredients": ingredients[]->{ _id, title, "slug": slug.current },
  "reviewSlug": *[_type == "review" && references(^._id)][0].slug.current,
  "relatedContent": *[_type in ["review", "useCase", "comparison"] && references(^._id)] | order(publishedAt desc) [0...6] {
    _id,
    title,
    "slug": slug.current,
    _type
  }
`

export type StoreProduct = {
  _id: string
  name: string
  slug: string
  image?: any
  externalImageUrl?: string
  shortDescription?: string
  brand?: string
  size?: string
  form?: string
  activeIngredient?: string
  mechanism?: string
  category?: string
  OTC?: boolean
  notes?: string
  storeEnabled?: boolean
  priceCad?: number
  compareAtPriceCad?: number
  sku?: string
  gtin?: string
  inStock?: boolean
  weightGrams?: number
  shipsTo?: string[]
  supplier?: string
  ingredients?: Array<{ _id: string; title: string; slug: string }>
  reviewSlug?: string
  relatedContent?: Array<{ _id: string; title: string; slug: string; _type: string }>
}

export async function getStoreProducts(): Promise<StoreProduct[]> {
  try {
    return await client.fetch(
      `*[_type == "product" && storeEnabled == true && defined(priceCad)] | order(inStock desc, brand asc, name asc) { ${STORE_PRODUCT_PROJECTION} }`,
    )
  } catch (error) {
    console.error("Error fetching store products:", error)
    return []
  }
}

export async function getStoreProductSlugs(): Promise<string[]> {
  try {
    return await client.fetch(`*[_type == "product" && storeEnabled == true && defined(slug.current)].slug.current`)
  } catch (error) {
    console.error("Error fetching store product slugs:", error)
    return []
  }
}

export async function getStoreProduct(slug: string): Promise<StoreProduct | null> {
  try {
    return await client.fetch(`*[_type == "product" && slug.current == $slug][0] { ${STORE_PRODUCT_PROJECTION} }`, { slug })
  } catch (error) {
    console.error(`Error fetching store product ${slug}:`, error)
    return null
  }
}

export async function getFeaturedStoreProducts(limit = 4): Promise<StoreProduct[]> {
  try {
    return await client.fetch(
      `*[_type == "product" && storeEnabled == true && inStock == true && defined(priceCad)] | order(brand asc, name asc) [0...$limit] { ${STORE_PRODUCT_PROJECTION} }`,
      { limit },
    )
  } catch (error) {
    console.error("Error fetching featured store products:", error)
    return []
  }
}

/** Server-side price lookup used by checkout — never trust client prices. */
export async function getProductsForCheckout(ids: string[]) {
  if (!ids.length) return []
  try {
    return await client.fetch(
      `*[_type == "product" && _id in $ids && storeEnabled == true && defined(priceCad)] {
        _id, name, "slug": slug.current, priceCad, inStock, sku, supplier, supplierSku, supplierUrl, supplierCostCad, weightGrams, externalImageUrl, image
      }`,
      { ids },
    )
  } catch (error) {
    console.error("Error fetching products for checkout:", error)
    return []
  }
}
