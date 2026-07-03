"use client";

import { useCallback } from "react";

import { CART_DRAWER_ID, closeCartDrawer } from "../../lib/cart-drawer";
import { CartContents } from "./CartContents";

export function CartDrawer() {
  // Set `closedby` imperatively so backdrop light-dismiss works where supported
  // without fighting the React attribute types.
  const dialogRef = useCallback((node: HTMLDialogElement | null) => {
    node?.setAttribute("closedby", "any");
  }, []);

  return (
    <dialog id={CART_DRAWER_ID} ref={dialogRef} aria-labelledby="cart-drawer-title">
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
          <h2 id="cart-drawer-title" className="text-lg font-semibold">
            Cart
          </h2>
          <button
            type="button"
            aria-label="Close cart"
            onClick={closeCartDrawer}
            className="rounded-full p-1 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            ✕
          </button>
        </div>
        <div className="flex-1 overflow-hidden">
          <CartContents variant="drawer" />
        </div>
      </div>
    </dialog>
  );
}
