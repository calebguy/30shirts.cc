import { expect, test } from "bun:test";
import { getCatalogView } from "../app/lib/catalog-view";

test.each([
  ["", "grid"],
  ["size=L", "grid"],
  ["product=a436b1ad-8dd7-4390-a838-77bdee049517&size=L", "focus"],
  ["product=shirt&variant=large", "focus"],
  ["product=shirt&view=grid", "grid"],
  ["view=focus", "focus"],
  ["product=shirt&view=unknown", "focus"],
  ["view=unknown", "grid"],
  ["product=", "grid"],
  ["product=%20", "grid"],
])("resolves %s to %s", (query, expected) => {
  expect(getCatalogView(new URLSearchParams(query))).toBe(expected);
});
