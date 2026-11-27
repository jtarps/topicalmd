import type React from "react"
import "./globals.css"
import { Inter } from "next/font/google"
import Header from "@/components/header"
import Footer from "@/components/footer"
import type { Metadata } from "next"
import Script from "next/script"
import { Analytics } from "@vercel/analytics/next"
import { CartProvider } from "@/components/store/cart-provider"
import { STORE } from "@/lib/store-config"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: {
    template: "%s | TopicalMD",
    default: "TopicalMD - Topical Pain Relief Guides & Canadian Store",
  },
  description:
    "Plain-language reviews, comparisons and guides for topical pain relief creams, gels and patches, plus a Canadian store for the products we cover.",
  metadataBase: new URL(STORE.siteUrl),
  openGraph: {
    type: "website",
    siteName: "TopicalMD",
    title: "TopicalMD - Topical Pain Relief Guides & Canadian Store",
    description: "Reviews, comparisons and guides for topical pain relief, and a Canadian store for the products we cover.",
  },
}

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "OnlineStore",
  name: "TopicalMD",
  url: STORE.siteUrl,
  description: "Guides to topical pain relief and an online store shipping across Canada.",
  areaServed: "CA",
  contactPoint: [{ "@type": "ContactPoint", contactType: "customer service", email: STORE.supportEmail }],
  sameAs: [],
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
        />
      </head>
      <body className={inter.className}>
        <CartProvider>
          <div className="flex flex-col min-h-screen">
            <Header />
            <main className="flex-grow">{children}</main>
            <Footer />
          </div>
        </CartProvider>
        <Analytics />
        {process.env.NEXT_PUBLIC_GA_ID && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${process.env.NEXT_PUBLIC_GA_ID}`}
              strategy="afterInteractive"
            />
            <Script id="google-analytics" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${process.env.NEXT_PUBLIC_GA_ID}');
              `}
            </Script>
          </>
        )}
      </body>
    </html>
  )
}
