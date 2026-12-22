import type { Product } from "./fourthwall";

const COLLECTION_YEAR = 2026;

export function sortProductsByDate(products: readonly Product[]): Product[] {
  return products
    .map((product) => ({ product, date: productDate(product.name) }))
    .sort((left, right) => right.date - left.date)
    .map(({ product }) => product);
}

function productDate(name: string): number {
  const match = /^(\d{2})-(\d{2})(?:-(\d{4}))?$/.exec(name.trim());
  if (!match) return 0;

  const month = Number(match[1]);
  const day = Number(match[2]);
  const year = Number(match[3] ?? COLLECTION_YEAR);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return 0;
  }

  return date.getTime();
}
