import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Medical Disclaimer",
  description: "TopicalMD content is educational and is not a substitute for professional medical advice.",
}

export default function MedicalDisclaimerPage() {
  return (
    <div className="container mx-auto px-4 py-12">
      <article className="prose max-w-3xl mx-auto">
        <h1 className="text-4xl font-bold text-primary mb-6">Medical disclaimer</h1>
        <p>
          The information on TopicalMD is provided for general educational purposes only. It is not medical advice, and
          it is not a substitute for the advice of a physician, pharmacist or other qualified health professional who
          knows your history.
        </p>
        <p>
          Topical analgesics, including non-steroidal anti-inflammatory gels, counter-irritants such as menthol and
          camphor, capsaicin, lidocaine and natural health products, can cause side effects and can interact with other
          medications and conditions. Do not use a product on broken or irritated skin, do not combine topical products
          with heating pads or tight bandages unless the label says you may, and stop use and seek care if you develop a
          rash, burning that does not settle, or any other unexpected reaction.
        </p>
        <p>
          Always read and follow the product label. Dosing information in our articles summarises the label at the time
          of writing and may be out of date. If anything on this site conflicts with the label or with advice from your
          health professional, follow the label and your health professional.
        </p>
        <p>
          If you think you may have a medical emergency, call 911 or your local emergency number immediately.
        </p>
        <p>
          TopicalMD sells products through its own store. Product listings describe the item as supplied by the
          manufacturer and are not an endorsement that the product is suitable for you.
        </p>
      </article>
    </div>
  )
}
