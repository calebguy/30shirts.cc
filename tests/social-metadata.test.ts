import assert from "node:assert/strict";
import { test } from "node:test";
import type { Product } from "../app/lib/fourthwall";
import { createSocialMetadata, getSocialProductImage } from "../app/lib/social-metadata";

const rug: Product = {
  id: "rug-id", slug: "11-26", name: "11-26",
  description: "", descriptionHtml: "", materialDetailsHtml: "", available: true,
  price: { value: 50, currency: "USD" },
  images: [{ id: "default", url: "https://example.com/rug.png", width: 600, height: 600 }],
  variants: [{
    id: "large-rug", name: "Large", size: '36" x 60"', available: true,
    price: { value: 50, currency: "USD" },
    images: [{ id: "large", url: "https://example.com/large-rug.png", width: 600, height: 600 }],
  }],
};
const latest = { ...rug, id: "latest-id", slug: "11-30", name: "11-30" };
const catalog = [latest, rug];
const sharedUrl = 'https://30shirts.cc/?product=rug-id&variant=large-rug&size=36%22+x+60%22';

test("older product share selects its own preview instead of the latest", () => {
  assert.equal(new URL(createSocialMetadata(catalog, sharedUrl).ogImageUrl).pathname, "/og/11-26/image.png");
});
test("share identity retains the selected product and variant", () => {
  assert.equal(createSocialMetadata(catalog, sharedUrl).canonicalUrl, sharedUrl);
});
test("preview image URL preserves the variant", () => {
  assert.equal(new URL(createSocialMetadata(catalog, sharedUrl).ogImageUrl).searchParams.get("variant"), "large-rug");
});
test("preview renderer uses the selected variant image", () => {
  assert.equal(getSocialProductImage(rug, new URL(sharedUrl).searchParams)?.id, "large");
});
test("size-only links resolve a matching variant", () => {
  assert.equal(new URL(createSocialMetadata(catalog, 'https://30shirts.cc/?product=rug-id&size=36%22+x+60%22').ogImageUrl).searchParams.get("variant"), "large-rug");
});
test("invalid variant falls back to the product image", () => {
  assert.equal(getSocialProductImage(rug, new URLSearchParams("variant=missing"))?.id, "default");
});
test("homepage still previews the latest product", () => {
  assert.equal(new URL(createSocialMetadata(catalog, "https://30shirts.cc/").ogImageUrl).pathname, "/og/11-30/image.png");
});
test("invalid product falls back without attaching another product's variant", () => {
  assert.equal(createSocialMetadata(catalog, "https://30shirts.cc/?product=missing&variant=large-rug").canonicalUrl, "https://30shirts.cc/");
});
test("empty catalog uses the fallback image", () => {
  assert.equal(createSocialMetadata([], sharedUrl).ogImageUrl, "https://30shirts.cc/og-fallback.png");
});
test("variant without images uses the product image", () => {
  const product = { ...rug, variants: [{ ...rug.variants[0], images: [] }] };
  assert.equal(getSocialProductImage(product, new URL(sharedUrl).searchParams)?.id, "default");
});
