import { test } from "node:test";
import assert from "node:assert/strict";
import { parseWooCommerceProducts, parseShopifyProducts } from "../lib/retailer-feeds";
import type { Source } from "../lib/parse";

const baahe: Source = {
  name: "Baahe",
  url: "https://baahe.org/",
  country: "Ghana",
  adapter: "woocommerce",
  enabled: true
};
const compu: Source = {
  name: "CompuGhana",
  url: "https://compughana.com/",
  country: "Ghana",
  adapter: "shopify",
  enabled: true,
  currency: "GHS"
};

test("WooCommerce adapter converts minor-unit prices and keeps only genuine sale products", () => {
  const offers = parseWooCommerceProducts([
    {
      id: 4991,
      name: "Nasco 358 L Display Fridge",
      permalink: "https://baahe.org/product/nasco-358l-display-fridge/",
      on_sale: true,
      prices: { price: "599900", regular_price: "714900", currency_minor_unit: 2, currency_code: "GHS" },
      images: [{ src: "https://baahe.org/media/fridge.webp" }]
    },
    {
      id: 4992,
      name: "Nasco 300 L Refrigerator",
      permalink: "https://baahe.org/product/nasco-300l/",
      on_sale: false,
      prices: { price: "400000", regular_price: "400000", currency_minor_unit: 2, currency_code: "GHS" },
      images: []
    }
  ], baahe, "Fridges", "2026-12-10T00:00:00.000Z");

  assert.equal(offers.length, 1);
  assert.equal(offers[0].newPrice, 5999);
  assert.equal(offers[0].oldPrice, 7149);
  assert.equal(offers[0].currency, "GHS");
  assert.equal(offers[0].discount, 16);
  assert.equal(offers[0].image, "https://baahe.org/media/fridge.webp");
});

test("Shopify adapter chooses the lowest-priced discounted variant and preserves the seller link", () => {
  const offers = parseShopifyProducts({
    products: [{
      id: 9323746722027,
      title: "TCL 521L Side By Side Fridge Black Glass",
      handle: "tcl-521l-side-by-side-fridge-black-glass",
      vendor: "TCL",
      product_type: "Fridges",
      tags: ["Fridges", "Home Appliance", "TCL"],
      variants: [
        { id: 1, price: "9200.00", compare_at_price: "10000.00" },
        { id: 2, price: "8900.00", compare_at_price: "10500.00" },
        { id: 3, price: "9500.00", compare_at_price: null }
      ],
      images: [{ src: "https://cdn.example.com/tcl-fridge.webp" }]
    }]
  }, compu, "Fridges", "2026-12-10T00:00:00.000Z");

  assert.equal(offers.length, 1);
  assert.equal(offers[0].newPrice, 8900);
  assert.equal(offers[0].oldPrice, 10500);
  assert.equal(offers[0].discount, 15);
  assert.equal(offers[0].brand, "TCL");
  assert.equal(offers[0].url, "https://compughana.com/products/tcl-521l-side-by-side-fridge-black-glass");
});

test("Shopify adapter rejects products without a real compare-at discount", () => {
  const offers = parseShopifyProducts({
    products: [{
      id: 2, title: "Samsung Refrigerator", handle: "samsung-refrigerator",
      variants: [{ price: "8000.00", compare_at_price: "8000.00" }],
      images: []
    }]
  }, compu, "Fridges", "2026-12-10T00:00:00.000Z");
  assert.equal(offers.length, 0);
});
