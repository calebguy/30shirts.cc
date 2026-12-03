import { useRef, useState } from "react";
import { useSearchParams } from "react-router";

import { useCart } from "../components/cart";
import { MaterialInfo } from "../components/material-info";
import { InPlaceImageZoom } from "../components/in-place-image-zoom";
import { LeftArrowIcon } from "../components/icons/left-arrow";
import { PlusIcon } from "../components/icons/plus";
import { RightArrowIcon } from "../components/icons/right-arrow";
import { ReferenceSlides, ThumbnailBackground } from "../components/reference-images";
import {
  FIRST_REFERENCE_IMAGE_INDEX,
  formatMoney,
  type Product,
  type ProductVariant,
} from "../lib/fourthwall";
import {
  getStorefrontConfig,
  listProducts,
} from "../lib/fourthwall.server";
import {
  DEFAULT_SIZE,
  getDisplayedVariants,
  getInitialVariant,
  getVariantSelectionLabel,
  getVariantSelectionValue,
  isApparelSize,
  isSoldOut,
  usePreferredColorScheme,
} from "../lib/product-variants";
import type { Route } from "./+types/home";

interface SocialMetadata {
  canonicalUrl: string;
  ogImageAlt: string;
  ogImageUrl: string;
}

interface ReadyStorefront extends SocialMetadata {
  state: "ready";
  products: Product[];
}

interface UnconfiguredStorefront extends SocialMetadata {
  state: "unconfigured";
}

type LoaderData = ReadyStorefront | UnconfiguredStorefront;

const OG_IMAGE_VERSION = "4";

type ProductView = "front" | "back";

export function meta({ loaderData }: Route.MetaArgs) {
  const title = "30shirts.cc";
  const description = "One shirt for every day of November.";
  const canonicalUrl = loaderData?.canonicalUrl ?? "https://30shirts.cc/";
  const ogImageUrl =
    loaderData?.ogImageUrl ?? "https://30shirts.cc/og-fallback.png";
  const ogImageAlt = loaderData?.ogImageAlt ?? "30shirts.cc";

  return [
    { title },
    { name: "description", content: description },
    { property: "og:type", content: "website" },
    { property: "og:site_name", content: title },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: canonicalUrl },
    { property: "og:image", content: ogImageUrl },
    { property: "og:image:secure_url", content: ogImageUrl },
    { property: "og:image:type", content: "image/png" },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:image:alt", content: ogImageAlt },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: ogImageUrl },
    { name: "twitter:image:alt", content: ogImageAlt },
  ];
}

export async function loader({ request }: Route.LoaderArgs): Promise<LoaderData> {
  const canonicalUrl = new URL("/", request.url).href;
  const fallbackImageUrl = new URL("/og-fallback.png", request.url).href;
  const storefront = getStorefrontConfig();
  if (!storefront) {
    return {
      state: "unconfigured",
      canonicalUrl,
      ogImageAlt: "30shirts.cc",
      ogImageUrl: fallbackImageUrl,
    };
  }

  const products = await listProducts({
    token: storefront.token,
    currency: storefront.currency,
    signal: request.signal,
  });
  const latestProduct = products[0];

  return {
    state: "ready",
    products,
    canonicalUrl,
    ogImageAlt: latestProduct
      ? `${latestProduct.name} product from 30shirts.cc`
      : "30shirts.cc",
    ogImageUrl: latestProduct
      ? createOgImageUrl(latestProduct.slug, request.url)
      : fallbackImageUrl,
  };
}

function createOgImageUrl(productSlug: string, requestUrl: string): string {
  const url = new URL(
    `/og/${encodeURIComponent(productSlug)}/image.png`,
    requestUrl,
  );
  url.searchParams.set("v", OG_IMAGE_VERSION);
  return url.href;
}

export default function Home({ loaderData }: Route.ComponentProps) {
  if (loaderData.state === "unconfigured") {
    return <StorefrontSetup />;
  }

  if (loaderData.products.length === 0) {
    return (
      <main className="empty-catalog">
        <p>No products available.</p>
      </main>
    );
  }

  return <Storefront products={loaderData.products} />;
}

function Storefront({ products }: { products: Product[] }) {
  const colorScheme = usePreferredColorScheme();
  const [searchParams] = useSearchParams();
  const requestedProductId = searchParams.get("product");
  const initialProduct =
    products.find((product) => product.id === requestedProductId) ?? products[0];
  const requestedVariantId = searchParams.get("variant");
  const requestedSize = searchParams.get("size");
  const displayedInitialVariants = getDisplayedVariants(
    initialProduct,
    colorScheme,
  );
  const initialVariant =
    displayedInitialVariants.find(
      (variant) => variant.id === requestedVariantId,
    ) ??
    displayedInitialVariants.find(
      (variant) => variant.size === requestedSize,
    ) ??
    getInitialVariant(initialProduct, colorScheme);
  const [selection, setSelection] = useState(() => ({
    productId: initialProduct.id,
    selectedVariantId: initialVariant.id,
    preferredSize: isApparelSize(initialVariant.size)
      ? initialVariant.size
      : DEFAULT_SIZE,
  }));
  const [productView, setProductView] = useState<ProductView>("front");
  const [activeSlide, setActiveSlide] = useState(0);
  const galleryRef = useRef<HTMLDivElement>(null);
  const focusRef = useRef<HTMLElement>(null);
  const { addItem, pending } = useCart();
  const selectedProduct =
    products.find((product) => product.id === selection.productId) ??
    initialProduct;
  const displayedVariants = getDisplayedVariants(selectedProduct, colorScheme);
  const selectedVariant =
    displayedVariants.find(
      (variant) => variant.id === selection.selectedVariantId,
    ) ??
    displayedVariants.find(
      (variant) => variant.size === selection.preferredSize,
    ) ??
    getInitialVariant(selectedProduct, colorScheme);
  const selectedImages =
    selectedVariant.images.length > 0
      ? selectedVariant.images
      : selectedProduct.images;
  const selectedImage = selectedImages[0];
  const selectedBackImage = selectedImages[1];
  const selectedProductSoldOut = isSoldOut(selectedProduct, colorScheme);
  const selectedVariantUnavailable =
    selectedProductSoldOut || !selectedVariant.available;
  const slideCount =
    1 +
    Math.max(
      0,
      selectedImages.length - FIRST_REFERENCE_IMAGE_INDEX,
    );
  const hasReferences = slideCount > 1;
  const productDescriptionHtml = selectedProduct.descriptionHtml.trim();
  const variantSelectionLabel = getVariantSelectionLabel(selectedProduct);
  const variantSelectionValue = getVariantSelectionValue(selectedVariant);
  const activeProductView =
    productView === "back" && selectedBackImage ? "back" : "front";
  const nextProductView =
    activeProductView === "front" && selectedBackImage ? "back" : "front";

  function selectProduct(product: Product) {
    if (product.id === selectedProduct.id) {
      return;
    }

    const nextVariant =
      getDisplayedVariants(product, colorScheme).find(
        (variant) => variant.size === selection.preferredSize,
      ) ?? getInitialVariant(product, colorScheme);
    const preferredSize = isApparelSize(nextVariant.size)
      ? nextVariant.size
      : selection.preferredSize;

    setSelection({
      productId: product.id,
      selectedVariantId: nextVariant.id,
      preferredSize,
    });
    replaceGalleryUrl(product.id, nextVariant);
    setActiveSlide(0);
    setProductView("front");

    if (window.matchMedia("(max-width: 760px)").matches) {
      const behavior = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches
        ? "auto"
        : "smooth";
      requestAnimationFrame(() => {
        focusRef.current?.scrollIntoView({ behavior, block: "start" });
      });
    }
  }

  function selectVariant(variant: ProductVariant) {
    setSelection((current) => ({
      ...current,
      selectedVariantId: variant.id,
      preferredSize: isApparelSize(variant.size)
        ? variant.size
        : current.preferredSize,
    }));
    replaceGalleryUrl(selectedProduct.id, variant);
  }

  function scrollToSlide(index: number) {
    const gallery = galleryRef.current;
    if (!gallery) {
      return;
    }

    gallery.scrollTo({
      left: index * gallery.clientWidth,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  }

  return (
    <main className="storefront">
      <div className="storefront__featured">
        <section className="product-focus" ref={focusRef} tabIndex={-1}>
          <div className="product-focus__viewer">
            <div
              ref={galleryRef}
              className="product-focus__gallery"
              role="region"
              aria-label={
                hasReferences
                  ? `${selectedProduct.name} product and references; scroll horizontally to view images`
                  : `${selectedProduct.name} product image`
              }
              tabIndex={hasReferences ? 0 : -1}
              onScroll={(event) => {
                const gallery = event.currentTarget;
                setActiveSlide(
                  Math.min(
                    slideCount - 1,
                    Math.round(gallery.scrollLeft / gallery.clientWidth),
                  ),
                );
              }}
              key={selectedProduct.id}
            >
              <div className="product-focus__slide product-focus__slide--shirt">
                <ThumbnailBackground images={selectedImages} />

                <InPlaceImageZoom
                  label={`${selectedProduct.name} ${activeProductView} product image`}
                  resetKey={`${selectedProduct.id}:${selectedVariant.id}:${activeProductView}`}
                >
                  <button
                    className="product-focus__artwork"
                    type="button"
                    aria-label={`Show ${nextProductView} of ${selectedProduct.name}`}
                    data-side={activeProductView}
                    data-size={selectedVariant.size}
                    disabled={!selectedBackImage}
                    onClick={() => setProductView(nextProductView)}
                  >
                    <span className="shirt-viewer__views">
                      {selectedImage ? (
                        <span className="shirt-viewer__face shirt-viewer__face--front">
                          <img
                            src={selectedImage.url}
                            width={selectedImage.width}
                            height={selectedImage.height}
                            alt=""
                            fetchPriority="high"
                          />
                        </span>
                      ) : null}
                      {selectedBackImage ? (
                        <span className="shirt-viewer__face shirt-viewer__face--back">
                          <img
                            src={selectedBackImage.url}
                            width={selectedBackImage.width}
                            height={selectedBackImage.height}
                            alt=""
                          />
                        </span>
                      ) : null}
                    </span>

                    {selectedProductSoldOut ? (
                      <span className="sold-out-badge">sold out</span>
                    ) : null}
                  </button>
                </InPlaceImageZoom>
              </div>
              <ReferenceSlides
                images={selectedImages}
                productName={selectedProduct.name}
              />
            </div>
            {hasReferences ? (
              <div className="product-focus__navigation">
                <button
                  className="product-focus__arrow product-focus__arrow--previous"
                  type="button"
                  aria-label={`Previous image of ${selectedProduct.name}`}
                  disabled={activeSlide === 0}
                  onClick={() => scrollToSlide(activeSlide - 1)}
                >
                  <LeftArrowIcon />
                </button>
                <button
                  className="product-focus__arrow product-focus__arrow--next"
                  type="button"
                  aria-label={`Next image of ${selectedProduct.name}`}
                  disabled={activeSlide === slideCount - 1}
                  onClick={() => scrollToSlide(activeSlide + 1)}
                >
                  <RightArrowIcon />
                </button>
                <span className="product-focus__progress" aria-hidden="true">
                  <span
                    className="product-focus__progress-thumb"
                    style={{
                      width: `${100 / slideCount}%`,
                      transform: `translateX(${activeSlide * 100}%)`,
                    }}
                  />
                </span>
                <span className="visually-hidden" aria-live="polite">
                  Image {activeSlide + 1} of {slideCount}
                </span>
              </div>
            ) : null}
          </div>

          <div className="product-focus__details">
            <div className="product-focus__caption">
              <h1>{selectedProduct.name}</h1>
              <div className="product-focus__price">
                <MaterialInfo
                  key={selectedProduct.id}
                  productName={selectedProduct.name}
                  detailsHtml={selectedVariant.materialDetailsHtml ?? selectedProduct.materialDetailsHtml}
                />
                <span>{formatMoney(selectedVariant.price)}</span>
              </div>
            </div>
            {productDescriptionHtml ? (
              <div
                className="product-focus__description"
                dangerouslySetInnerHTML={{ __html: productDescriptionHtml }}
              />
            ) : null}
          </div>
        </section>

        <aside
          className="purchase-panel"
          aria-label={`Purchase ${selectedProduct.name}`}
        >
          <fieldset className="variant-options">
            <legend className="visually-hidden">
              {variantSelectionLabel}
            </legend>
            <div>
              {displayedVariants.map((variant) => (
                <button
                  className={
                    variant.id === selectedVariant.id ? "is-selected" : undefined
                  }
                  type="button"
                  aria-pressed={variant.id === selectedVariant.id}
                  disabled={!variant.available}
                  key={variant.id}
                  onClick={() => selectVariant(variant)}
                >
                  {getVariantSelectionValue(variant)}
                </button>
              ))}
            </div>
          </fieldset>

          <button
            className="quick-add"
            aria-label={
              pending
                ? "Adding to cart"
                : selectedVariantUnavailable
                  ? `${selectedProduct.name}, ${variantSelectionLabel} ${variantSelectionValue}, is sold out`
                  : `Add ${selectedProduct.name}, ${variantSelectionLabel} ${variantSelectionValue}, to cart`
            }
            type="button"
            disabled={pending || selectedVariantUnavailable}
            onClick={() => void addItem(selectedVariant.id)}
          >
            {pending ? (
              <span className="quick-add__spinner" aria-hidden="true" />
            ) : (
              <PlusIcon />
            )}
          </button>
        </aside>
      </div>

      <section className="archive" aria-label="Product archive">
        <h2 className="visually-hidden">Product archive</h2>
        <div className="archive__list">
          {products.map((product, index) => {
            const isSelected = product.id === selectedProduct.id;
            const soldOut = isSoldOut(product, colorScheme);
            const previewVariant =
              getDisplayedVariants(product, colorScheme).find(
                (variant) => variant.size === selection.preferredSize,
              ) ?? getInitialVariant(product, colorScheme);
            const image = previewVariant.images[0] ?? product.images[0];
            const previewImages =
              previewVariant.images.length > 0
                ? previewVariant.images
                : product.images;

            return (
              <button
                className={`archive-card${isSelected ? " is-selected" : ""}`}
                type="button"
                aria-label={`View ${product.name}${soldOut ? ", sold out" : ""}`}
                aria-pressed={isSelected}
                key={product.id}
                onClick={() => selectProduct(product)}
              >
                <span
                  className="archive-card__artwork"
                  data-size={previewVariant.size}
                >
                  <ThumbnailBackground
                    images={previewImages}
                    loading={index < 2 ? "eager" : "lazy"}
                  />
                  {image ? (
                    <img
                      src={image.url}
                      width={image.width}
                      height={image.height}
                      alt=""
                      loading={index < 2 ? "eager" : "lazy"}
                    />
                  ) : null}
                  {soldOut ? (
                    <span className="sold-out-badge">sold out</span>
                  ) : null}
                </span>
                <span className="archive-card__caption">
                  <strong>{product.name}</strong>
                  <span>{formatMoney(previewVariant.price)}</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <p className="visually-hidden" aria-live="polite">
        {selectedProduct.name} selected
      </p>

    </main>
  );
}

function replaceGalleryUrl(productId: string, variant: ProductVariant) {
  const search = new URLSearchParams({
    product: productId,
    variant: variant.id,
  });
  if (variant.size) {
    search.set("size", variant.size);
  }
  window.history.replaceState(window.history.state, "", `/?${search}`);
}

function StorefrontSetup() {
  return (
    <main className="setup-page">
      <h1>Connect Fourthwall</h1>
      <div className="setup-values">
        <code>FOURTHWALL_STOREFRONT_TOKEN</code>
        <code>FOURTHWALL_CHECKOUT_DOMAIN</code>
      </div>
    </main>
  );
}
