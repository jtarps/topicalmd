import Link from "next/link"
import ProductImage from "@/components/store/product-info-image"
import Price from "@/components/store/price"
import AddToCartButton from "@/components/store/add-to-cart-button"
import { productImageUrl } from "@/lib/product-image"
import { STORE, formatCad } from "@/lib/store-config"

type ProductInfoProps = {
  product: {
    _id?: string
    name: string
    slug?: string
    image?: any
    externalImageUrl?: string
    price?: string
    brand?: string
    size?: string
    activeIngredient?: string
    storeEnabled?: boolean
    priceCad?: number
    compareAtPriceCad?: number
    inStock?: boolean
  } | null
}

/** Sidebar product box on review pages. */
export default function ProductInfo({ product }: ProductInfoProps) {
  if (!product) return null
  const sellable = Boolean(product.storeEnabled && product.priceCad && product.slug && product._id)

  return (
    <div className="medical-card mb-6">
      <div className="medical-header flex items-center justify-between">
        <span>Product Information</span>
      </div>
      <div className="p-4">
        <div className="flex items-center space-x-4 mb-4">
          <div className="relative h-20 w-20 flex-shrink-0">
            <ProductImage product={product} />
          </div>
          <h3 className="text-lg font-bold">{product.name}</h3>
        </div>

        <dl className="space-y-2 mb-4">
          {product.brand && (
            <div className="flex justify-between">
              <dt className="text-sm font-medium text-gray-500">Brand</dt>
              <dd className="text-gray-900">{product.brand}</dd>
            </div>
          )}
          {product.size && (
            <div className="flex justify-between">
              <dt className="text-sm font-medium text-gray-500">Size</dt>
              <dd className="text-gray-900">{product.size}</dd>
            </div>
          )}
          {product.activeIngredient && (
            <div className="flex justify-between gap-4">
              <dt className="text-sm font-medium text-gray-500">Active</dt>
              <dd className="text-gray-900 text-right">{product.activeIngredient}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-sm font-medium text-gray-500">Price</dt>
            <dd className="text-gray-900 font-medium">
              {sellable ? <Price priceCad={product.priceCad} compareAtPriceCad={product.compareAtPriceCad} size="sm" /> : product.price || "—"}
            </dd>
          </div>
        </dl>

        {sellable ? (
          <div className="space-y-2">
            <AddToCartButton
              product={{
                _id: product._id as string,
                slug: product.slug as string,
                name: product.name,
                priceCad: product.priceCad,
                inStock: product.inStock,
                imageUrl: productImageUrl(product, 200, 200),
              }}
              className="w-full"
            />
            <Link href={`/shop/${product.slug}`} className="block text-center text-sm text-primary hover:underline">
              View in store
            </Link>
            <p className="text-xs text-center text-gray-500">
              Ships across {STORE.shipsToLabel}. Free shipping over {formatCad(STORE.freeShippingThresholdCad)}.
            </p>
          </div>
        ) : (
          <p className="text-xs text-gray-500">Not currently sold in the TopicalMD store.</p>
        )}
      </div>
    </div>
  )
}
