import type { Metadata } from "next"
import Link from "next/link"
import { Bot, FlaskConical, ShieldCheck, Store, Search } from "lucide-react"
import { STORE } from "@/lib/store-config"

export const metadata: Metadata = {
  title: "About TopicalMD",
  description:
    "TopicalMD is a small Canadian company that publishes plain-language guides to topical pain relief and sells the products it covers.",
}

const pipelineSteps = [
  {
    step: "1",
    title: "Pick a real question",
    description:
      "We start from questions people actually search for, like \"Voltaren vs Biofreeze for knee pain\" or \"can you use a heating pad with Biofreeze\", not from what we feel like writing.",
  },
  {
    step: "2",
    title: "Gather the facts",
    description:
      "Product labels, Health Canada and FDA monographs, manufacturer specifications and published research are pulled together into a brief. Prices and sizes come from our own catalogue.",
  },
  {
    step: "3",
    title: "Draft with AI",
    description:
      "An AI writing system drafts the article from that brief. It is instructed never to invent studies, statistics or ratings, and to say plainly when evidence is thin.",
  },
  {
    step: "4",
    title: "Check and score",
    description:
      "A second AI pass checks the draft for medical accuracy, missing sections and unsupported claims, and scores it. Anything below our threshold is held back for a human to look at.",
  },
  {
    step: "5",
    title: "Publish and keep fixing",
    description:
      "Published articles show when they were last updated and whether a credentialed reviewer has checked them. Readers can flag errors on every page, and we correct them.",
  },
]

export default function AboutPage() {
  return (
    <div className="container mx-auto px-4 py-12">
      <div className="max-w-3xl mx-auto text-center mb-14">
        <h1 className="text-4xl md:text-5xl font-bold text-primary mb-5">About TopicalMD</h1>
        <p className="text-xl text-gray-600">
          A small Canadian company with one job: help you pick the right topical pain reliever, then get it to your door.
        </p>
      </div>

      <div className="max-w-3xl mx-auto space-y-6 text-gray-700 mb-16">
        <p>
          TopicalMD grew out of an earlier online store for therapy supplies. The orders that kept coming back were for one
          thing: topical pain relief. Biofreeze for sore shoulders, diclofenac gels for arthritic knees, lidocaine patches
          for nerve pain. People were buying, but they were also guessing, because the honest information was scattered
          across labels, forums and ads.
        </p>
        <p>
          So we built a site that does both. The guides explain, in plain language, what each ingredient does, who it is
          for, and how the main brands compare. The store sells those same products, sourced from licensed Canadian
          distributors and shipped across {STORE.shipsToLabel}.
        </p>
      </div>

      <div className="max-w-4xl mx-auto mb-16">
        <h2 className="text-3xl font-bold text-center mb-8">Three things you should know</h2>
        <div className="grid md:grid-cols-3 gap-6">
          <div className="medical-card p-6">
            <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center mb-4">
              <Bot className="h-6 w-6 text-blue-700" />
            </div>
            <h3 className="font-bold mb-2">Our articles are drafted with AI</h3>
            <p className="text-gray-600 text-sm">
              We use AI writing tools to draft and check content. We do not use invented doctor names or fake bylines.
              Articles are credited to the TopicalMD editorial team, and show a named reviewer only when a real,
              credentialed person has checked them.
            </p>
          </div>
          <div className="medical-card p-6">
            <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center mb-4">
              <Store className="h-6 w-6 text-green-700" />
            </div>
            <h3 className="font-bold mb-2">We sell what we write about</h3>
            <p className="text-gray-600 text-sm">
              When you buy from our store we make money. That is how the site is funded, instead of ads or affiliate
              commissions. We still tell you when a cheaper or better-suited option exists, including ones we do not sell.
            </p>
          </div>
          <div className="medical-card p-6">
            <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center mb-4">
              <ShieldCheck className="h-6 w-6 text-amber-700" />
            </div>
            <h3 className="font-bold mb-2">This is not medical advice</h3>
            <p className="text-gray-600 text-sm">
              Topical products can interact with medications and conditions. Our content helps you ask better questions;
              your pharmacist or doctor gives the answers that apply to you.
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto mb-16">
        <h2 className="text-3xl font-bold text-center mb-2">How every article is made</h2>
        <p className="text-gray-500 text-center mb-10">The same five steps, every time.</p>
        <div className="space-y-4">
          {pipelineSteps.map((step) => (
            <div key={step.step} className="flex gap-4 items-start">
              <div className="w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center font-bold flex-shrink-0">
                {step.step}
              </div>
              <div className="flex-grow medical-card p-4">
                <h3 className="font-bold text-lg">{step.title}</h3>
                <p className="text-gray-600 text-sm">{step.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="max-w-3xl mx-auto">
        <div className="medical-card p-6 flex gap-4 items-start">
          <FlaskConical className="h-8 w-8 text-primary flex-shrink-0" />
          <div>
            <h3 className="font-bold text-lg mb-1">Spotted an error?</h3>
            <p className="text-gray-600 text-sm">
              Email <a href={`mailto:${STORE.supportEmail}`} className="text-primary underline">{STORE.supportEmail}</a>{" "}
              with the page link and what is wrong. Corrections are made within a few days and noted on the page.
            </p>
          </div>
        </div>
        <div className="text-center mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/editorial-policy" className="inline-flex items-center gap-2 border px-6 py-3 rounded-lg font-medium hover:bg-gray-50">
            <Search className="h-4 w-4" /> Read the editorial policy
          </Link>
          <Link href="/shop" className="inline-block bg-primary text-white px-6 py-3 rounded-lg font-medium hover:opacity-90 transition-opacity">
            Visit the store
          </Link>
        </div>
      </div>
    </div>
  )
}
