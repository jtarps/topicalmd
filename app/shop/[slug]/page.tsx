import Link from "next/link"
import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { getStoreProduct, getStoreProductSlugs } from "@/lib/sanity"
import ProductImage from "@/components/store/product-image"
import BuyBox from "@/components/store/buy-box"
import Disclosure from "@/components/disclosure"
import RelatedContent from "@/components/related-content"
import { productImageUrl } from "@/lib/product-image"
import { STORE } from "@/lib/store-config"
import { AlertTriangle } from "lucide-react"

type Props = { params: Promise<{ slug: string }> }

export const revalidate = 600

export async function generateStaticParams() {
  const slugs = await getStoreProductSlugs()
  return (slugs || []).map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const product = await getStoreProduct(slug)
  if (!product) return { title: "Product not found" }
  const title = `${product.name}${product.size ? ` (${product.size})` : ""} – Buy in Canada`
  return {
    title,
    description:
      product.shortDescription ||
      `Buy ${product.name} online in Canada from TopicalMD. ${product.activeIngredient ? `Active ingredient: ${product.activeIngredient}. ` : ""}Fast shipping across Canada.`,
    openGraph: { title, images: [productImageUrl(product, 1200, 1200)] },
  }
}

export default async function ShopProductPage({ params }: Props) {
  const { slug } = await params
  const product = await getStoreProduct(slug)
  if (!product || !product.storeEnabled) notFound()

  const imageUrl = productImageUrl(product, 800, 800)
  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: imageUrl.startsWith("http") ? [imageUrl] : undefined,
    description: product.shortDescription || product.notes || undefined,
    sku: product.sku || undefined,
    gtin: product.gtin || undefined,
    brand: product.brand ? { "@type": "Brand", name: product.brand } : undefined,
    offers: product.priceCad
      ? {
          "@type": "Offer",
          url: `${STORE.siteUrl}/shop/${product.slug}`,
          priceCurrency: "CAD",
          price: product.priceCad.toFixed(2),
          availability: product.inStock === false ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
          itemCondition: "https://schema.org/NewCondition",
          seller: { "@type": "Organization", name: STORE.name },
          shippingDetails: {
            "@type": "OfferShippingDetails",
            shippingDestination: { "@type": "DefinedRegion", addressCountry: "CA" },
            shippingRate: { "@type": "MonetaryAmount", value: STORE.flatShippingCad, currency: "CAD" },
          },
        }
      : undefined,
  }

  const facts: Array<[string, string | undefined]> = [
    ["Brand", product.brand],
    ["Size", product.size],
    ["Form", product.form],
    ["Active ingredient", product.activeIngredient],
    ["How it works", product.mechanism],
    ["Availability", product.OTC === false ? "Prescription" : product.OTC ? "Over the counter" : undefined],
  ]

  return (
    <div className="container mx-auto px-4 py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }} />
      <div className="medical-breadcrumb">
        <Link href="/" className="medical-breadcrumb-item">
          Home
        </Link>
        <span className="medical-breadcrumb-separator">/</span>
        <Link href="/shop" className="medical-breadcrumb-item">
          Shop
        </Link>
        <span className="medical-breadcrumb-separator">/</span>
        <span className="font-medium">{product.name}</span>
      </div>

      <div className="grid md:grid-cols-2 gap-10">
        <div className="relative h-[380px] md:h-[480px] bg-white rounded-lg border">
          <ProductImage product={product} className="object-contain p-8" sizes="(max-width: 768px) 100vw, 50vw" priority />
        </div>
        <div>
          {product.brand && <p className="text-sm uppercase tracking-wide text-gray-500">{product.brand}</p>}
          <h1 className="text-3xl font-bold mb-3">{product.name}</h1>
          {product.shortDescription && <p className="text-gray-700 mb-5">{product.shortDescription}</p>}

          <BuyBox
            product={{
              _id: product._id,
              slug: product.slug,
              name: product.name,
              priceCad: product.priceCad,
              compareAtPriceCad: product.compareAtPriceCad,
              inStock: product.inStock,
              sku: product.sku,
              imageUrl: productImageUrl(product, 200, 200),
            }}
          />

          {product.reviewSlug && (
            <p className="mt-4 text-sm">
              Not sure yet?{" "}
              <Link href={`/review/${product.reviewSlug}`} className="text-primary underline">
                Read our full review of {product.name}
              </Link>
              .
            </p>
          )}
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-8 mt-12">
        <div className="md:col-span-2 space-y-8">
          <section>
            <h2 className="text-2xl font-bold mb-4">Product details</h2>
            <dl className="grid sm:grid-cols-2 gap-x-8 gap-y-3 text-sm">
              {facts
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 border-b py-2">
                    <dt className="text-gray-500">{k}</dt>
                    <dd className="text-right font-medium">{v}</dd>
                  </div>
                ))}
            </dl>
            {product.notes && <p className="mt-4 text-gray-700">{product.notes}</p>}
            {product.ingredients && product.ingredients.length > 0 && (
              <p className="mt-4 text-sm text-gray-700">
                Learn about the ingredients:{" "}
                {product.ingredients.map((ing, i) => (
                  <span key={ing._id}>
                    <Link href={`/ingredient/${ing.slug}`} className="text-primary underline">
                      {ing.title}
                    </Link>
                    {i < product.ingredients!.length - 1 ? ", " : ""}
                  </span>
                ))}
              </p>
            )}
          </section>

          <div className="medical-warning">
            <div className="flex items-start">
              <AlertTriangle className="h-5 w-5 mr-2 flex-shrink-0 mt-0.5" />
              <p className="text-sm">
                Always read and follow the label. Topical pain relievers are for external use only. Do not apply to broken
                skin, do not combine with heating pads, and stop use if irritation develops. Talk to your pharmacist if you
                are pregnant, breastfeeding, taking blood thinners, or using other NSAIDs.
              </p>
            </div>
          </div>

          <Disclosure />
        </div>
        <aside>
          {product.relatedContent && product.relatedContent.length > 0 && <RelatedContent content={product.relatedContent} />}
        </aside>
      </div>
    </div>
  )
}
