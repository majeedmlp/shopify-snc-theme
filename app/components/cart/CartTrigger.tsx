"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

import { useCart } from "../../lib/cart";
import { CART_DRAWER_ID, openCartDrawer } from "../../lib/cart-drawer";

const noopSubscribe = () => () => {};

// Hydration-safe flag: false during SSR, true once running on the client.
function useHasHydrated() {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

function CartBadge() {
  const totalQuantity = useCart((state) => state.data.totalQuantity);
  if (!totalQuantity) return null;
  const label = totalQuantity > 99 ? "99+" : String(totalQuantity);
  return (
    <span className="absolute -right-2 -top-2 flex min-w-5 items-center justify-center rounded-full bg-foreground px-1 text-[11px] font-medium text-background">
      {label}
    </span>
  );
}

export function CartTrigger() {
  const hasHydrated = useHasHydrated();

  const content = (
    <span className="relative inline-flex items-center">
      <span aria-hidden="true">🛒</span>
      <span className="ml-2 hidden sm:inline">Cart</span>
      {hasHydrated ? <CartBadge /> : null}
    </span>
  );

  if (!hasHydrated) {
    return (
      <Link href="/cart" className="relative inline-flex items-center text-sm font-medium">
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      aria-controls={CART_DRAWER_ID}
      aria-haspopup="dialog"
      onClick={openCartDrawer}
      className="relative inline-flex items-center text-sm font-medium"
    >
      {content}
    </button>
  );
}
