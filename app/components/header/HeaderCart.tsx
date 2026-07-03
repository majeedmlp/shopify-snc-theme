"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

import { useCart } from "../../lib/cart";
import { CART_DRAWER_ID, openCartDrawer } from "../../lib/cart-drawer";
import { BagIcon } from "./icons";

const noopSubscribe = () => () => {};

function useHasHydrated() {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

function CartCount() {
  const totalQuantity = useCart((state) => state.data.totalQuantity);
  if (!totalQuantity) return null;
  const label = totalQuantity > 99 ? "99+" : String(totalQuantity);
  return (
    <span className="absolute -right-1.5 -top-1.5 flex min-w-4 items-center justify-center rounded-full bg-foreground px-1 text-[10px] font-medium leading-4 text-background">
      {label}
    </span>
  );
}

export function HeaderCart({
  className = "p-1 text-zinc-700 transition-colors hover:text-foreground",
}: {
  className?: string;
}) {
  const hasHydrated = useHasHydrated();

  const inner = (
    <span className="relative inline-flex">
      <BagIcon />
      {hasHydrated ? <CartCount /> : null}
    </span>
  );

  if (!hasHydrated) {
    return (
      <Link href="/cart" aria-label="Cart" className={className}>
        {inner}
      </Link>
    );
  }

  return (
    <button
      type="button"
      aria-controls={CART_DRAWER_ID}
      aria-haspopup="dialog"
      aria-label="Open cart"
      onClick={openCartDrawer}
      className={className}
    >
      {inner}
    </button>
  );
}
