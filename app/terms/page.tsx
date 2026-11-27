import type { Metadata } from "next"
import Link from "next/link"
import { STORE } from "@/lib/store-config"

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms for using the TopicalMD website and store.",
}

export default function TermsPage() {
  return (
    <div className="container mx-auto px-4 py-12">
      <article className="prose max-w-3xl mx-auto">
        <h1 className="text-4xl font-bold text-primary mb-6">Terms of service</h1>

        <h2>Using the site</h2>
        <p>
          By using TopicalMD you agree to these terms. Content is for general information and is not medical advice;
          see our <Link href="/medical-disclaimer">medical disclaimer</Link>. We try to keep information accurate but
          cannot guarantee it is complete or current.
        </p>

        <h2>Orders</h2>
        <p>
          All prices are in Canadian dollars. Applicable taxes are calculated at checkout. We may cancel an order and
          refund you in full if a product becomes unavailable or a pricing error occurred. We ship only to addresses in{" "}
          {STORE.shipsToLabel}. Shipping and return terms are set out on our{" "}
          <Link href="/shipping-returns">shipping and returns</Link> page.
        </p>

        <h2>Product use</h2>
        <p>
          Products are supplied as packaged by the manufacturer. Use them only as directed on the label. You are
          responsible for confirming a product is appropriate for you, if necessary with a health professional.
        </p>

        <h2>Intellectual property</h2>
        <p>
          Site content is owned by TopicalMD or used with permission. You may share links and brief quotations with
          attribution. Product names and trademarks belong to their respective owners and are used only to identify the
          products sold.
        </p>

        <h2>Liability</h2>
        <p>
          To the extent permitted by law, TopicalMD is not liable for indirect or consequential loss arising from use of
          the site or products purchased through it. Nothing in these terms limits rights you have under consumer
          protection law in your province.
        </p>

        <h2>Contact</h2>
        <p>
          Questions about these terms: <a href={`mailto:${STORE.supportEmail}`}>{STORE.supportEmail}</a>.
        </p>
      </article>
    </div>
  )
}
