import type { Metadata } from "next"
import Link from "next/link"
import { STORE } from "@/lib/store-config"

export const metadata: Metadata = {
  title: "Editorial Policy",
  description: "How TopicalMD researches, writes, checks and corrects its content, and how the store funds the site.",
}

export default function EditorialPolicyPage() {
  return (
    <div className="container mx-auto px-4 py-12">
      <article className="prose max-w-3xl mx-auto">
        <h1 className="text-4xl font-bold text-primary mb-6">Editorial policy</h1>
        <p className="text-lg text-gray-600">
          This page explains how our content is produced, who is behind it, and how we make money. We keep it short so
          you will actually read it.
        </p>

        <h2>Who writes TopicalMD</h2>
        <p>
          TopicalMD is owned and operated by a small Canadian company. Articles are drafted by an AI writing system that
          we configure and run, working from a research brief built from product labels, Health Canada and U.S. FDA
          monographs, manufacturer specifications and peer-reviewed research. A second automated pass checks each draft
          for unsupported claims, missing sections and readability, and scores it. Drafts that fall below our threshold
          are not published automatically.
        </p>
        <p>
          We do not attach invented names, credentials or photographs to our content. Articles are credited to the
          TopicalMD editorial team. When an article has been checked by a real, credentialed reviewer (for example a
          pharmacist, physiotherapist or registered massage therapist), their name, credentials and review date appear
          on the page. If you do not see a reviewer named, the article has not had that human review yet.
        </p>

        <h2>What we will not do</h2>
        <ul>
          <li>Invent clinical trials, statistics, quotes or testimonials.</li>
          <li>Present marketing claims as if they were clinical findings.</li>
          <li>Give a product a better write-up because we sell it or earn more on it.</li>
          <li>Publish dosing or safety information that contradicts the product label.</li>
        </ul>

        <h2>How we make money</h2>
        <p>
          We sell many of the products we write about through our own store, sourced from licensed Canadian
          distributors. When you buy from us, we earn the difference between our cost and the price you pay. We do not
          run display ads and we do not earn affiliate commissions from other retailers. Every page that recommends or
          sells a product carries a disclosure saying so.
        </p>
        <p>
          Recommendations are made on ingredient, evidence and value. Where a product we do not sell is the better fit,
          we say so.
        </p>

        <h2>Sources we rely on</h2>
        <ul>
          <li>Product labels and Drug Facts panels as sold in Canada and the United States.</li>
          <li>Health Canada Drug Product Database and Licensed Natural Health Products Database.</li>
          <li>U.S. FDA OTC monographs and approved labeling.</li>
          <li>Peer-reviewed studies and systematic reviews indexed in PubMed and the Cochrane Library.</li>
          <li>Clinical practice guidelines from bodies such as the American College of Rheumatology and OARSI.</li>
        </ul>

        <h2>Corrections</h2>
        <p>
          If you find an error, email <a href={`mailto:${STORE.supportEmail}`}>{STORE.supportEmail}</a> with the page
          link. We review every report, fix confirmed errors within a few business days, and update the page&apos;s
          last-updated date.
        </p>

        <h2>Medical disclaimer</h2>
        <p>
          Nothing on TopicalMD is medical advice. Topical medications can interact with other drugs and conditions.
          Read the label, and talk to a pharmacist or doctor about what is right for you. See our full{" "}
          <Link href="/medical-disclaimer">medical disclaimer</Link>.
        </p>
      </article>
    </div>
  )
}
