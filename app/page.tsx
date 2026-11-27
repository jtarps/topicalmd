import Link from "next/link"
import { getHomepageData, getFeaturedStoreProducts } from "@/lib/sanity"
import FeaturedCard from "@/components/featured-card"
import StoreProductCard from "@/components/store/store-product-card"
import type { Metadata } from "next"
import { AlertTriangle, BookOpen, Search, Truck, FlaskConical } from "lucide-react"
import EmptyState from "@/components/empty-state"
import { STORE, formatCad } from "@/lib/store-config"

export const metadata: Metadata = {
  title: "TopicalMD - Topical Pain Relief Guides & Canadian Store",
  description:
    "Compare Biofreeze, Voltaren and other pain relief creams, gels and patches, then buy them in one place. Plain-language guides, shipped across Canada.",
}

export const revalidate = 600

export default async function Home() {
  const [{ featuredReviews, featuredUseCases, featuredComparisons, featuredIngredients, featuredFaqs }, storeProducts] =
    await Promise.all([getHomepageData(), getFeaturedStoreProducts(4)])

  const hasContent =
    (featuredReviews && featuredReviews.length > 0) ||
    (featuredUseCases && featuredUseCases.length > 0) ||
    (featuredComparisons && featuredComparisons.length > 0) ||
    (featuredIngredients && featuredIngredients.length > 0) ||
    (featuredFaqs && featuredFaqs.length > 0)

  return (
    <div className="bg-gray-50">
      <div className="bg-primary text-white py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-4xl md:text-5xl font-bold mb-4">Which pain relief cream actually works for you?</h1>
            <p className="text-xl opacity-90 mb-8">
              Straight answers on gels, creams, patches and roll-ons for arthritis, muscle and nerve pain. Then buy the
              right one, shipped anywhere in {STORE.shipsToLabel}.
            </p>
            <div className="relative max-w-xl mx-auto">
              <form action="/search" method="get">
                <div className="flex">
                  <input
                    type="text"
                    name="q"
                    placeholder="Search a product, ingredient or condition..."
                    className="w-full px-4 py-3 rounded-l-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-white/50"
                    required
                  />
                  <button
                    type="submit"
                    className="bg-white text-primary px-6 rounded-r-lg hover:bg-gray-100 transition-colors"
                    aria-label="Search"
                  >
                    <Search className="h-5 w-5" />
                  </button>
                </div>
              </form>
            </div>
            <div className="mt-6 flex flex-wrap justify-center gap-3 text-sm">
              <Link href="/shop" className="bg-white text-primary px-5 py-2 rounded-full font-medium hover:bg-gray-100">
                Shop the store
              </Link>
              <Link href="/compare" className="border border-white/60 px-5 py-2 rounded-full hover:bg-white/10">
                Compare products
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <div className="medical-card p-6 flex flex-col items-center text-center">
            <div className="bg-blue-100 p-3 rounded-full mb-4">
              <FlaskConical className="h-8 w-8 text-primary" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Label-checked</h3>
            <p className="text-gray-600">
              Every claim is checked against the product label, Health Canada and FDA monographs, and published studies.
            </p>
          </div>
          <div className="medical-card p-6 flex flex-col items-center text-center">
            <div className="bg-blue-100 p-3 rounded-full mb-4">
              <BookOpen className="h-8 w-8 text-primary" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Honest about how we work</h3>
            <p className="text-gray-600">
              Articles are drafted with AI and we sell the products we cover. We say so on every page.{" "}
              <Link href="/editorial-policy" className="text-primary underline">
                Read our policy
              </Link>
              .
            </p>
          </div>
          <div className="medical-card p-6 flex flex-col items-center text-center">
            <div className="bg-blue-100 p-3 rounded-full mb-4">
              <Truck className="h-8 w-8 text-primary" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Ships across {STORE.shipsToLabel}</h3>
            <p className="text-gray-600">
              Genuine products from licensed Canadian distributors. Flat {formatCad(STORE.flatShippingCad)} shipping, free
              over {formatCad(STORE.freeShippingThresholdCad)}.
            </p>
          </div>
        </div>

        {storeProducts && storeProducts.length > 0 && (
          <section className="mb-12">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-primary">Popular in the store</h2>
              <Link href="/shop" className="text-primary hover:underline font-medium">
                Shop all
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {storeProducts.map((p) => (
                <StoreProductCard key={p._id} product={p} />
              ))}
            </div>
          </section>
        )}

        <div className="medical-info mb-8">
          <div className="flex items-start">
            <AlertTriangle className="h-6 w-6 mr-3 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="font-medium mb-1">Medical Disclaimer</h4>
              <p className="text-sm">
                The information on this site is for educational purposes only and is not medical advice. Always read the
                label and talk to a pharmacist or doctor before starting a new topical treatment.
              </p>
            </div>
          </div>
        </div>

        {!hasContent && (
          <EmptyState
            title="Content Coming Soon"
            message="We're adding reviews, guides and comparisons. Check back soon."
          />
        )}

        {featuredReviews && featuredReviews.length > 0 && (
          <section className="mb-12">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-primary">Featured Reviews</h2>
              <Link href="/reviews" className="text-primary hover:underline font-medium">
                View all reviews
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {featuredReviews.map((review: any) => (
                <FeaturedCard
                  key={review._id}
                  title={review.title}
                  description={review.excerpt}
                  image={review.mainImage}
                  slug={`/review/${review.slug}`}
                />
              ))}
            </div>
          </section>
        )}

        {featuredUseCases && featuredUseCases.length > 0 && (
          <section className="mb-12">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-primary">Best For Guides</h2>
              <Link href="/best-for" className="text-primary hover:underline font-medium">
                View all guides
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {featuredUseCases.map((useCase: any) => (
                <FeaturedCard
                  key={useCase._id}
                  title={useCase.title}
                  description={useCase.excerpt}
                  image={useCase.mainImage}
                  slug={`/best-for/${useCase.slug}`}
                />
              ))}
            </div>
          </section>
        )}

        {featuredComparisons && featuredComparisons.length > 0 && (
          <section className="mb-12">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-primary">Head-to-Head Comparisons</h2>
              <Link href="/compare" className="text-primary hover:underline font-medium">
                View all comparisons
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {featuredComparisons.map((c: any) => (
                <FeaturedCard key={c._id} title={c.title} description={c.excerpt} image={c.mainImage} slug={`/compare/${c.slug}`} />
              ))}
            </div>
          </section>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {featuredIngredients && featuredIngredients.length > 0 && (
            <section>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-primary">Ingredient Guides</h2>
                <Link href="/ingredient" className="text-primary hover:underline font-medium">
                  View all
                </Link>
              </div>
              <div className="space-y-4">
                {featuredIngredients.map((ing: any) => (
                  <FeaturedCard
                    key={ing._id}
                    title={ing.title}
                    description={ing.excerpt}
                    image={ing.mainImage}
                    slug={`/ingredient/${ing.slug}`}
                    variant="horizontal"
                  />
                ))}
              </div>
            </section>
          )}
          {featuredFaqs && featuredFaqs.length > 0 && (
            <section>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-primary">Common Questions</h2>
                <Link href="/faq" className="text-primary hover:underline font-medium">
                  View all
                </Link>
              </div>
              <div className="space-y-4">
                {featuredFaqs.map((faq: any) => (
                  <FeaturedCard key={faq._id} title={faq.title} description={faq.excerpt} slug={`/faq/${faq.slug}`} variant="horizontal" />
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
