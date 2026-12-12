import test from "node:test";
import assert from "node:assert/strict";
import { readBoundedJson, RequestBodyTooLargeError } from "../lib/request";

test("accepts a small JSON request", async () => {
  const request = new Request("https://example.test/api/refresh", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ subcategory: "Fridges" })
  });
  assert.deepEqual(await readBoundedJson(request), { subcategory: "Fridges" });
});

test("rejects a body over the limit even without Content-Length", async () => {
  const payload = new TextEncoder().encode(JSON.stringify({ value: "x".repeat(128) }));
  const request = new Request("https://example.test/api/refresh", {
    method: "POST",
    body: new ReadableStream({
      start(controller) {
        controller.enqueue(payload);
        controller.close();
      }
    }),
    // A streaming request deliberately has no declared length.
    duplex: "half"
  } as RequestInit);
  await assert.rejects(
    readBoundedJson(request, 32),
    RequestBodyTooLargeError
  );
});

test("rejects malformed JSON", async () => {
  const request = new Request("https://example.test/api/refresh", {
    method: "POST",
    body: "{invalid"
  });
  await assert.rejects(readBoundedJson(request), SyntaxError);
});
