import Link from "next/link"
import type { Metadata } from "next"
import { getStoreProducts } from "@/lib/sanity"
import StoreProductCard from "@/components/store/store-product-card"
import Disclosure from "@/components/disclosure"
import { STORE, formatCad } from "@/lib/store-config"

export const metadata: Metadata = {
  title: "Shop Topical Pain Relief in Canada",
  description:
    "Buy Biofreeze, Voltaren, Cryoderm and other topical pain relief gels, creams and roll-ons. Ships across Canada, free shipping over $75.",
}

export const revalidate = 600

export default async function ShopPage() {
  const products = await getStoreProducts()

  const brands = Array.from(new Set(products.map((p) => p.brand).filter(Boolean))) as string[]
  brands.sort()

  const itemListSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: products.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: `${STORE.siteUrl}/shop/${p.slug}`,
      name: p.name,
    })),
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListSchema) }} />
      <div className="medical-breadcrumb">
        <Link href="/" className="medical-breadcrumb-item">
          Home
        </Link>
        <span className="medical-breadcrumb-separator">/</span>
        <span className="font-medium">Shop</span>
      </div>

      <h1 className="text-3xl font-bold mb-2 text-primary">Shop topical pain relief</h1>
      <p className="text-gray-600 mb-4">
        Genuine products from licensed Canadian distributors, shipped across {STORE.shipsToLabel}. Flat{" "}
        {formatCad(STORE.flatShippingCad)} shipping, free over {formatCad(STORE.freeShippingThresholdCad)}.
      </p>
      <Disclosure />

      {brands.length > 1 && (
        <div className="flex flex-wrap gap-2 mb-8">
          {brands.map((b) => (
            <a key={b} href={`#brand-${b.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`} className="medical-tag">
              {b}
            </a>
          ))}
        </div>
      )}

      {products.length === 0 ? (
        <div className="text-center py-16 bg-gray-50 rounded-lg">
          <p className="text-xl text-gray-600">The store is being stocked.</p>
          <p className="mt-2 text-gray-500">
            In the meantime, read our <Link href="/reviews" className="text-primary underline">reviews</Link> and{" "}
            <Link href="/compare" className="text-primary underline">comparisons</Link>.
          </p>
        </div>
      ) : (
        brands.map((brand) => {
          const group = products.filter((p) => p.brand === brand)
          return (
            <section key={brand} id={`brand-${brand.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`} className="mb-12">
              <h2 className="text-2xl font-bold mb-4">{brand}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {group.map((p) => (
                  <StoreProductCard key={p._id} product={p} />
                ))}
              </div>
            </section>
          )
        })
      )}
    </div>
  )
}
