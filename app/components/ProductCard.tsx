import Link from "next/link";

import { formatPrice } from "../lib/money";

export type ProductCardData = {
  id: string;
  handle: string;
  title: string;
  featuredImage?: { url: string; altText?: string | null } | null;
  priceRange: { minVariantPrice: { amount: string; currencyCode: string } };
};

export function ProductCard({ product }: { product: ProductCardData }) {
  return (
    <Link
      href={`/products/${product.handle}`}
      className="group flex flex-col gap-2 rounded-lg border border-zinc-200 p-3 transition-colors hover:border-zinc-400 dark:border-zinc-800 dark:hover:border-zinc-600"
    >
      <div className="aspect-square w-full overflow-hidden rounded-md bg-zinc-100 dark:bg-zinc-800">
        {product.featuredImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.featuredImage.url}
            alt={product.featuredImage.altText ?? product.title}
            className="h-full w-full object-cover transition-transform group-hover:scale-105"
          />
        ) : null}
      </div>
      <h3 className="text-sm font-medium">{product.title}</h3>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        {formatPrice(product.priceRange.minVariantPrice)}
      </p>
    </Link>
  );
}
