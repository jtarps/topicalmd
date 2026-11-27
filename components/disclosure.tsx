import Link from "next/link"
import { Info } from "lucide-react"

/**
 * Commercial-relationship disclosure shown on every page that recommends or sells products.
 * We sell the products we write about, so readers must be told that up front.
 */
export default function Disclosure({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <p className="text-xs text-gray-500">
        TopicalMD sells the products featured on this site. Our content is produced with AI assistance and
        is not medical advice. <Link href="/editorial-policy" className="underline">How we work</Link>.
      </p>
    )
  }
  return (
    <div className="medical-info mb-6 flex items-start gap-2 text-sm">
      <Info className="mt-0.5 h-4 w-4 flex-shrink-0" />
      <p>
        <strong>Disclosure:</strong> TopicalMD sells many of the products discussed on this site through our own
        store, so we earn money when you buy from us. Articles are drafted with AI assistance and checked against
        manufacturer labels and published research. Nothing here is a substitute for advice from your pharmacist
        or doctor. Read our <Link href="/editorial-policy" className="underline">editorial policy</Link>.
      </p>
    </div>
  )
}
