import { urlForImage } from "@/lib/sanity-image"

type ImageSource = { image?: any; externalImageUrl?: string | null }

/**
 * Resolve the best available image URL for a product.
 * Prefers the Sanity-hosted image, falls back to the supplier's image URL, then a placeholder.
 */
export function productImageUrl(product: ImageSource, width = 600, height = 600): string {
  if (product.image?.asset) {
    try {
      const url = urlForImage(product.image).width(width).height(height).fit("max").url()
      if (url) return url
    } catch {
      // fall through
    }
  }
  if (product.externalImageUrl) return product.externalImageUrl
  return "/placeholder.svg"
}

export function isSanityImage(product: ImageSource): boolean {
  return Boolean(product.image?.asset)
}
