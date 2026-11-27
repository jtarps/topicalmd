import Image from "next/image"
import { isSanityImage, productImageUrl } from "@/lib/product-image"

type Props = {
  product: { name: string; image?: any; externalImageUrl?: string | null }
  className?: string
  sizes?: string
  priority?: boolean
}

/**
 * Renders a product image. Sanity images go through next/image; supplier-hosted
 * images use a plain <img> so we don't need to whitelist every vendor CDN.
 */
export default function ProductImage({ product, className = "object-contain", sizes = "(max-width: 768px) 100vw, 33vw", priority }: Props) {
  const src = productImageUrl(product)
  if (isSanityImage(product)) {
    return <Image src={src} alt={product.name} fill className={className} sizes={sizes} priority={priority} />
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={product.name} className={`absolute inset-0 h-full w-full ${className}`} loading={priority ? "eager" : "lazy"} />
}
