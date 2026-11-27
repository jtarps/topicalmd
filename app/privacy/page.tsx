import type { Metadata } from "next"
import { STORE } from "@/lib/store-config"

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What TopicalMD collects, why, and how to reach us about it.",
}

export default function PrivacyPage() {
  return (
    <div className="container mx-auto px-4 py-12">
      <article className="prose max-w-3xl mx-auto">
        <h1 className="text-4xl font-bold text-primary mb-6">Privacy policy</h1>
        <p>Last updated: {new Date().toLocaleDateString("en-CA", { year: "numeric", month: "long" })}</p>

        <h2>What we collect</h2>
        <ul>
          <li>
            <strong>When you order:</strong> your name, email, phone number, shipping address and the items you bought.
            Payment details are collected and processed by Stripe; we never see your full card number.
          </li>
          <li>
            <strong>When you browse:</strong> anonymous, aggregated analytics (pages viewed, country, device type). We
            do not build advertising profiles.
          </li>
          <li>
            <strong>When you email us:</strong> whatever you choose to send.
          </li>
        </ul>

        <h2>How we use it</h2>
        <p>
          To fulfil and support your order, including sharing your shipping details with the distributor who ships it.
          To send you order and shipping confirmations. To understand which pages are useful and fix the ones that are
          not. We do not sell personal information.
        </p>

        <h2>Who we share it with</h2>
        <p>
          Stripe (payments), our fulfilment distributors (name and shipping address only), our email provider (order
          emails), and our hosting and database providers. Each is bound by its own privacy terms and processes data only
          to provide the service.
        </p>

        <h2>Your choices</h2>
        <p>
          You may ask us to show, correct or delete the personal information we hold about you by emailing{" "}
          <a href={`mailto:${STORE.supportEmail}`}>{STORE.supportEmail}</a>. We keep order records for as long as tax
          law requires, then delete them.
        </p>

        <h2>Cookies</h2>
        <p>
          Your cart is stored in your browser so it is still there when you come back. Analytics use anonymous
          identifiers that do not track you across other sites.
        </p>
      </article>
    </div>
  )
}
