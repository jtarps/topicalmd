import { Check, X } from "lucide-react"
import Link from "next/link"
import ProductImage from "@/components/store/product-image"
import Price from "@/components/store/price"
import AddToCartButton from "@/components/store/add-to-cart-button"
import { productImageUrl } from "@/lib/product-image"

type ComparisonTableProps = {
  products: Array<{
    _id: string
    name: string
    image?: any
    externalImageUrl?: string
    price?: string
    brand?: string
    size?: string
    slug?: string
    storeEnabled?: boolean
    priceCad?: number
    compareAtPriceCad?: number
    inStock?: boolean
    values: Record<string, any>
  }>
  criteria: Array<{
    _id: string
    name: string
    key: string
    type: "text" | "number" | "boolean" | "rating"
  }>
}

export default function ComparisonTable({ products, criteria }: ComparisonTableProps) {
  if (!products || products.length === 0 || !criteria || criteria.length === 0) {
    return null
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr className="bg-gray-50">
            <th className="p-4 text-left border"></th>
            {products.map((product) => {
              const sellable = Boolean(product.storeEnabled && product.priceCad && product.slug)
              return (
                <th key={product._id} className="p-4 text-center border">
                  <div className="flex flex-col items-center space-y-2">
                    <div className="relative h-16 w-16 mx-auto">
                      <ProductImage product={product} sizes="64px" />
                    </div>
                    {sellable ? (
                      <Link href={`/shop/${product.slug}`} className="font-medium hover:text-primary">
                        {product.name}
                      </Link>
                    ) : (
                      <span className="font-medium">{product.name}</span>
                    )}
                    {product.brand && <span className="text-xs text-gray-500">{product.brand}</span>}
                    {sellable ? (
                      <>
                        <Price priceCad={product.priceCad} compareAtPriceCad={product.compareAtPriceCad} size="sm" />
                        <AddToCartButton
                          size="sm"
                          product={{
                            _id: product._id,
                            slug: product.slug as string,
                            name: product.name,
                            priceCad: product.priceCad,
                            inStock: product.inStock,
                            imageUrl: productImageUrl(product, 200, 200),
                          }}
                        />
                      </>
                    ) : (
                      product.price && <span className="text-sm text-gray-600">{product.price}</span>
                    )}
                  </div>
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {criteria.map((criterion) => (
            <tr key={criterion._id} className="border-t hover:bg-gray-50">
              <td className="p-4 font-medium border">{criterion.name}</td>
              {products.map((product) => (
                <td key={`${product._id}-${criterion._id}`} className="p-4 text-center border">
                  {renderValue(product.values?.[criterion.key], criterion.type)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function renderValue(value: any, type: string) {
  if (value === undefined || value === null) {
    return <span className="text-gray-400">-</span>
  }

  switch (type) {
    case "boolean":
      return value ? (
        <Check className="h-5 w-5 text-green-600 mx-auto" />
      ) : (
        <X className="h-5 w-5 text-red-600 mx-auto" />
      )
    case "rating":
      return (
        <div className="flex justify-center">
          <span className="font-medium">{value}/5</span>
        </div>
      )
    default:
      return <span>{value}</span>
  }
}
