import type { Metadata } from "next"
import { STORE, formatCad } from "@/lib/store-config"

export const metadata: Metadata = {
  title: "Shipping & Returns",
  description: "Shipping rates, delivery times and return policy for the TopicalMD store.",
}

export default function ShippingReturnsPage() {
  return (
    <div className="container mx-auto px-4 py-12">
      <article className="prose max-w-3xl mx-auto">
        <h1 className="text-4xl font-bold text-primary mb-6">Shipping &amp; returns</h1>

        <h2>Where we ship</h2>
        <p>We currently ship to addresses in {STORE.shipsToLabel} only. We are working on adding the United States.</p>

        <h2>Rates and timing</h2>
        <ul>
          <li>Flat rate {formatCad(STORE.flatShippingCad)} per order.</li>
          <li>Free shipping on orders over {formatCad(STORE.freeShippingThresholdCad)} before tax.</li>
          <li>Orders are processed and shipped within {STORE.handlingDays}.</li>
          <li>Delivery typically takes {STORE.deliveryEstimate}. Remote and northern addresses can take longer.</li>
        </ul>
        <p>You will receive a confirmation email when you order and a tracking number when your parcel ships.</p>

        <h2>Returns</h2>
        <p>
          Because these are health products applied to the skin, we can only accept returns of unopened items in their
          original sealed packaging, within 30 days of delivery. Email{" "}
          <a href={`mailto:${STORE.supportEmail}`}>{STORE.supportEmail}</a> with your order number to start a return.
          Refunds are issued to the original payment method once the item is received. Return shipping is at the
          customer&apos;s expense unless we sent the wrong item or it arrived damaged.
        </p>

        <h2>Damaged or wrong items</h2>
        <p>
          If something arrives damaged, leaking or not as ordered, email us within 7 days with a photo and your order
          number. We will replace it or refund you, whichever you prefer, at no cost to you.
        </p>

        <h2>Cancellations</h2>
        <p>
          Orders can be cancelled for a full refund until they have been shipped. After that, the return policy above
          applies.
        </p>
      </article>
    </div>
  )
}
