# TopicalMD — Operations Guide

How the business runs, what is automated, and the handful of things only you can do.

## The model in one paragraph

Content brings visitors; the store converts them. Articles are generated twice a week from a
keyword backlog and published to Sanity. Products are pulled daily from clinic-supply
distributors (Vitality Depot, OrthoCanada, more to come), priced by rule, and listed in our own
store. Customers pay us through Stripe; we place the order with the distributor using the
provider account and have it shipped directly to the customer. The difference between our
price and the provider price is the margin. No affiliate links, no ads.

## Go-live checklist (one-time, ~2 hours)

Everything below is a key or an account. Put the values in Vercel → Project → Settings →
Environment Variables (see `.env.example` for the full list).

1. **Stripe** — create account (CAD). Copy `STRIPE_SECRET_KEY`. Add a webhook endpoint for
   `https://<your-domain>/api/webhooks/stripe` listening to `checkout.session.completed` and
   `checkout.session.async_payment_succeeded`; copy its signing secret to
   `STRIPE_WEBHOOK_SECRET`. If/when you register for GST/HST, enable Stripe Tax and set
   `STRIPE_AUTOMATIC_TAX=true`; below the $30k small-supplier threshold you can leave it off.
2. **Supabase** — create a project, open the SQL editor, run
   `supabase/migrations/0001_orders.sql`. Copy `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
3. **Resend** — verify your sending domain, create an API key → `RESEND_API_KEY`. Set
   `ORDER_FROM_EMAIL` and `FULFILLMENT_EMAIL` (where new-order alerts land).
4. **Admin** — set `ADMIN_USER` / `ADMIN_PASSWORD`. The order queue lives at `/admin/orders`.
5. **Supplier discount** — in `data/suppliers/pricing_rules.json` set `provider_discount_pct`
   for each supplier to the discount your account actually gets (e.g. `0.30`). Until you do,
   nothing is enabled for sale. Preview margins first:
   ```bash
   python -m scripts.suppliers.sync_catalog --assume-discount 0.30
   ```
6. **GitHub Actions secrets** — `SANITY_PROJECT_ID`, `SANITY_DATASET`, `SANITY_API_TOKEN`,
   plus `ANTHROPIC_API_KEY`, `GOOGLE_API_KEY`, `OPENAI_API_KEY` for the content pipeline.
   Add repository variable `NEXT_PUBLIC_SITE_URL`.
7. **Run the first sync** — Actions → Supplier Catalog Sync → Run workflow. Check `/shop`.
8. **Search Console + Bing Webmaster** — verify the domain, submit `/sitemap.xml`.

## What runs on its own

| Job | Schedule | What it does |
| --- | --- | --- |
| Supplier Catalog Sync | daily 06:00 UTC | Pulls listings, prices, stock and images from every supplier; applies pricing rules; upserts products into Sanity; commits refreshed `data/` to the repo. |
| Content Pipeline | Tue + Fri 10:00 UTC | Takes the next 3 uncovered keywords from `data/keywords.json`, researches, outlines, writes, edits/scores, publishes to Sanity (drafts if score < 80). |
| Stripe webhook | on each sale | Records the order and items in Supabase, emails the customer a confirmation, emails you a fulfilment alert with supplier links and estimated margin. |
| Vercel | on each push | Rebuilds the site. Shop and homepage revalidate every 10 minutes. |

## What you do (≈ 3 minutes per order, 30 minutes per week)

**Per order.** This mirrors how you ordered from Dylon at Vitality Depot by hand:
customer shipping block, item list with links, "bill the card on file, ship blind, reply with
the order number". Now it is automatic.

1. The moment an order is paid, a purchase-order email goes from `ORDER_FROM_EMAIL` to the
   supplier contact in `data/suppliers/contacts.json` (Dylon for Vitality Depot), CC'd to you,
   with Reply-To set to your inbox. You also get the "[Fulfil] Order #123" alert confirming it
   was sent. (Set `SUPPLIER_PO_AUTOSEND=false` if you would rather click **Email PO** in
   `/admin/orders` for each order.)
2. Dylon replies with the order number, or with a backorder question. Paste the number into
   **Mark ordered** in `/admin/orders`. If something is backordered, reply to him as before;
   the admin notes field is there for that.
3. When tracking arrives, click **Mark shipped** with carrier + tracking. The customer gets
   a shipping email automatically.

Suppliers without an email contact (OrthoCanada today) still show their product link in the
alert so you can order on their site; add a `contacts.json` entry the day they give you a rep.

**Weekly**
- Skim new articles in Sanity Studio (`/studio`) → fix anything wrong, publish held drafts.
- Glance at the catalog-sync log in Actions for products that dropped out of stock.
- Search Console: are impressions trending up? (The kill test below.)

## Pricing rules (`data/suppliers/pricing_rules.json`)

- `provider_discount_pct` — per supplier; your cost = public price × (1 − discount), unless you
  type a real `manual_cost_cad` on the product's `supplier_offers` entry.
- `undercut_pct` — our price = supplier public price × (1 − undercut), rounded to .99.
- `min_margin_pct` / `min_margin_cad` — both must be met or the product stays off.
- `min_price_cad` / `max_price_cad` — ignore samples and clinic-sized jugs.
- When several suppliers carry the same product the cheapest in-stock source wins.

## Adding a supplier

1. Check its platform (`curl -s https://supplier.example | grep -io 'shopify\|bigcommerce\|magento'`).
2. Subclass `BigCommerceSupplier` or `MagentoSupplier` in `scripts/suppliers/`, set
   `base_url`, URL/category filters and name exclusions (see `vitality_depot.py`,
   `orthocanada.py`). For Shopify stores, `/products.json` is public; a `ShopifySupplier`
   adapter is a 40-line addition.
3. Register it in `scripts/suppliers/__init__.py`, add a `provider_discount_pct` entry, run
   `python -m scripts.suppliers.pull <key> --limit 5 -v` to check parsing.

### Candidate suppliers with practitioner pricing (Canada)

| Supplier | Platform | Topicals carried | Notes |
| --- | --- | --- | --- |
| Vitality Depot | BigCommerce | Biofreeze Pro, Cryoderm, Medistik, Motion Medicine, Fisiocrem, Zax's | Built. Free shipping over $99. |
| OrthoCanada | Magento | Biofreeze Pro, Cryoderm, Motion Medicine, Fisiocrem, Epsomgel, MuscleCare, Vitarub | Built. Product pages are configurable (sizes); variant pricing to add. |
| Performance Health Canada (Patterson) | custom | Biofreeze (they own the brand), TheraBand | Apply for a clinic account; usually best Biofreeze cost. |
| Lierre.ca (Montreal) | Shopify | Biofreeze, Tiger Balm, massage topicals | `/products.json` works; practitioner pricing on request. |
| Massage Therapy Supply Outlet (mtso.ca) | Shopify | Biofreeze, Cryoderm, Sombra, Prossage | RMT pricing. |
| Clinic Supplies Canada (Vancouver) | Shopify | Biofreeze, Cryoderm, Medistik | West-coast shipping advantage. |
| Medical Mart | custom | Voltaren, Rub A535, Antiphlogistine, Myoflex | Pharmacy-type OTC brands the clinic distributors do not carry. |
| Brands direct: Medistik, Motion Medicine, Lakota, Cryoderm | varies | Their own lines | Wholesale accounts often beat distributor pricing on volume. |

Pharmacy wholesalers (McKesson Canada, Kohl & Frisch) require a pharmacy licence and are not
realistic. Well.ca and Amazon.ca are price benchmarks, not suppliers.

## Content backlog (never runs dry)

`data/keywords.json` starts with ~200 commercial long-tail queries (comparisons, "best for",
"can I use X with Y", single-product reviews, plus a low-priority set for skin/ointment
topicals). Coverage is tracked by the `targetKeyword` field in Sanity, so nothing is written
twice. Three safeguards keep the pipeline busy indefinitely:

1. **Replenishment.** Whenever fewer than 30 uncovered keywords remain, the keyword agent
   generates 40 new ones from the live catalog (so newly imported store products get
   reviews and comparisons automatically), de-duplicated against everything written so far,
   and the workflow commits the updated backlog back to the repo.
2. **Gap fallback.** If the backlog is somehow empty, the research agent reviews store
   products that have no review yet.
3. **Refresh fallback.** If there are no gaps either, it regenerates the oldest articles
   (older than 180 days) in place under the same URL, so content stays current and
   "last updated" dates keep moving.

To steer it, edit the lists in `scripts/build_keywords.py` and re-run it, or add rows to the
JSON directly.

## Expanding beyond physio topicals: where the margin is

The niche is "topicals and ointments", not just physio. The catch is that pharmacy brands
(Voltaren, Polysporin, hydrocortisone, antifungals) reach retailers through pharmacy
wholesalers (McKesson Canada, Kohl & Frisch) that require a pharmacy licence, and their
shelf prices at Shoppers, Walmart and Amazon.ca leave almost no room. Four routes work,
roughly in order of effort:

1. **Clinic/professional lines (built).** Biofreeze Professional, Cryoderm, Medistik,
   Motion Medicine, Fisiocrem, Zax's. Not sold in pharmacies, 25–40% provider discount,
   little online price competition. This is the core.
2. **Brand-direct wholesale.** Canadian and indie brands sell direct to retailers at
   roughly 50% of MSRP with low minimums (often $150–300 opening orders): Lakota, Zax's,
   Fisiocrem, Motion Medicine, Medistik, Arnicare (Boiron Canada), Tiger Balm (via its
   Canadian distributor), plus skin-side brands such as Dermatologist-grade eczema balms,
   natural antifungal and wound-care lines. Email the brand's "wholesale" or "become a
   retailer" address, mention the site and the clinic supply history, ask for the price
   list and MOQ. Import the sheet with `scripts/suppliers/import_wholesale.py`.
3. **Faire (faire.com) and similar wholesale marketplaces.** Thousands of indie body-care
   and natural topical brands at ~50% margin, net-60 terms, free returns on first orders,
   Canadian brands available. Good for arnica, magnesium, CBD-free herbal balms, lip and
   skin repair. Register as a retailer with the site; export orders to the CSV importer.
4. **Private label (later, once a product line proves itself).** Canadian contract
   manufacturers will put a TopicalMD label on a menthol/camphor gel or arnica cream for
   roughly 60–70% gross margin at 500–1,000 unit minimums. The manufacturer holds the NPN
   or DIN; you need a product licence holder arrangement. Only worth it once a comparable
   branded product is selling steadily.

Two regulatory points before adding pharmacy-type products. First, check the NAPRA
schedule for each product: Schedule II and III items may only be sold by pharmacies, while
unscheduled OTC products (most menthol rubs, Voltaren Emulgel 1.16%, Polysporin) can be
sold by any retailer. Second, natural health products carry an NPN and drugs a DIN; both
can be retailed, but claims on our pages must match the licensed label. The editorial
pipeline already enforces that.

## Trust and compliance decisions already made

- No invented doctors, advisory boards or bylines. Articles are credited to the editorial team
  and show a named reviewer only when a credentialed human has checked them
  (`reviewedBy` field on each document). Hiring a pharmacist/physio to review a few articles a
  month is the single biggest ranking lever left; budget $300–600/month.
- Every page that sells or recommends a product carries the disclosure component.
- No self-authored star-rating schema. Product pages use Product/Offer schema (legitimate,
  since we sell them); articles use Article schema.
- Shipping is Canada-only until a US supplier is set up. Stripe enforces the country list.

## The kill test

Ship 150 keyword-targeted articles over 90 days (the pipeline does ~26/month at the default
cadence; raise `max_articles` to hit it). If Search Console impressions are not climbing by
month four, stop spending time on it. Monthly running cost is under CAD 80 (Vercel/Sanity/
Supabase free tiers + LLM usage), so patience is cheap, but it should not be unlimited.

## Local development

```bash
cp .env.example .env.local   # fill in Sanity at minimum
npm install && npm run dev   # site on http://localhost:3000
pip install -r requirements.txt
python -m scripts.suppliers.pull --limit 5 -v
python -m scripts.suppliers.sync_catalog --report
python -m scripts.pipeline.runner --max-articles=1 --dry-run --verbose
```

Stripe locally: `stripe listen --forward-to localhost:3000/api/webhooks/stripe` and use the
printed `whsec_` as `STRIPE_WEBHOOK_SECRET`.
