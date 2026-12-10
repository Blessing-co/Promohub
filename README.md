# PromoFinder

PromoFinder discovers public promotions and reduced prices across Ghanaian marketplaces and retailers. It groups comparable offers, displays the source retailer, and links customers to the original seller. It does not sell products or process payments.

## Run it

    npm install
    npm run dev
    npm test
    npm run build

## Collection design

- `lib/collect.ts` and `lib/retailer-feeds.ts`: source-specific public catalogue adapters. Verified integrations use WooCommerce Store API or Shopify collection JSON feeds; unsupported stores are marked pending instead of being probed with guessed endpoints.
- `lib/parse.ts`: parses structured product data, prices, discount evidence, normal image URLs and common lazy-loaded image attributes.
- `lib/catalogue.ts`: groups likely identical products while retaining each merchant's offer.
- `app/api/offers/route.ts`: serves persistent Supabase snapshots immediately and starts a protected background refresh when a snapshot is missing or older than 15 minutes.
- `app/api/refresh/route.ts`: authenticated background refresh endpoint. Supabase Cron selects the stalest category and invokes it every five minutes.
- `supabase/migrations/20261210210000_pf_persistent_catalogue_rpc.sql`: read/claim/write RPCs; table access remains private and writes require a secret held in Supabase Vault and Vercel environment variables.
- `app/page.tsx`: remembers category results in the current browser session and refreshes them in the background.
- `app/ProductImage.tsx`: lazy image rendering with a visible fallback when a retailer image is missing or broken.

## Source coverage

Current configured Ghana sources include Jumia, Jiji, Franko Trading, CompuGhana, Telefonika, Tonaton, MyGhMarket, Melcom, Mehia, Baahe, Electromart, MaxMart, Palace Superstores, UNA Agencies, WiredWorld, Intact Ghana, Shopbeta, Shopwice, Mekades, Horseman Shoes, Shoprite Ghana, Eden Tree, Ghana Fruit Cart and FarmersHausGh.

A configured source is not a guarantee that its website exposes crawlable product data. The status panel reports whether a site was reached and whether matching promotions were found. Some sites block automated requests, require JavaScript, change their page structure, or do not publish comparable sale prices.

## Performance and safety

- Retailer requests have a 4-second timeout and response bodies are capped at 2 MB.
- Collection runs in small batches instead of launching every retailer request at once.
- Jumia campaign pages and Jiji category listings use limited pagination.
- Results are cached server-side for 15 minutes and revisited categories are shown from browser-session cache while the next request runs.
- No customer request waits for a six-hour scheduled scrape. A scheduled collector can refresh shared data separately once a persistent ingestion store and a permitted scheduler are configured.
- API keys for future external providers must be stored as server-side environment variables, never in client code or committed files.

## Important limitations

- The persistent snapshot layer and scheduled refresh are being wired to the existing dedicated PromoHub Supabase project. Until that deployment is complete, the current API cache remains the live serving path.
- Verified retailer coverage is currently Baahe, Electromart, CompuGhana, Telefonika and limited Shopbeta categories. Other configured stores remain marked as pending integrations; their presence in the list is not represented as working coverage.
- Jiji and Tonaton are classified marketplaces, not verified retail catalogues. Their listings should be treated as seller listings, not automatically as genuine store-wide promotions.
- A crossed-out price or seller-entered previous price is not independent proof of a genuine discount. Customers should confirm price, stock and promotion dates with the seller.
- Check each retailer's terms and access rules before collecting from it.
