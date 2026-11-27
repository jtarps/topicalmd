import Link from "next/link"
import ProductImage from "@/components/store/product-image"
import Price from "@/components/store/price"
import AddToCartButton from "@/components/store/add-to-cart-button"
import { productImageUrl } from "@/lib/product-image"

type ProductCardProps = {
  product: {
    _id: string
    name: string
    image?: any
    externalImageUrl?: string
    price?: string
    brand?: string
    slug?: string
    reviewSlug?: string
    excerpt?: string
    shortDescription?: string
    storeEnabled?: boolean
    priceCad?: number
    compareAtPriceCad?: number
    inStock?: boolean
  }
}

/**
 * Product card used inside articles (best-for guides, comparisons, condition pages).
 * If we sell the product it gets a real price and an add-to-cart button; otherwise
 * it links to the review so the reader still gets value.
 */
export default function ProductCard({ product }: ProductCardProps) {
  const sellable = Boolean(product.storeEnabled && product.priceCad && product.slug)
  const description = product.shortDescription || product.excerpt

  return (
    <div className="rounded-lg border overflow-hidden hover:shadow-md transition-shadow flex flex-col bg-white">
      <div className="relative h-48 w-full">
        <ProductImage product={product} className="object-contain p-4" />
      </div>
      <div className="p-4 flex flex-col flex-1">
        {product.brand && <p className="text-xs uppercase tracking-wide text-gray-500">{product.brand}</p>}
        <h3 className="font-medium">
          {sellable ? (
            <Link href={`/shop/${product.slug}`} className="hover:text-primary">
              {product.name}
            </Link>
          ) : (
            product.name
          )}
        </h3>

        {sellable ? (
          <div className="mt-2">
            <Price priceCad={product.priceCad} compareAtPriceCad={product.compareAtPriceCad} />
          </div>
        ) : (
          product.price && <p className="mt-2 text-sm text-gray-600">Typical price: {product.price}</p>
        )}

        {description && <p className="text-sm text-gray-600 mt-2 line-clamp-2">{description}</p>}

        <div className="mt-4 flex flex-col gap-2">
          {sellable && (
            <AddToCartButton
              product={{
                _id: product._id,
                slug: product.slug as string,
                name: product.name,
                priceCad: product.priceCad,
                inStock: product.inStock,
                imageUrl: productImageUrl(product, 200, 200),
              }}
              className="w-full"
            />
          )}
          {product.reviewSlug && (
            <Link href={`/review/${product.reviewSlug}`} className="text-primary hover:underline text-sm text-center">
              Read our review
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
