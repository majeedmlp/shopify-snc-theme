"use client";

import {
  canAddToCart,
  type SelectedOption,
  type StorefrontApi,
} from "@shopify/hydrogen";
import { createProductComponents } from "@shopify/hydrogen/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import type { PRODUCT_QUERY } from "../../products/[handle]/page";
import { formatPrice } from "../../lib/money";
import { openCartDrawer } from "../../lib/cart-drawer";

type ProductQuery = StorefrontApi.ResultOf<typeof PRODUCT_QUERY>;
type ProductData = NonNullable<ProductQuery["product"]>;

const { ProductProvider, useProductForm } = createProductComponents<ProductData>();

function variantUrl(
  product: ProductData,
  selectedOptions: SelectedOption[],
  handle: string = product.handle,
  base: URLSearchParams = new URLSearchParams(),
) {
  const params = new URLSearchParams(base);
  for (const option of product.options) params.delete(option.name);
  for (const option of selectedOptions) params.set(option.name, option.value);
  const query = params.toString();
  return `/products/${handle}${query ? `?${query}` : ""}`;
}

function VariantSelector({ product }: { product: ProductData }) {
  const { options, register } = useProductForm();

  return (
    <div className="space-y-4">
      {options.map((option) => (
        <fieldset key={option.name} className="space-y-2">
          <legend className="text-sm font-medium">{option.name}</legend>
          <div className="flex flex-wrap gap-2">
            {option.values.map((value) => {
              const baseClass =
                "rounded-full border px-4 py-1.5 text-sm transition-colors";
              const stateClass = value.selected
                ? "border-foreground bg-foreground text-background"
                : "border-zinc-300 dark:border-zinc-700";

              // Cross-product (combined listing) value → navigate, don't select.
              if (value.handle !== product.handle) {
                return (
                  <Link
                    key={`${option.name}-${value.name}`}
                    href={variantUrl(product, value.selectedOptions, value.handle)}
                    scroll={false}
                    className={`${baseClass} ${stateClass}`}
                  >
                    {value.name}
                  </Link>
                );
              }

              const optionProps = register("optionValue", {
                optionName: option.name,
                value: value.name,
              });

              return (
                <button
                  key={`${option.name}-${value.name}`}
                  type="button"
                  {...optionProps}
                  disabled={!value.exists}
                  aria-pressed={value.selected}
                  className={`${baseClass} ${stateClass} ${
                    !value.exists ? "cursor-not-allowed opacity-40" : ""
                  }`}
                >
                  {value.name}
                  {value.exists && !value.available ? " (Sold out)" : ""}
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}
    </div>
  );
}

function AddToCart({ product }: { product: ProductData }) {
  const { options, selectedVariant, register, formProps, pending, errors } =
    useProductForm();
  const addable = canAddToCart(product, options);

  const ctaText = addable
    ? "Add to cart"
    : selectedVariant
      ? "Unavailable"
      : "Select options";

  return (
    <div className="space-y-3">
      <form {...formProps({ afterSubmit: openCartDrawer })} className="flex gap-3">
        <input type="hidden" {...register("merchandiseId", {})} />
        <input
          type="number"
          min={1}
          {...register("quantity", { defaultValue: 1 })}
          aria-label="Quantity"
          className="w-16 rounded-md border border-zinc-300 bg-transparent px-3 py-2 text-sm dark:border-zinc-700"
        />
        <button
          type="submit"
          disabled={!addable || pending}
          className="flex-1 rounded-full bg-foreground px-5 py-2.5 text-sm font-medium text-background transition-opacity enabled:hover:opacity-90 disabled:opacity-50"
        >
          {pending ? "Adding…" : ctaText}
        </button>
      </form>

      {errors.userErrors.length > 0 ? (
        <ul role="alert" className="space-y-1 text-sm text-red-600">
          {errors.userErrors.map((error, index) => (
            <li key={index}>{error.message}</li>
          ))}
        </ul>
      ) : null}
      {errors.networkErrors.length > 0 ? (
        <p role="alert" className="text-sm text-red-600">
          Something went wrong. Please try again.
        </p>
      ) : null}
    </div>
  );
}

function Price({ product }: { product: ProductData }) {
  const { selectedVariant } = useProductForm();
  const price = selectedVariant?.price ?? product.priceRange.minVariantPrice;
  const compareAt = selectedVariant?.compareAtPrice;

  return (
    <div className="flex items-baseline gap-3">
      <span className="text-xl font-semibold">{formatPrice(price)}</span>
      {compareAt ? (
        <span className="text-sm text-zinc-500 line-through">{formatPrice(compareAt)}</span>
      ) : null}
    </div>
  );
}

export function ProductDetails({ product }: { product: ProductData }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const image = product.selectedOrFirstAvailableVariant?.image ?? product.featuredImage;

  return (
    <ProductProvider
      product={product}
      onSelect={(result) => {
        router.replace(
          variantUrl(
            product,
            result.selectedOptions,
            result.selectedVariant?.product?.handle ?? product.handle,
            new URLSearchParams(searchParams.toString()),
          ),
          { scroll: false },
        );
      }}
    >
      <div className="grid gap-10 md:grid-cols-2">
        <div className="aspect-square w-full overflow-hidden rounded-lg bg-zinc-100 dark:bg-zinc-800">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={image.url}
              alt={image.altText ?? product.title}
              className="h-full w-full object-cover"
            />
          ) : null}
        </div>

        <div className="space-y-6">
          <div className="space-y-1">
            {product.vendor ? (
              <p className="text-sm text-zinc-500">{product.vendor}</p>
            ) : null}
            <h1 className="text-3xl font-semibold tracking-tight">{product.title}</h1>
          </div>

          <Price product={product} />
          <VariantSelector product={product} />
          <AddToCart product={product} />

          {product.descriptionHtml ? (
            <div
              className="prose prose-sm max-w-none text-zinc-600 dark:prose-invert dark:text-zinc-400"
              dangerouslySetInnerHTML={{ __html: product.descriptionHtml }}
            />
          ) : null}
        </div>
      </div>
    </ProductProvider>
  );
}
