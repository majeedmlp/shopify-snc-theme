"use client";

import { useCart, useCartForm } from "../../lib/cart";

export function CartDiscounts() {
  const { formProps, register } = useCartForm();
  const discountCodes = useCart((state) => state.data.discountCodes);
  const pending = useCart((state) => state.pending.discountCodes);
  const errors = useCart((state) => state.errors.discountCodes);

  return (
    <div className="space-y-2">
      {discountCodes.length > 0 ? (
        <ul className="space-y-1">
          {discountCodes.map((discount) => {
            const isPending = pending.has(discount.code);
            const errorMessage = errors.get(discount.code)?.userErrors[0]?.message;
            return (
              <li key={discount.code} className="space-y-1">
                <form
                  {...formProps()}
                  className={`flex items-center justify-between gap-2 text-sm ${
                    isPending ? "opacity-30" : ""
                  }`}
                >
                  <input type="hidden" {...register("discountCode", { value: discount.code })} />
                  <span>
                    {discount.code}
                    {discount.applicable ? "" : " (not applicable)"}
                  </span>
                  <button type="submit" {...register("discount-remove")} className="text-xs underline">
                    Remove
                  </button>
                </form>
                {errorMessage ? (
                  <p role="alert" className="text-xs text-red-600">
                    {errorMessage}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}

      <form {...formProps()} className="flex gap-2">
        <input
          {...register("discountCode", { defaultValue: "" })}
          placeholder="Discount code"
          className="min-w-0 flex-1 rounded-md border border-zinc-300 bg-transparent px-3 py-1.5 text-sm dark:border-zinc-700"
        />
        <button
          type="submit"
          {...register("discount-apply")}
          className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700"
        >
          Apply
        </button>
      </form>
    </div>
  );
}
