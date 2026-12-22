import assert from "node:assert/strict";
import { test } from "node:test";
import type { Product } from "../app/lib/fourthwall";
import { sortProductsByDate } from "../app/lib/product-order";

function catalog(names: string[]): Product[] {
  return names.map((name, index) => ({
    id: String(index), name, slug: name, variants: [],
    description: "", descriptionHtml: "", materialDetailsHtml: "",
    available: true, images: [], price: { value: 30, currency: "USD" },
  }));
}

test("backfilled shirts sort by their named date, not API creation order", () => {
  const products = catalog(["11-23", "11-30", "11-29", "11-24", "11-22", "11-21"]);
  assert.deepEqual(sortProductsByDate(products).map(({ name }) => name),
    ["11-30", "11-29", "11-24", "11-23", "11-22", "11-21"]);
});

test("dates sort across month and year boundaries", () => {
  const products = catalog(["11-30", "01-01-2027", "12-31-2025", "12-01"]);
  assert.deepEqual(sortProductsByDate(products).map(({ name }) => name),
    ["01-01-2027", "12-01", "11-30", "12-31-2025"]);
});

test("invalid and undated names remain at the end in API order", () => {
  const products = catalog(["Other", "02-30", "11-23", "13-01", "11-30"]);
  assert.deepEqual(sortProductsByDate(products).map(({ name }) => name),
    ["11-30", "11-23", "Other", "02-30", "13-01"]);
});

test("equal dates preserve API order", () => {
  const products = catalog(["11-23", "11-23", "11-30"]);
  assert.deepEqual(sortProductsByDate(products).map(({ id }) => id), ["2", "0", "1"]);
});

test("sorting does not mutate the input catalog", () => {
  const products = catalog(["11-23", "11-30"]);
  sortProductsByDate(products);
  assert.deepEqual(products.map(({ name }) => name), ["11-23", "11-30"]);
});
