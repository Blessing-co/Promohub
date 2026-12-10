import { NextRequest, NextResponse } from "next/server";
import { unstable_cache } from "next/cache";
import { CATEGORIES } from "@/lib/categories";
import { collectCategory } from "@/lib/collect";

export const runtime = "nodejs";
export const maxDuration = 30;

// One collection snapshot per category every 15 minutes, shared by all visitors.
// If every store failed, throw so that the empty result is not cached.
const cached = unstable_cache(async (subcategory: string, country: string) => {
  const data = await collectCategory(subcategory, country);
  if (data.sources.every(s => s.status === "blocked_or_unavailable")) throw new Error("All stores unavailable");
  return data;
}, ["offers-v5"], { revalidate: 900 });

export async function GET(request: NextRequest) {
  const subcategory = request.nextUrl.searchParams.get("subcategory") || "Fridges";
  const country = request.nextUrl.searchParams.get("country") || "Ghana";
  if (!Object.hasOwn(CATEGORIES, subcategory)) return NextResponse.json({ error: "Unsupported product category" }, { status: 400 });
  if (country !== "Ghana") return NextResponse.json({ error: "Only Ghana is available for now" }, { status: 400 });
  try {
    const data = await cached(subcategory, country);
    const response = NextResponse.json(data);
    // Let Vercel's shared edge cache serve a recent snapshot while it refreshes.
    // This reduces repeat retailer traffic and makes category changes faster for visitors.
    response.headers.set("Cache-Control", "public, s-maxage=900, stale-while-revalidate=3600");
    return response;
  } catch (error) {
    console.error("[offers] Category collection failed:", error instanceof Error ? error.message : "unknown error");
    const response = NextResponse.json(
      { error: "Could not reach any store. Please try again." },
      { status: 502 }
    );
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("Retry-After", "30");
    return response;
  }
}
