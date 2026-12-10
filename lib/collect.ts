import { SOURCES } from "./sources";
import { collectRetailerFeed } from "./retailer-feeds";
import { uniqueByUrl } from "./parse";
import { readBoundedText } from "./http";
import type { Offer, SourceResult } from "./types";

export { readBoundedText } from "./http";

export async function collectCategory(subcategory: string, country: string) {
  const checkedAt = new Date().toISOString();
  const selected = SOURCES.filter(source => source.country === country);
  const results: { source: string; status: SourceResult["status"]; count: number; offers: Offer[]; note?: string }[] = [];

  // Verified feeds run in small batches. Unverified retailers are visible as pending,
  // but are not contacted with speculative endpoints.
  for (let i = 0; i < selected.length; i += 6) {
    const batch = await Promise.all(selected.slice(i, i + 6).map(async source => {
      try {
        const result = await collectRetailerFeed(source, subcategory, checkedAt);
        return {
          source: source.name,
          status: result.status,
          count: result.offers.length,
          offers: result.offers,
          ...(result.note ? { note: result.note } : {})
        };
      } catch (error) {
        return {
          source: source.name,
          status: "blocked_or_unavailable" as const,
          count: 0,
          offers: [] as Offer[],
          note: error instanceof Error ? error.message : "unexpected error"
        };
      }
    }));
    results.push(...batch);
  }

  const offers = uniqueByUrl(results.flatMap(result => result.offers))
    .sort((a, b) => (b.discount ?? 0) - (a.discount ?? 0))
    .slice(0, 250);

  return {
    category: subcategory,
    country,
    checkedAt,
    offers,
    sources: results.map(({ source, status, count, note }): SourceResult =>
      ({ source, status, count, ...(note ? { note } : {}) }))
  };
}
