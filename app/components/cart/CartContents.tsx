"use client";

import { useMemo, useState } from "react";

import { useCart } from "../../lib/cart";
import { formatPrice } from "../../lib/money";
import { CartDiscounts } from "./CartDiscounts";
import { CartLineItem } from "./CartLineItem";
import { CartNote } from "./CartNote";

function CartErrorBanner() {
  const errors = useCart((state) => state.errors);
  const lines = useCart((state) => state.data.lines.nodes);
  const [dismissedAt, setDismissedAt] = useState(0);

  const messages = useMemo(() => {
    const lineIds = new Set(lines.map((line) => line.id));
    const orphaned: string[] = [];
    errors.lines.forEach((group, lineId) => {
      if (!lineIds.has(lineId)) {
        for (const err of group.userErrors) orphaned.push(err.message);
      }
    });
    return [
      ...errors.network.map((entry) => entry.message),
      ...errors.cart.userErrors.map((err) => err.message),
      ...orphaned,
    ];
  }, [errors, lines]);

  if (messages.length === 0 || errors.lastUpdatedAt <= dismissedAt) return null;

  return (
    <div role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
      <div className="flex items-start justify-between gap-3">
        <ul className="space-y-1">
          {messages.map((message, index) => (
            <li key={index}>{message}</li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => setDismissedAt(errors.lastUpdatedAt)}
          aria-label="Dismiss errors"
          className="shrink-0 text-red-700/70 hover:text-red-700"
        >
          ✕
        </button>
      </div>
    </div>
  );
}

function CartTotals() {
  const cost = useCart((state) => state.data.cost);
  const pendingLines = useCart((state) => state.pending.lines);
  const pendingDiscounts = useCart((state) => state.pending.discountCodes);
  const isPending = pendingLines.size > 0 || pendingDiscounts.size > 0;
  const pendingClass = isPending ? "opacity-30" : "";

  return (
    <dl className="space-y-1 text-sm">
      <div className="flex justify-between">
        <dt className="text-zinc-500">Subtotal</dt>
        <dd className={pendingClass}>
          {cost?.subtotalAmount ? formatPrice(cost.subtotalAmount) : "—"}
        </dd>
      </div>
      <div className="flex justify-between font-medium">
        <dt>Total</dt>
        <dd className={pendingClass}>
          {cost?.totalAmount ? formatPrice(cost.totalAmount) : "—"}
        </dd>
      </div>
    </dl>
  );
}

export function CartContents({ variant }: { variant: "page" | "drawer" }) {
  const loading = useCart((state) => state.loading);
  const lines = useCart((state) => state.data.lines.nodes);
  const checkoutUrl = useCart((state) => state.data.checkoutUrl);

  if (loading) {
    return (
      <div className="space-y-4" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex gap-4">
            <div className="h-20 w-20 animate-pulse rounded-md bg-zinc-100 dark:bg-zinc-800" />
            <div className="flex-1 space-y-2 py-2">
              <div className="h-4 w-1/2 animate-pulse rounded bg-zinc-100 dark:bg-zinc-800" />
              <div className="h-4 w-1/4 animate-pulse rounded bg-zinc-100 dark:bg-zinc-800" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 py-12 text-center">
        <CartErrorBanner />
        <p className="text-zinc-500">Your cart is empty.</p>
      </div>
    );
  }

  return (
    <div className={variant === "drawer" ? "flex h-full flex-col" : "grid gap-8 md:grid-cols-[1fr_20rem]"}>
      <div className={variant === "drawer" ? "flex-1 overflow-y-auto px-4" : ""}>
        <CartErrorBanner />
        <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
          {lines.map((line) => (
            <CartLineItem key={line.id} line={line} />
          ))}
        </ul>
      </div>

      <div
        className={
          variant === "drawer"
            ? "space-y-4 border-t border-zinc-200 p-4 dark:border-zinc-800"
            : "h-max space-y-4 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800"
        }
      >
        <CartDiscounts />
        <CartNote />
        <CartTotals />
        {checkoutUrl ? (
          <a
            href={checkoutUrl}
            className="block w-full rounded-full bg-foreground px-5 py-3 text-center text-sm font-medium text-background transition-opacity hover:opacity-90"
          >
            Checkout
          </a>
        ) : null}
      </div>
    </div>
  );
}
