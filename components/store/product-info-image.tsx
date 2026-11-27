import ProductImage from "./product-image"

/** Thin wrapper so server components can render a small product thumbnail. */
export default function ProductInfoImage({ product }: { product: { name: string; image?: any; externalImageUrl?: string | null } }) {
  return <ProductImage product={product} className="object-contain" sizes="80px" />
}
