import { CATEGORIES, matchesCategory } from "./categories";
import { brandFrom, clean, parsePage, safeUrl, uniqueByUrl, type Source } from "./parse";
import type { Offer, SourceResult } from "./types";

// Ghana-first coverage across marketplaces, national chains and specialist retailers.
// A source is not assumed to have an API: collection uses its public HTML catalogue.
export const SOURCES: Source[] = [
  { name: "Jumia Ghana", url: "https://www.jumia.com.gh/", country: "Ghana" },
  { name: "Jiji Ghana", url: "https://jiji.com.gh/", country: "Ghana" },
  { name: "Franko Trading", url: "https://www.frankotrading.com/", country: "Ghana" },
  { name: "CompuGhana", url: "https://www.compughana.com/", country: "Ghana" },
  { name: "Telefonika", url: "https://telefonika.com/", country: "Ghana" },
  { name: "Tonaton", url: "https://tonaton.com/", country: "Ghana" },
  { name: "MyGhMarket", url: "https://myghmarket.com/", country: "Ghana" },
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
  { name: "Mekades", url: "https://mekadesgh.com/", country: "Ghana" },
  { name: "Horseman Shoes", url: "https://horsemanshoes.com/", country: "Ghana" },
  { name: "Shoprite Ghana", url: "https://www.shoprite.com.gh/", country: "Ghana" },
  { name: "Eden Tree", url: "https://edentreegh.com/", country: "Ghana" },
  { name: "Ghana Fruit Cart", url: "https://ghfruit.com/", country: "Ghana" },
  { name: "FarmersHausGh", url: "https://farmershausgh.com/", country: "Ghana" }
];

const AGENT = "Mozilla/5.0 (compatible; PromoFinder/2.0)";
const MAX_RESPONSE_BYTES = 2_000_000;
const REQUEST_TIMEOUT_MS = 4_000;

export async function readBoundedText(response: Response, limit = MAX_RESPONSE_BYTES): Promise<string> {
  const declared = Number(response.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > limit) {
    await response.body?.cancel().catch(() => {});
    throw new Error("Retailer response exceeds size limit");
  }
  if (!response.body) return "";
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > limit) {
        await reader.cancel().catch(() => {});
        throw new Error("Retailer response exceeds size limit");
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
}

async function get(url: string | URL, why: Set<string>): Promise<string | null> {
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": AGENT, Accept: "text/html,application/xhtml+xml" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      cache: "no-store"
    });
    if (!response.ok) { why.add("HTTP " + response.status); return null; }
    const type = response.headers.get("content-type") || "";
    if (!type.includes("html")) { why.add("not html"); return null; }
    return await readBoundedText(response);
  } catch (error) {
    why.add(error instanceof Error && error.name === "TimeoutError" ? "timed out" : "unavailable");
    return null;
  }
}

function categoryPath(subcategory: string): string {
  if (/fridge|freezer|cooker|kitchenware|microwave|blender|kettle|washing|air conditioner/i.test(subcategory)) return "/kitchen-appliances";
  if (/phone|smartphone|feature phone|phone accessories/i.test(subcategory)) return "/mobile-phones";
  if (/tablet/i.test(subcategory)) return "/tablets";
  if (/television|monitor|computer|laptop/i.test(subcategory)) return "/electronics";
  if (/shoe/i.test(subcategory)) return "/shoes";
  return "/home-garden";
}

async function collectSource(source: Source, subcategory: string, checkedAt: string) {
  const why = new Set<string>();
  const keywords = CATEGORIES[subcategory].slice(0, 2);
  const pages: URL[] = [new URL(source.url)];
  for (const keyword of keywords) {
    const url = new URL(source.name === "Jiji Ghana" ? categoryPath(subcategory) : "/", source.url);
    url.search = new URLSearchParams(source.name === "Jiji Ghana" ? { query: keyword } : { s: keyword, post_type: "product" }).toString();
    pages.push(url);
  }
  if (source.name === "Jumia Ghana") {
    pages.push(new URL("/flash-sales/", source.url), new URL("/mlp-mega-discount-deals/", source.url));
    pages.push(new URL("/mlp-official-stores/", source.url));
    for (const page of [2, 3]) {
      const flash = new URL("/flash-sales/", source.url); flash.searchParams.set("page", String(page)); pages.push(flash);
      const official = new URL("/mlp-official-stores/", source.url); official.searchParams.set("page", String(page)); pages.push(official);
    }
    if (/fridge|freezer|cooker|kitchenware|microwave|blender|kettle|washing|air conditioner/i.test(subcategory)) {
      pages.push(new URL("/mlp-home-appliances/", source.url));
    }
  }
  if (source.name === "Jiji Ghana") { const next = new URL(pages[1]); next.searchParams.set("page", "2"); pages.push(next); }
  const htmlPages = await Promise.all(pages.map(url => get(url, why)));
  const offers = uniqueByUrl(htmlPages.flatMap(html => html ? parsePage(html, source, subcategory, checkedAt) : []));
  const reached = htmlPages.some(html => html !== null);
  const status: SourceResult["status"] = offers.length ? "collected"
    : reached ? "no_matching_public_promotions" : "blocked_or_unavailable";
  return {
    source: source.name, status, count: offers.length, offers,
    note: status === "blocked_or_unavailable" ? [...why].sort().slice(0, 2).join(", ") : ""
  };
}

export async function collectCategory(subcategory: string, country: string) {
  const checkedAt = new Date().toISOString();
  const selected = SOURCES.filter(source => source.country === country);
  const results: Awaited<ReturnType<typeof collectSource>>[] = [];
  // Small batches cap simultaneous retailer requests and prevent a cache miss from
  // stampeding dozens of unrelated sites. Each request has a hard 4-second timeout.
  for (let i = 0; i < selected.length; i += 6) {
    const batch = await Promise.all(selected.slice(i, i + 6).map(source =>
      collectSource(source, subcategory, checkedAt).catch(() => ({
        source: source.name, status: "blocked_or_unavailable" as const,
        count: 0, offers: [] as Offer[], note: "unexpected error"
      }))
    ));
    results.push(...batch);
  }
  return {
    category: subcategory, country, checkedAt,
    offers: uniqueByUrl(results.flatMap(result => result.offers)),
    sources: results.map(({ source, status, count, note }): SourceResult =>
      ({ source, status, count, ...(note ? { note } : {}) }))
  };
}
