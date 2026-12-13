import test from "node:test";
import assert from "node:assert/strict";
import nextConfig from "../next.config";

test("all application routes receive baseline security headers", async () => {
  assert.equal(typeof nextConfig.headers, "function");
  const rules = await nextConfig.headers?.();
  assert.ok(rules);
  const rule = rules.find((entry) => entry.source === "/:path*");
  assert.ok(rule, "global header rule must exist");

  const headers = new Map(rule.headers.map(({ key, value }) => [key.toLowerCase(), value]));
  assert.equal(headers.get("x-content-type-options"), "nosniff");
  assert.equal(headers.get("x-frame-options"), "DENY");
  assert.equal(headers.get("referrer-policy"), "strict-origin-when-cross-origin");
  assert.equal(headers.get("permissions-policy"), "camera=(), microphone=(), geolocation=()");
  assert.match(headers.get("strict-transport-security") ?? "", /^max-age=63072000; includeSubDomains; preload$/);
});
