import { CATEGORIES } from "./categories";
import { brandFrom, clean, uniqueByUrl, type Source } from "./parse";
import { matchesCategory } from "./categories";
import type { Offer } from "./types";

type FeedSource = Source & {
  adapter?: "woocommerce" | "shopify";
  enabled?: boolean;
  currency?: string;
  collections?: Record<string, string[]>;
  defaultCollections?: string[];
  maxPages?: number;
};

const MAX_BYTES = 2_000_000;
const TIMEOUT_MS = 5_000;

async function boundedJson(url: URL): Promise<unknown> {
  const response = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; PromoFinder/3.0; +https://promofinder-cronosempire.vercel.app)",
      Accept: "application/json"
    },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store"
  });
  if (!response.ok) throw new Error("HTTP " + response.status);
  if (!(response.headers.get("content-type") || "").toLowerCase().includes("json")) {
    throw new Error("Retailer did not return JSON");
  }
  const declared = Number(response.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > MAX_BYTES) {
    await response.body?.cancel().catch(() => {});
    throw new Error("Retailer response exceeds size limit");
  }
  if (!response.body) return null;
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BYTES) {
        await reader.cancel().catch(() => {});
        throw new Error("Retailer response exceeds size limit");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return JSON.parse(new TextDecoder().decode(bytes));
}

function positiveNumber(value: unknown): number | null {
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) && number > 0 ? number : null;
}

function discount(oldPrice: number, newPrice: number): number {
  return Math.round((1 - newPrice / oldPrice) * 100);
}

export function parseWooCommerceProducts(
  payload: unknown,
  source: FeedSource,
  subcategory: string,
  checkedAt: string
): Offer[] {
  if (!Array.isArray(payload)) return [];
  const offers: Offer[] = [];
  for (const item of payload as Record<string, any>[]) {
    const name = clean(item?.name);
    const categories = Array.isArray(item?.categories)
      ? item.categories.map((category: any) => clean(category?.name)).join(" ")
      : "";
    if (!name || !matchesCategory(name + " " + categories, subcategory)) continue;
    if (item?.on_sale !== true) continue;

    const prices = item?.prices || {};
    const minorUnit = Number.isInteger(Number(prices.currency_minor_unit))
      ? Math.min(4, Math.max(0, Number(prices.currency_minor_unit)))
      : 2;
    const divisor = 10 ** minorUnit;
    const newPriceRaw = positiveNumber(prices.price);
    const oldPriceRaw = positiveNumber(prices.regular_price);
    if (newPriceRaw === null || oldPriceRaw === null) continue;
    const newPrice = newPriceRaw / divisor;
    const oldPrice = oldPriceRaw / divisor;
    if (!(oldPrice > newPrice && newPrice > 0)) continue;

    const image = Array.isArray(item?.images) ? item.images[0] : null;
    const imageUrl = typeof image?.src === "string" ? image.src
      : typeof image?.thumbnail === "string" ? image.thumbnail : "";
    const url = typeof item?.permalink === "string" ? item.permalink : "";
    if (!url.startsWith("https://")) continue;

    offers.push({
      id: source.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + ":" + String(item.id),
      name,
      brand: brandFrom(name),
      merchant: source.name,
      country: source.country,
      oldPrice,
      newPrice,
      currency: clean(prices.currency_code) || "GHS",
      discount: discount(oldPrice, newPrice),
      image: imageUrl.startsWith("https://") ? imageUrl : "",
      url,
      checkedAt,
      sourceStatus: "collected"
    });
  }
  return uniqueByUrl(offers);
}

export function parseShopifyProducts(
  payload: unknown,
  source: FeedSource,
  subcategory: string,
  checkedAt: string
): Offer[] {
  const products = (payload as { products?: unknown })?.products;
  if (!Array.isArray(products)) return [];
  const offers: Offer[] = [];

  for (const product of products as Record<string, any>[]) {
    const name = clean(product?.title);
    const tags = Array.isArray(product?.tags)
      ? product.tags.join(" ")
      : clean(product?.tags);
    const categoryEvidence = [name, clean(product?.product_type), tags].join(" ");
    if (!name || !matchesCategory(categoryEvidence, subcategory)) continue;

    const variants = Array.isArray(product?.variants) ? product.variants : [];
    const saleVariants = variants.map((variant: any) => ({
      variant,
      price: positiveNumber(variant?.price),
      oldPrice: positiveNumber(variant?.compare_at_price)
    })).filter((entry: any) =>
      entry.price !== null && entry.oldPrice !== null && entry.oldPrice > entry.price
    ).sort((a: any, b: any) => a.price - b.price);

    const selected = saleVariants[0];
    if (!selected) continue;

    const images = Array.isArray(product?.images) ? product.images : [];
    const image = typeof images[0]?.src === "string" ? images[0].src
      : typeof product?.image?.src === "string" ? product.image.src : "";
    const handle = clean(product?.handle);
    if (!handle) continue;
    const url = new URL("/products/" + encodeURIComponent(handle), source.url).toString();
    const newPrice = selected.price as number;
    const oldPrice = selected.oldPrice as number;

    offers.push({
      id: source.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + ":" + String(product.id) + ":" + String(selected.variant.id || "sale"),
      name,
      brand: clean(product?.vendor) || brandFrom(name),
      merchant: source.name,
      country: source.country,
      oldPrice,
      newPrice,
      currency: source.currency || "GHS",
      discount: discount(oldPrice, newPrice),
      image: image.startsWith("https://") ? image : "",
      url,
      checkedAt,
      sourceStatus: "collected"
    });
  }
  return uniqueByUrl(offers);
}

async function collectWooCommerce(
  source: FeedSource,
  subcategory: string,
  checkedAt: string
): Promise<{ offers: Offer[]; status: "collected" | "no_matching_public_promotions" | "blocked_or_unavailable"; note?: string }> {
  const terms = [...new Set((CATEGORIES[subcategory] || [subcategory]).slice(0, 3))];
  const outcomes = await Promise.allSettled(terms.map(async term => {
    const url = new URL("/wp-json/wc/store/v1/products", source.url);
    url.search = new URLSearchParams({
      search: term,
      on_sale: "true",
      per_page: "50",
      page: "1"
    }).toString();
    return parseWooCommerceProducts(await boundedJson(url), source, subcategory, checkedAt);
  }));
  const fulfilled = outcomes.filter((outcome): outcome is PromiseFulfilledResult<Offer[]> => outcome.status === "fulfilled");
  const offers = uniqueByUrl(fulfilled.flatMap(outcome => outcome.value));
  if (offers.length) return { offers, status: "collected" };
  if (fulfilled.length) return { offers, status: "no_matching_public_promotions" };
  const errors = outcomes.filter((outcome): outcome is PromiseRejectedResult => outcome.status === "rejected")
    .map(outcome => outcome.reason instanceof Error ? outcome.reason.message : "request failed");
  return { offers, status: "blocked_or_unavailable", note: [...new Set(errors)].slice(0, 2).join(", ") };
}

async function collectShopify(
  source: FeedSource,
  subcategory: string,
  checkedAt: string
): Promise<{ offers: Offer[]; status: "collected" | "no_matching_public_promotions" | "blocked_or_unavailable" | "not_configured_for_category"; note?: string }> {
  const handles = source.collections?.[subcategory] || source.defaultCollections || [];
  if (!handles.length) {
    return { offers: [], status: "not_configured_for_category" };
  }

  const pages = source.maxPages || 1;
  const requests: Promise<Offer[]>[] = [];
  for (const handle of handles) {
    for (let page = 1; page <= pages; page++) {
      const url = new URL("/collections/" + encodeURIComponent(handle) + "/products.json", source.url);
      url.search = new URLSearchParams({
        limit: "250",
        page: String(page),
        fields: "id,title,handle,vendor,tags,product_type,variants,images,published_at"
      }).toString();
      requests.push(boundedJson(url).then(payload =>
        parseShopifyProducts(payload, source, subcategory, checkedAt)
      ));
    }
  }

  const outcomes = await Promise.allSettled(requests);
  const fulfilled = outcomes.filter((outcome): outcome is PromiseFulfilledResult<Offer[]> => outcome.status === "fulfilled");
  const offers = uniqueByUrl(fulfilled.flatMap(outcome => outcome.value));
  if (offers.length) return { offers, status: "collected" };
  if (fulfilled.length) return { offers, status: "no_matching_public_promotions" };
  const errors = outcomes.filter((outcome): outcome is PromiseRejectedResult => outcome.status === "rejected")
    .map(outcome => outcome.reason instanceof Error ? outcome.reason.message : "request failed");
  return { offers, status: "blocked_or_unavailable", note: [...new Set(errors)].slice(0, 2).join(", ") };
}

export async function collectRetailerFeed(
  source: FeedSource,
  subcategory: string,
  checkedAt: string
) {
  if (!source.enabled || !source.adapter) {
    return { offers: [] as Offer[], status: "not_integrated" as const };
  }
  if (source.adapter === "woocommerce") {
    return collectWooCommerce(source, subcategory, checkedAt);
  }
  return collectShopify(source, subcategory, checkedAt);
}
