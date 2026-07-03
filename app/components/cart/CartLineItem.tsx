"use client";

import type { CartLine } from "@shopify/hydrogen";
import Link from "next/link";

import { useCart, useCartForm } from "../../lib/cart";
import { formatPrice } from "../../lib/money";

export function CartLineItem({ line }: { line: CartLine }) {
  const { formProps, register } = useCartForm();
  const pendingLines = useCart((state) => state.pending.lines);
  const lineErrors = useCart((state) => state.errors.lines);

  const isPending = pendingLines.has(line.id);
  const errorGroup = lineErrors.get(line.id);
  const errorMessage = errorGroup?.userErrors[0]?.message;
  const pendingClass = isPending ? "opacity-30" : "";

  const merchandise = line.merchandise;
  const image = merchandise?.image;
  const handle = merchandise?.product?.handle;
  const title = merchandise?.product?.title ?? merchandise?.title ?? "Product";
  const options = merchandise?.selectedOptions ?? [];

  return (
    <li className="flex gap-4 py-4">
      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-md bg-zinc-100 dark:bg-zinc-800">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image.url}
            alt={image.altText ?? title}
            width={image.width ?? 80}
            height={image.height ?? 80}
            className="h-full w-full object-cover"
          />
        ) : null}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex justify-between gap-2">
          {handle ? (
            <Link href={`/products/${handle}`} className="text-sm font-medium hover:underline">
              {title}
            </Link>
          ) : (
            <span className="text-sm font-medium">{title}</span>
          )}
          <span className={`text-sm font-medium ${pendingClass}`}>
            {formatPrice(line.cost.totalAmount)}
          </span>
        </div>

        {options.length > 0 ? (
          <p className="text-xs text-zinc-500">
            {options.map((o) => `${o.name}: ${o.value}`).join(" · ")}
          </p>
        ) : null}

        <form {...formProps()} className="mt-1 flex items-center gap-2">
          <button {...register("set")} className="hidden" aria-hidden="true" tabIndex={-1} />
          <input type="hidden" {...register("lineId", { value: line.id })} />
          <div className="flex items-center rounded-md border border-zinc-300 dark:border-zinc-700">
            <button
              type="submit"
              {...register("decrease")}
              aria-label="Decrease quantity"
              className="px-2 py-1 text-sm"
            >
              −
            </button>
            <input
              {...register("quantity", { value: line.quantity, interactive: true })}
              aria-label="Quantity"
              aria-invalid={errorMessage ? true : undefined}
              className={`w-10 border-x border-zinc-300 bg-transparent py-1 text-center text-sm dark:border-zinc-700 ${pendingClass}`}
            />
            <button
              type="submit"
              {...register("increase")}
              aria-label="Increase quantity"
              className="px-2 py-1 text-sm"
            >
              +
            </button>
          </div>
          <button
            type="submit"
            {...register("remove")}
            className="text-xs text-zinc-500 underline underline-offset-2 hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            Remove
          </button>
        </form>

        {errorMessage ? (
          <p role="alert" className="text-xs text-red-600">
            {errorMessage}
          </p>
        ) : null}
      </div>
    </li>
  );
}
