import { useState } from "react";
import { Link } from "react-router";

import { AddToCartButton } from "../components/cart";
import { MaterialInfo } from "../components/material-info";
import { formatMoney, type Product } from "../lib/fourthwall";
import {
  getDisplayedVariants,
  getInitialVariant,
  getVariantSelectionLabel,
  getVariantSelectionValue,
  usePreferredColorScheme,
} from "../lib/product-variants";
import {
  FourthwallApiError,
  getProduct,
  getStorefrontConfig,
} from "../lib/fourthwall.server";
import type { Route } from "./+types/product";

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) {
    return [
      {
        title: "Product not found — 30shirts.cc",
      },
    ];
  }

  return [
    {
      title: `${loaderData.product.name} — 30shirts.cc`,
    },
    { name: "description", content: loaderData.product.description },
  ];
}

export async function loader({
  params,
  request,
}: Route.LoaderArgs): Promise<{ product: Product }> {
  const storefront = getStorefrontConfig();
  if (!storefront) {
    throw new Response("Fourthwall storefront is not configured.", {
      status: 503,
      statusText: "Storefront not configured",
    });
  }

  try {
    const product = await getProduct({
      slug: params.slug,
      token: storefront.token,
      currency: storefront.currency,
      signal: request.signal,
    });
    return { product };
  } catch (cause) {
    if (cause instanceof FourthwallApiError && cause.status === 404) {
      throw new Response("Product not found.", { status: 404 });
    }
    throw cause;
  }
}

export default function ProductPage({ loaderData }: Route.ComponentProps) {
  const { product } = loaderData;
  const colorScheme = usePreferredColorScheme();
  const displayedVariants = getDisplayedVariants(product, colorScheme);
  const initialVariant = getInitialVariant(product, colorScheme);
  const [selectedVariantId, setSelectedVariantId] = useState(initialVariant.id);
  const selectedVariant =
    displayedVariants.find((variant) => variant.id === selectedVariantId) ??
    initialVariant;
  const image = selectedVariant.images[0] ?? product.images[0];

  return (
    <main className="product-page">
      <Link className="back-link" to="/">
        ← All products
      </Link>
      <div className="product-page__layout">
        <div className="product-page__image">
          {image ? (
            <img
              src={image.url}
              width={image.width}
              height={image.height}
              alt={product.name}
              fetchPriority="high"
            />
          ) : null}
        </div>

        <section className="product-page__details">
          <h1>{product.name}</h1>
          <div className="product-price">
            <MaterialInfo
              key={product.id}
              productName={product.name}
              detailsHtml={selectedVariant.materialDetailsHtml ?? product.materialDetailsHtml}
            />
            <span>{formatMoney(selectedVariant.price)}</span>
          </div>
          <div
            className="product-description"
            dangerouslySetInnerHTML={{ __html: product.descriptionHtml }}
          />

          {displayedVariants.length > 1 ? (
            <label className="variant-picker">
              <span>{getVariantSelectionLabel(product)}</span>
              <select
                value={selectedVariant.id}
                onChange={(event) => {
                  setSelectedVariantId(event.target.value);
                }}
              >
                {displayedVariants.map((variant) => (
                  <option
                    value={variant.id}
                    disabled={!variant.available}
                    key={variant.id}
                  >
                    {getVariantSelectionValue(variant)}
                    {variant.available ? "" : " — Sold out"}
                  </option>
                ))}
              </select>
            </label>
          ) : selectedVariant.size && !product.description.includes(selectedVariant.size) ? (
            <p className="product-single-option">{selectedVariant.size}</p>
          ) : null}

          <AddToCartButton variantId={selectedVariant.id} />
        </section>
      </div>
    </main>
  );
}
