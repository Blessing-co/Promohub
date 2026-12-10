import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { collectCategory } from "../lib/collect";

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

function fakeFeeds(handler: (url: URL) => Response | null) {
  const requested: string[] = [];
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = new URL(String(input));
    requested.push(url.toString());
    return handler(url) ?? new Response("blocked", {
      status: 403, headers: { "content-type": "application/json" }
    });
  }) as typeof fetch;
  return requested;
}

test("unverified retailers are not probed and are marked as pending integrations", async () => {
  const requested = fakeFeeds(() => null);
  const data = await collectCategory("Fridges", "Ghana");
  assert.equal(data.sources.find(s => s.source === "Mehia")?.status, "not_integrated");
  assert.equal(data.sources.find(s => s.source === "Jumia Ghana")?.status, "not_integrated");
  assert.equal(requested.some(url => new URL(url).hostname.includes("mehia")), false);
  assert.equal(requested.some(url => new URL(url).hostname.includes("jumia")), false);
  assert(requested.some(url => new URL(url).hostname === "baahe.org" && new URL(url).pathname === "/wp-json/wc/store/v1/products"));
  assert(requested.some(url => new URL(url).hostname === "compughana.com" && new URL(url).pathname.includes("/collections/fridges-1/products.json")));
});

test("a verified retailer returning no sale products is not reported as blocked", async () => {
  const requested = fakeFeeds(url => {
    if (url.hostname === "baahe.org") {
      return new Response("[]", { status: 200, headers: { "content-type": "application/json" } });
    }
    return null;
  });
  const data = await collectCategory("Fridges", "Ghana");
  const baahe = data.sources.find(s => s.source === "Baahe");
  assert.equal(baahe?.status, "no_matching_public_promotions");
  assert.equal(baahe?.note, undefined);
  assert(requested.some(url => new URL(url).hostname === "baahe.org"));
});

test("a blocked verified feed reports its HTTP status", async () => {
  fakeFeeds(() => null);
  const data = await collectCategory("Fridges", "Ghana");
  const baahe = data.sources.find(s => s.source === "Baahe");
  assert.equal(baahe?.status, "blocked_or_unavailable");
  assert.match(baahe?.note || "", /HTTP 403/);
});
