import { CATEGORIES, matchesCategory } from "./categories";
import { brandFrom, clean, parsePage, safeUrl, uniqueByUrl, type Source } from "./parse";
import type { Offer, SourceResult } from "./types";

export const SOURCES: Source[] = [
  { name: "Jumia Ghana", url: "https://www.jumia.com.gh/", country: "Ghana" },
  { name: "Jiji Ghana", url: "https://jiji.com.gh/", country: "Ghana" },
  { name: "Melcom", url: "https://melcom.com/", country: "Ghana" },
  { name: "Mehia", url: "https://mehia.com.gh/", country: "Ghana" },
  { name: "Baahe", url: "https://baahe.org/", country: "Ghana" },
  { name: "Electromart", url: "https://www.electromart.com.gh/", country: "Ghana" },
  { name: "MaxMart", url: "https://maxmartonline.com/", country: "Ghana" },
  { name: "Palace Superstores", url: "https://palacesuperstores.com/", country: "Ghana" },
  { name: "UNA Agencies", url: "https://www.unaagencies.com/", country: "Ghana" },
  { name: "WiredWorld", url: "https://www.wiredworldgh.com/", country: "Ghana" },
  { name: "Intact Ghana", url: "https://www.intactghana.com/", country: "Ghana" },
  { name: "Shopbeta", url: "https://shopbeta.com.gh/", country: "Ghana" },
  { name: "Shopwice", url: "https://shopwice.com/", country: "Ghana" },
  { name: "Mekades", url: "https://mekadesgh.com/", country: "Ghana" }
];

const AGENT = "Mozilla/5.0 (compatible; PromoFinder/1.0)";

// Returns null when the store blocks us or does not answer. The reason is added to `why`,
// so that the status list can say what happened instead of just "unavailable".
async function get(url: string | URL, accept: string, kind: string, why: Set<string>): Promise<Response | null> {
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": AGENT, Accept: accept }, signal: AbortSignal.timeout(8000), cache: "no-store"
    });
    if (!response.ok) { why.add("HTTP " + response.status); return null; }
    if (!(response.headers.get("content-type") || "").includes(kind)) { why.add("not " + kind); return null; }
    return response;
  } catch (error) {
    why.add(error instanceof Error && error.name === "TimeoutError" ? "timed out" : "connection failed");
    return null;
  }
}

type WooProduct = {
  name?: string; permalink?: string; brands?: { name?: string }[]; images?: { src?: string }[];
  prices?: { price?: string; regular_price?: string; currency_code?: string; currency_minor_unit?: number };
};

async function fetchWooCommerce(source: Source, subcategory: string, checkedAt: string, why: Set<string>) {
  let reached = false;
  const lists = await Promise.all(CATEGORIES[subcategory].slice(0, 3).map(async keyword => {
    const api = new URL("/wp-json/wc/store/v1/products", source.url);
    api.search = new URLSearchParams({ search: keyword, on_sale: "true", per_page: "50" }).toString();
    const response = await get(api, "application/json", "json", why);
    if (!response) return [];
    reached = true;
    const rows = await response.json().catch(() => []) as WooProduct[];
    if (!Array.isArray(rows)) return [];
    return rows.flatMap((product): Offer[] => {
      const name = clean(product.name);
      const unit = Number(product.prices?.currency_minor_unit ?? 2);
      const divisor = 10 ** (Number.isInteger(unit) && unit >= 0 && unit <= 4 ? unit : 2);
      const now = Number(product.prices?.price) / divisor;
      const old = Number(product.prices?.regular_price) / divisor;
      const currency = clean(product.prices?.currency_code).toUpperCase();
      const url = safeUrl(product.permalink, source.url);
      if (!url || !matchesCategory(name, subcategory) || !(now > 0) || !(old > now) || !/^[A-Z]{3}$/.test(currency)) return [];
      return [{
        id: source.name + "|" + url, name, brand: clean(product.brands?.[0]?.name) || brandFrom(name),
        merchant: source.name, country: source.country, oldPrice: old, newPrice: now, currency,
        discount: Math.round((1 - now / old) * 100), image: safeUrl(product.images?.[0]?.src, source.url),
        url, checkedAt, sourceStatus: "Public WooCommerce Store API"
      }];
    });
  }));
  return { offers: lists.flat(), reached };
}

type ShopifyProduct = {
  title?: string; vendor?: string; handle?: string; images?: { src?: string }[];
  variants?: { price?: string; compare_at_price?: string | null }[];
};

// Shopify stores publish their products at /products.json (first 250) and their currency at /meta.json.
// Offers are only built when the store states its currency, because guessing it would show wrong prices.
async function fetchShopify(source: Source, subcategory: string, checkedAt: string, why: Set<string>) {
  const products = new URL("/products.json", source.url);
  products.search = new URLSearchParams({ limit: "250" }).toString();
  const [list, meta] = await Promise.all([
    get(products, "application/json", "json", why),
    get(new URL("/meta.json", source.url), "application/json", "json", why)
  ]);
  if (!list) return { offers: [] as Offer[], reached: false };
  const body = await list.json().catch(() => null) as { products?: ShopifyProduct[] } | null;
  const shop = meta ? await meta.json().catch(() => null) as { currency?: string } | null : null;
  const currency = clean(shop?.currency).toUpperCase();
  const rows = Array.isArray(body?.products) ? body.products : [];
  if (!/^[A-Z]{3}$/.test(currency)) return { offers: [] as Offer[], reached: rows.length > 0 };
  const offers = rows.flatMap((product): Offer[] => {
    const name = clean(product.title);
    const deal = (product.variants || [])
      .map(v => ({ now: Number(v.price), old: Number(v.compare_at_price) }))
      .filter(v => v.now > 0 && v.old > v.now)
      .sort((a, b) => a.now - b.now)[0];
    const url = product.handle ? safeUrl("/products/" + encodeURIComponent(product.handle), source.url) : "";
    if (!deal || !url || !matchesCategory(name, subcategory)) return [];
    return [{
      id: source.name + "|" + url, name, brand: clean(product.vendor) || brandFrom(name),
      merchant: source.name, country: source.country, oldPrice: deal.old, newPrice: deal.now, currency,
      discount: Math.round((1 - deal.now / deal.old) * 100), image: safeUrl(product.images?.[0]?.src, source.url),
      url, checkedAt, sourceStatus: "Public Shopify product list"
    }];
  });
  return { offers, reached: rows.length > 0 };
}

async function collectSource(source: Source, subcategory: string, checkedAt: string) {
  const why = new Set<string>();
  const pages = [new URL(source.url)];
  for (const keyword of CATEGORIES[subcategory].slice(0, 2)) {
    const paths: [string, Record<string, string>][] = [
      ["/", { s: keyword, post_type: "product" }],
      ["/search", { q: keyword, type: "product" }]
    ];
    if (source.name === "Jumia Ghana") paths.push(["/catalog/", { q: keyword }]);
    if (source.name === "Jiji Ghana") {
      const jijiPath = /fridge|freezer|cooker|kitchenware|microwave|blender|kettle/i.test(subcategory)
        ? "/kitchen-appliances"
        : /phone|smartphone|feature phone|phone accessories/i.test(subcategory) ? "/mobile-phones"
        : /tablet/i.test(subcategory) ? "/tablets"
        : /television|monitor|computer|laptop/i.test(subcategory) ? "/electronics"
        : "/home-garden";
      paths.push([jijiPath, { query: keyword }]);
    }
    for (const [path, params] of paths) {
      const url = new URL(path, source.url);
      url.search = new URLSearchParams(params).toString();
      pages.push(url);
    }
  }
  if (source.name === "Jumia Ghana") {
    pages.push(new URL("/flash-sales/", source.url), new URL("/mlp-mega-discount-deals/", source.url));
    if (/fridge|freezer|cooker|kitchenware|microwave|blender|kettle|washing|air conditioner/i.test(subcategory)) {
      pages.push(new URL("/mlp-home-appliances/", source.url), new URL("/mlp-official-stores-h-home-appliances-deals/", source.url));
    }
  }
  let reached = false;
  const [woo, shopify, ...results] = await Promise.all([
    fetchWooCommerce(source, subcategory, checkedAt, why),
    fetchShopify(source, subcategory, checkedAt, why),
    ...pages.map(async url => {
      const response = await get(url, "text/html,application/xhtml+xml", "html", why);
      if (!response) return [];
      reached = true;
      const html = await response.text().catch(() => "");
      return parsePage(html.slice(0, 2_000_000), source, subcategory, checkedAt);
    })
  ]);
  const offers = uniqueByUrl([...woo.offers, ...shopify.offers, ...results.flat()]);
  const anyReached = reached || woo.reached || shopify.reached;
  const status: SourceResult["status"] = offers.length ? "collected"
    : anyReached ? "no_matching_public_promotions" : "blocked_or_unavailable";
  // Only explain failures: a store that answered is not "blocked", even if some of its URLs returned 404.
  const note = status === "blocked_or_unavailable" ? [...why].sort().slice(0, 3).join(", ") : "";
  return { source: source.name, status, count: offers.length, offers, note };
}

export async function collectCategory(subcategory: string, country: string) {
  const checkedAt = new Date().toISOString();
  const results = await Promise.all(SOURCES.filter(s => s.country === country)
    .map(source => collectSource(source, subcategory, checkedAt).catch(() =>
      ({ source: source.name, status: "blocked_or_unavailable" as const, count: 0, offers: [] as Offer[], note: "unexpected error" }))));
  return {
    category: subcategory, country, checkedAt, offers: results.flatMap(r => r.offers),
    sources: results.map(({ source, status, count, note }): SourceResult => ({ source, status, count, ...(note ? { note } : {}) }))
  };
}
