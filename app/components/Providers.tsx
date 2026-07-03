"use client";

import type { ShopAnalytics } from "@shopify/hydrogen";
import { Suspense, useEffect } from "react";

import { CartProvider, useCart } from "../lib/cart";
import { configureAnalytics, getAnalytics } from "../lib/analytics";
import { AnalyticsTracker } from "./AnalyticsTracker";

type CartInitialData = React.ComponentProps<typeof CartProvider>["initialData"];

// Reports cart state to the analytics bus whenever it changes. The bus dedupes
// on cart.updatedAt, so extra calls are cheap.
function CartAnalytics() {
  const cart = useCart((state) => state.data);

  useEffect(() => {
    if (!cart?.updatedAt) return;
    getAnalytics()?.updateCart(cart as never);
  }, [cart]);

  return null;
}

export function Providers({
  children,
  shop,
  initialCart,
}: {
  children: React.ReactNode;
  shop: ShopAnalytics;
  initialCart: CartInitialData;
}) {
  useEffect(() => {
    configureAnalytics(shop);
  }, [shop]);

  return (
    <CartProvider initialData={initialCart}>
      <Suspense fallback={null}>
        <AnalyticsTracker shop={shop} />
      </Suspense>
      <CartAnalytics />
      {children}
    </CartProvider>
  );
}
