import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { CATEGORIES } from "@/lib/categories";
import { refreshAndStoreCatalogue, supabaseRpc } from "@/lib/supabase-rest";

export const runtime = "nodejs";
export const maxDuration = 60;

function authorised(request: NextRequest): boolean {
  const expected = process.env.PROMOHUB_REFRESH_SECRET;
  const supplied = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || "";
  if (!expected || !supplied) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(supplied);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: NextRequest) {
  if (!authorised(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => ({})) as { subcategory?: string };
    const secret = process.env.PROMOHUB_REFRESH_SECRET!;
    let subcategory = body.subcategory;

    if (subcategory) {
      if (!Object.hasOwn(CATEGORIES, subcategory)) {
        return NextResponse.json({ error: "Unsupported product category" }, { status: 400 });
      }
      const claimed = await supabaseRpc<boolean>("pf_claim_refresh", {
        p_subcategory: subcategory,
        p_secret: secret
      });
      if (!claimed) {
        return NextResponse.json({ skipped: true, reason: "Category is already being refreshed" });
      }
    } else {
      subcategory = await supabaseRpc<string | null>("pf_claim_next_refresh", {
        p_categories: Object.keys(CATEGORIES),
        p_secret: secret
      }) || undefined;
      if (!subcategory) {
        return NextResponse.json({ skipped: true, reason: "No refresh slot available" });
      }
    }

    const data = await refreshAndStoreCatalogue(subcategory);
    return NextResponse.json({
      refreshed: true,
      category: subcategory,
      offerCount: data.offers.length,
      sources: data.sources
    });
  } catch (error) {
    console.error("[refresh] Catalogue refresh failed:", error);
    return NextResponse.json({ error: "Catalogue refresh failed" }, { status: 502 });
  }
}
