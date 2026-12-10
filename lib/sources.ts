import type { Source } from "./parse";

// These integrations were verified against the retailers' live public catalogue feeds.
// Other configured names remain visible but are deliberately not scraped until a stable,
// permitted source-specific feed has been confirmed.
export const SOURCES: Source[] = [
  {
    name: "Baahe", url: "https://baahe.org/", country: "Ghana",
    adapter: "woocommerce", enabled: true
  },
  {
    name: "Electromart", url: "https://www.electromart.com.gh/", country: "Ghana",
    adapter: "woocommerce", enabled: true
  },
  {
    name: "CompuGhana", url: "https://compughana.com/", country: "Ghana",
    adapter: "shopify", enabled: true, currency: "GHS", maxPages: 1,
    collections: {
      "Fridges": ["fridges-1", "refrigerators-1"],
      "Freezers": ["fridges-1"],
      "Air conditioners": ["air-conditions-1"],
      "Washing machines": ["washing-machines-1"],
      "Televisions": ["teles", "oled-tvs-1"],
      "Laptops": ["laptops-v"],
      "Monitors": ["monitors-1"]
    }
  },
  {
    name: "Telefonika", url: "https://telefonika.com/", country: "Ghana",
    adapter: "shopify", enabled: true, currency: "GHS", maxPages: 2,
    defaultCollections: ["special-discounts"]
  },
  {
    name: "Shopbeta", url: "https://shopbeta.com.gh/", country: "Ghana",
    adapter: "shopify", enabled: true, currency: "GHS", maxPages: 1,
    collections: {
      "Smartphones": ["4g-lte-smartphone", "5g-phones"],
      "Televisions": ["3d-tvs", "4k-ultra-hd-tvs"]
    }
  },
  { name: "Jumia Ghana", url: "https://www.jumia.com.gh/", country: "Ghana" },
  { name: "Jiji Ghana", url: "https://jiji.com.gh/", country: "Ghana" },
  { name: "Franko Trading", url: "https://www.frankotrading.com/", country: "Ghana" },
  { name: "Tonaton", url: "https://tonaton.com/", country: "Ghana" },
  { name: "MyGhMarket", url: "https://myghmarket.com/", country: "Ghana" },
  { name: "Melcom", url: "https://melcom.com/", country: "Ghana" },
  { name: "Mehia", url: "https://mehia.com.gh/", country: "Ghana" },
  { name: "MaxMart", url: "https://maxmartonline.com/", country: "Ghana" },
  { name: "Palace Superstores", url: "https://palacesuperstores.com/", country: "Ghana" },
  { name: "UNA Agencies", url: "https://www.unaagencies.com/", country: "Ghana" },
  { name: "WiredWorld", url: "https://www.wiredworldgh.com/", country: "Ghana" },
  { name: "Intact Ghana", url: "https://www.intactghana.com/", country: "Ghana" },
  { name: "Shopwice", url: "https://shopwice.com/", country: "Ghana" },
  { name: "Mekades", url: "https://mekadesgh.com/", country: "Ghana" },
  { name: "Horseman Shoes", url: "https://horsemanshoes.com/", country: "Ghana" },
  { name: "Shoprite Ghana", url: "https://www.shoprite.com.gh/", country: "Ghana" },
  { name: "Eden Tree", url: "https://edentreegh.com/", country: "Ghana" },
  { name: "Ghana Fruit Cart", url: "https://ghfruit.com/", country: "Ghana" },
  { name: "FarmersHausGh", url: "https://farmershausgh.com/", country: "Ghana" }
];
