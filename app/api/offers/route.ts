import { after, NextRequest, NextResponse } from "next/server";
import { CATEGORIES } from "@/lib/categories";
import { readCatalogueSnapshot, supabaseRpc, refreshAndStoreCatalogue } from "@/lib/supabase-rest";

export const runtime = "nodejs";
export const maxDuration = 60;
const FRESH_FOR_MS = 6 * 60 * 60 * 1000;

export async function GET(request: NextRequest) {
  const subcategory = request.nextUrl.searchParams.get("subcategory") || "Fridges";
  const country = request.nextUrl.searchParams.get("country") || "Ghana";
  if (!Object.hasOwn(CATEGORIES, subcategory)) {
    return NextResponse.json({ error: "Unsupported product category" }, { status: 400 });
  }
  if (country !== "Ghana") {
    return NextResponse.json({ error: "Only Ghana is available for now" }, { status: 400 });
  }

  try {
    const snapshot = await readCatalogueSnapshot(subcategory);
    const checkedAt = snapshot?.checkedAt || null;
    const age = checkedAt ? Date.now() - new Date(checkedAt).getTime() : Number.POSITIVE_INFINITY;
    const stale = !Number.isFinite(age) || age > FRESH_FOR_MS;
    let refreshing = false;

    if (stale) {
      refreshing = true;
      const secret = process.env.PROMOHUB_REFRESH_SECRET;
      if (secret) {
        const claimed = await supabaseRpc<boolean>("pf_claim_refresh", {
          p_subcategory: subcategory,
          p_secret: secret
        });
        if (claimed) {
          after(async () => {
            try {
              await refreshAndStoreCatalogue(subcategory);
            } catch (error) {
              console.error("[offers] Background catalogue refresh failed:", error);
            }
          });
        }
      }
    }

    const response = NextResponse.json({
      category: subcategory,
      country,
      offers: snapshot?.offers || [],
      sources: snapshot?.sources || [],
      checkedAt,
      refreshing
    });
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch (error) {
    console.error("[offers] Persistent catalogue read failed:", error);
    const response = NextResponse.json(
      { error: "The catalogue is temporarily unavailable. Please try again shortly." },
      { status: 503 }
    );
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("Retry-After", "15");
    return response;
  }
}
