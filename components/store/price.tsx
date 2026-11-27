import { formatCad } from "@/lib/store-config"

type Props = {
  priceCad?: number | null
  compareAtPriceCad?: number | null
  size?: "sm" | "md" | "lg"
}

export default function Price({ priceCad, compareAtPriceCad, size = "md" }: Props) {
  if (priceCad === undefined || priceCad === null) return null
  const sizeClass = size === "lg" ? "text-2xl" : size === "sm" ? "text-sm" : "text-lg"
  const showCompare = compareAtPriceCad && compareAtPriceCad > priceCad
  return (
    <span className="inline-flex items-baseline gap-2">
      <span className={`font-semibold ${sizeClass}`}>{formatCad(priceCad)}</span>
      {showCompare && <span className="text-sm text-gray-500 line-through">{formatCad(compareAtPriceCad)}</span>}
      <span className="text-xs text-gray-500">CAD</span>
    </span>
  )
}
