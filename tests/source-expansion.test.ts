import { test } from "node:test";
import assert from "node:assert/strict";
import { parsePage } from "../lib/parse";

const source = { name: "Jumia Ghana", url: "https://www.jumia.com.gh/", country: "Ghana" };
const checkedAt = "2026-12-10T12:00:00.000Z";

test("extracts discounted Jumia product cards from flash-sale pages", () => {
  const html = `
    <div class="prd">
      <a href="/hisense-120l-fridge.html">
        <img alt="Hisense 120L Fridge" src="https://example.com/fridge.jpg">
        <h3 class="name">Hisense 120L Fridge</h3>
        <div class="prc">GH₵ 1,800</div>
        <div class="old">GH₵ 2,400</div>
        <span>-25%</span>
      </a>
    </div>`;
  const offers = parsePage(html, source, "Fridges", checkedAt);
  assert.equal(offers.length, 1);
  assert.deepEqual([offers[0].name, offers[0].oldPrice, offers[0].newPrice, offers[0].discount],
    ["Hisense 120L Fridge", 2400, 1800, 25]);
});

test("extracts discounted Jiji listings with image titles and two GH₵ prices", () => {
  const jiji = { name: "Jiji Ghana", url: "https://jiji.com.gh/", country: "Ghana" };
  const html = `
    <a href="/accra/mobile-phones/samsung-galaxy-a16.html">
      <img alt="Samsung Galaxy A16 128 GB Black" src="https://example.com/phone.jpg">
      <span>-8%</span><span>GH₵ 1,450</span><span>GH₵ 1,580</span>
    </a>`;
  const offers = parsePage(html, jiji, "Smartphones", checkedAt);
  assert.equal(offers.length, 1);
  assert.deepEqual([offers[0].name, offers[0].oldPrice, offers[0].newPrice, offers[0].discount],
    ["Samsung Galaxy A16 128 GB Black", 1580, 1450, 8]);
});
