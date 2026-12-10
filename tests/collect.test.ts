import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { collectCategory } from "../lib/collect";

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

function fakeStores(handler: (url: URL) => Response | null) {
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = new URL(String(input));
    return handler(url) ?? new Response("blocked", { status: 403, headers: { "content-type": "text/html" } });
  }) as typeof fetch;
}

test("does not assume every retailer exposes Shopify JSON endpoints", async () => {
  const requested: string[] = [];
  fakeStores(url => {
    if (url.hostname !== "mehia.com.gh") return null;
    requested.push(url.pathname);
    return new Response("<html><body><h1>Mehia</h1></body></html>", {
      status: 200, headers: { "content-type": "text/html" }
    });
  });
  const data = await collectCategory("Fridges", "Ghana");
  assert.equal(data.offers.filter(o => o.merchant === "Mehia").length, 0);
  assert.equal(data.sources.find(s => s.source === "Mehia")?.status, "no_matching_public_promotions");
  assert.equal(requested.some(path => path === "/products.json" || path === "/meta.json"), false);
});

test("does not invent a promotion or currency from a retailer homepage", async () => {
  fakeStores(url => url.hostname === "mehia.com.gh"
    ? new Response("<html><body><h1>Mehia appliances</h1><p>Welcome</p></body></html>", {
        status: 200, headers: { "content-type": "text/html" }
      })
    : null);
  const data = await collectCategory("Fridges", "Ghana");
  assert.equal(data.offers.filter(o => o.merchant === "Mehia").length, 0);
  assert.equal(data.sources.find(s => s.source === "Mehia")?.status, "no_matching_public_promotions");
});

test("explains why a store is blocked", async () => {
  fakeStores(() => null);
  const data = await collectCategory("Fridges", "Ghana");
  const jumia = data.sources.find(s => s.source === "Jumia Ghana");
  assert.equal(jumia?.status, "blocked_or_unavailable");
  assert.match(jumia?.note || "", /HTTP 403/);
});

test("a store that answers is not reported as blocked", async () => {
  fakeStores(url => url.hostname === "melcom.com" && url.pathname === "/"
    ? new Response("<html><body>No products</body></html>", {
        status: 200, headers: { "content-type": "text/html" }
      })
    : null);
  const data = await collectCategory("Fridges", "Ghana");
  const melcom = data.sources.find(s => s.source === "Melcom");
  assert.equal(melcom?.status, "no_matching_public_promotions");
  assert.equal(melcom?.note, undefined);
});
