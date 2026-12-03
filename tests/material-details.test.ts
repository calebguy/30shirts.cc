import assert from "node:assert/strict";
import { test } from "node:test";

import { parseProduct, parseProductPage } from "../app/lib/fourthwall";

const product = {
  id: "cards",
  slug: "cards",
  name: "Cards",
  description: "<p>A deck of cards.</p>",
  state: { type: "AVAILABLE" },
  images: [],
  variants: [{
    id: "standard",
    name: "Standard",
    attributes: {},
    images: [],
    stock: { type: "UNLIMITED" },
    unitPrice: { value: 30, currency: "USD" },
  }],
};

test("keeps the supplier details without mixing in return policies", () => {
  const parsed = parseProduct({
    ...product,
    additionalInformation: [
      { type: "GUARANTEE_AND_RETURNS", bodyHtml: "Returns policy" },
      { type: "MORE_DETAILS", bodyHtml: "<ul><li>305 gsm coated cardstock</li></ul>" },
    ],
  });
  assert.equal(parsed.materialDetailsHtml, "<ul><li>305 gsm coated cardstock</li></ul>");
});

test("missing material information does not break a product", () => {
  assert.equal(parseProduct(product).materialDetailsHtml, "");
});

test("malformed optional sections are ignored", () => {
  const parsed = parseProduct({
    ...product,
    additionalInformation: [null, "invalid", { type: "MORE_DETAILS", bodyHtml: 4 }],
  });
  assert.equal(parsed.materialDetailsHtml.trim(), "");
});

test("non-array additional information is treated as unavailable", () => {
  assert.equal(parseProduct({ ...product, additionalInformation: {} }).materialDetailsHtml, "");
});

test("collection responses retain materials for the homepage", () => {
  const page = parseProductPage({
    results: [{
      ...product,
      additionalInformation: [{ type: "MORE_DETAILS", bodyHtml: "<p>100% cotton</p>" }],
    }],
    paging: { hasNextPage: false },
  });
  assert.equal(page.products[0].materialDetailsHtml, "<p>100% cotton</p>");
});
