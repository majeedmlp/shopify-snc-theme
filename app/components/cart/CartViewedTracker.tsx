"use client";

import { useEffect } from "react";

import { useCart } from "../../lib/cart";
import { AnalyticsEvent, getAnalytics, getAnalyticsShop } from "../../lib/analytics";

export function CartViewedTracker() {
  const cart = useCart((state) => state.data);
  const cartId = cart?.id ?? null;

  useEffect(() => {
    const bus = getAnalytics();
    const shop = getAnalyticsShop();
    if (!bus || !shop) return;
    bus.publish(AnalyticsEvent.CART_VIEWED, {
      cart: cart?.updatedAt ? (cart as never) : null,
      prevCart: null,
      url: window.location.href,
      shop,
    });
    // Only re-publish when the cart identity changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartId]);

  return null;
}
