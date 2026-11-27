import Link from "next/link"
import ProductImage from "./product-image"
import Price from "./price"
import AddToCartButton from "./add-to-cart-button"
import { productImageUrl } from "@/lib/product-image"
import type { StoreProduct } from "@/lib/sanity"

export default function StoreProductCard({ product }: { product: StoreProduct }) {
  return (
    <div className="medical-card flex flex-col">
      <Link href={`/shop/${product.slug}`} className="relative block h-48 w-full bg-white p-4">
        <ProductImage product={product} className="object-contain p-4" />
      </Link>
      <div className="flex flex-1 flex-col p-4">
        {product.brand && <p className="text-xs uppercase tracking-wide text-gray-500">{product.brand}</p>}
        <Link href={`/shop/${product.slug}`} className="mt-1 font-medium hover:text-primary">
          {product.name}
        </Link>
        {product.size && <p className="text-sm text-gray-600">{product.size}</p>}
        {product.activeIngredient && <p className="mt-1 text-xs text-gray-500 line-clamp-1">{product.activeIngredient}</p>}
        <div className="mt-auto pt-4">
          <Price priceCad={product.priceCad} compareAtPriceCad={product.compareAtPriceCad} />
          <div className="mt-3 flex flex-col gap-2">
            <AddToCartButton
              product={{ ...product, imageUrl: productImageUrl(product, 200, 200) }}
              className="w-full"
            />
            {product.reviewSlug && (
              <Link href={`/review/${product.reviewSlug}`} className="text-center text-sm text-primary hover:underline">
                Read our review
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
