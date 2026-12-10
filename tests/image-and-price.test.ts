import { test } from "node:test";
import assert from "node:assert/strict";
import { parsePage, priceFrom } from "../lib/parse";

const checkedAt = "2026-12-10T12:00:00.000Z";

test("parses Ghana cedi prices with spaces, commas and decimals", () => {
  assert.deepEqual(priceFrom("GH₵ 1,250.50"), { value: 1250.5, currency: "GHS" });
  assert.deepEqual(priceFrom("GHS 950"), { value: 950, currency: "GHS" });
});

test("extracts a product image from lazy-load attributes when src is a placeholder", () => {
  const source = { name: "Retailer", url: "https://shop.example/", country: "Ghana" };
  const html = `
    <article class="product">
      <a href="/hisense-fridge.html">
        <img src="/placeholder.gif" data-src="/images/hisense-fridge.webp"
          alt="Hisense fridge">
        <h3>Hisense 120L Fridge</h3>
        <span class="sale-price">GH₵ 1,800</span>
        <del class="old">GH₵ 2,400</del>
        <span>25% off</span>
      </a>
    </article>`;
  const offers = parsePage(html, source, "Fridges", checkedAt);
  assert.equal(offers.length, 1);
  assert.equal(offers[0].image, "https://shop.example/images/hisense-fridge.webp");
});

test("extracts product images from JSON-LD image arrays", () => {
  const source = { name: "Retailer", url: "https://shop.example/", country: "Ghana" };
  const html = `
    <script type="application/ld+json">
      {"@type":"Product","name":"Samsung Galaxy A16 discount","image":["/images/a16.webp"],
       "offers":{"price":"1450","priceCurrency":"GHS","url":"/samsung-a16"}}
    </script>`;
  const offers = parsePage(html, source, "Smartphones", checkedAt);
  assert.equal(offers.length, 1);
  assert.equal(offers[0].image, "https://shop.example/images/a16.webp");
});
