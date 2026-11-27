import type { Metadata } from "next"
import { Mail } from "lucide-react"
import { STORE } from "@/lib/store-config"

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with TopicalMD about an order, a correction or anything else.",
}

export default function ContactPage() {
  return (
    <div className="container mx-auto px-4 py-12">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-4xl font-bold text-primary mb-6">Contact us</h1>
        <p className="text-gray-700 mb-8">
          We are a small team and we answer every email, usually within one business day.
        </p>
        <div className="medical-card p-6 flex items-start gap-4">
          <Mail className="h-6 w-6 text-primary flex-shrink-0 mt-1" />
          <div>
            <h2 className="font-bold text-lg">Email</h2>
            <a href={`mailto:${STORE.supportEmail}`} className="text-primary underline">
              {STORE.supportEmail}
            </a>
            <ul className="mt-4 text-sm text-gray-600 space-y-1">
              <li>Order questions: include your order number.</li>
              <li>Corrections: include the page link and what is wrong.</li>
              <li>Wholesale or clinic pricing: tell us roughly what you need and how often.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
