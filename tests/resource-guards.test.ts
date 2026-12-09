import { test } from "node:test";
import assert from "node:assert/strict";
import { readBoundedText } from "../lib/collect";

test("reads a response within the configured byte limit", async () => {
  const response = new Response("safe retailer content");
  assert.equal(await readBoundedText(response, 64), "safe retailer content");
});

test("rejects a response whose declared size exceeds the limit", async () => {
  const response = new Response("too large", { headers: { "content-length": "900" } });
  await assert.rejects(() => readBoundedText(response, 32), /exceeds size limit/);
});

test("rejects streamed bodies that exceed the limit even without Content-Length", async () => {
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new TextEncoder().encode("12345678"));
      controller.enqueue(new TextEncoder().encode("abcdefgh"));
      controller.close();
    }
  });
  const response = new Response(body);
  await assert.rejects(() => readBoundedText(response, 12), /exceeds size limit/);
});
