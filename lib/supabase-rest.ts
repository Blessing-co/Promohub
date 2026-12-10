const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY;

export async function supabaseRpc<T = unknown>(functionName: string, args: Record<string, unknown>): Promise<T> {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    throw new Error("PromoHub database connection is not configured");
  }
  const response = await fetch(
    SUPABASE_URL.replace(/\/$/, "") + "/rest/v1/rpc/" + encodeURIComponent(functionName),
    {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: "Bearer " + SUPABASE_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(args),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000)
    }
  );
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 500);
    throw new Error("PromoHub database RPC failed (" + response.status + "): " + detail);
  }
  return await response.json() as T;
}

export type CatalogueSnapshot = {
  category: string;
  country: string;
  offers: import("./types").Offer[];
  sources: import("./types").SourceResult[];
  checkedAt: string | null;
};

export async function readCatalogueSnapshot(subcategory: string): Promise<CatalogueSnapshot | null> {
  const snapshot = await supabaseRpc<CatalogueSnapshot | null>("pf_read_snapshot", {
    p_subcategory: subcategory
  });
  return snapshot && typeof snapshot === "object" ? snapshot : null;
}

export async function refreshAndStoreCatalogue(subcategory: string) {
  const secret = process.env.PROMOHUB_REFRESH_SECRET;
  if (!secret) throw new Error("PromoHub refresh secret is not configured");
  const { collectCategory } = await import("./collect");
  const data = await collectCategory(subcategory, "Ghana");
  await supabaseRpc<boolean>("pf_store_snapshot", {
    p_subcategory: subcategory,
    p_offers: data.offers,
    p_sources: data.sources,
    p_checked_at: data.checkedAt,
    p_secret: secret
  });
  return data;
}
