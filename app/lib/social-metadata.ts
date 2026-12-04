import type { Product, ProductImage, ProductVariant } from "./fourthwall";

const OG_IMAGE_VERSION = "5";

export interface SocialMetadata {
  canonicalUrl: string;
  ogImageAlt: string;
  ogImageUrl: string;
}

export function getSharedVariant(
  product: Product,
  searchParams: URLSearchParams,
): ProductVariant | undefined {
  return product.variants.find((variant) => variant.id === searchParams.get("variant"))
    ?? product.variants.find((variant) => variant.size === searchParams.get("size"));
}

export function getSocialProductImage(
  product: Product,
  searchParams: URLSearchParams,
): ProductImage | undefined {
  return getSharedVariant(product, searchParams)?.images[0]
    ?? product.images[0]
    ?? product.variants[0]?.images[0];
}

export function createSocialMetadata(
  products: Product[],
  requestUrl: string,
): SocialMetadata {
  const request = new URL(requestUrl);
  const requestedProduct = products.find(
    (product) => product.id === request.searchParams.get("product"),
  );
  const product = requestedProduct ?? products[0];
  const canonical = new URL("/", request);
  if (!product) {
    return {
      canonicalUrl: canonical.href,
      ogImageAlt: "30shirts.cc",
      ogImageUrl: new URL("/og-fallback.png", request).href,
    };
  }

  const image = new URL(`/og/${encodeURIComponent(product.slug)}/image.png`, request);
  image.searchParams.set("v", OG_IMAGE_VERSION);
  if (requestedProduct) {
    canonical.searchParams.set("product", product.id);
    const variant = getSharedVariant(product, request.searchParams);
    if (variant) {
      canonical.searchParams.set("variant", variant.id);
      image.searchParams.set("variant", variant.id);
      if (variant.size) canonical.searchParams.set("size", variant.size);
    }
  }

  return {
    canonicalUrl: canonical.href,
    ogImageAlt: `${product.name} product from 30shirts.cc`,
    ogImageUrl: image.href,
  };
}
