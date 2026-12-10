import { test } from "node:test";
import assert from "node:assert/strict";
import { parsePage } from "../lib/parse";

test("extracts the image URL from the largest srcset candidate without its width descriptor", () => {
  const offers = parsePage(
    `
      <article class="product-card">
        <a href="/lg-609l-fridge.html"><h3>LG 609L Fridge</h3></a>
        <span class="sale-price">GH₵ 1,000</span>
        <del>GH₵ 1,500</del>
        <img
          src="https://cdn.example.com/lg-fridge-small.jpg"
          srcset="https://cdn.example.com/lg-fridge-large.jpg 800w, https://cdn.example.com/lg-fridge-small.jpg 300w"
          alt="LG fridge"
        />
      </article>
    `,
    { name: "Test Store", url: "https://shop.example.com/", country: "Ghana" },
    "Fridges",
    "2026-12-10T00:00:00.000Z"
  );

  assert.equal(offers.length, 1);
  assert.equal(offers[0].image, "https://cdn.example.com/lg-fridge-large.jpg");
});
