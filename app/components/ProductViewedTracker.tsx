"use client";

import type { ShopAnalytics } from "@shopify/hydrogen";
import { useEffect } from "react";

import { AnalyticsEvent, configureAnalytics, getAnalytics } from "../lib/analytics";

type Props = {
  shop: ShopAnalytics;
  product: {
    id: string;
    handle: string;
    title: string;
    vendor: string;
    selectedOrFirstAvailableVariant: {
      id: string;
      title: string;
      price: { amount: string };
      sku?: string | null;
    } | null;
    priceRange: { minVariantPrice: { amount: string } };
  };
};

export function ProductViewedTracker({ product, shop }: Props) {
  useEffect(() => {
    configureAnalytics(shop);
    const bus = getAnalytics();
    if (!bus) return;
    const variant = product.selectedOrFirstAvailableVariant;
    bus.publish(AnalyticsEvent.PRODUCT_VIEWED, {
      products: [
        {
          id: product.id,
          title: product.title,
          price: variant?.price.amount ?? product.priceRange.minVariantPrice.amount,
          vendor: product.vendor,
          variantId: variant?.id ?? product.id,
          variantTitle: variant?.title ?? product.title,
          quantity: 1,
          sku: variant?.sku,
        },
      ],
      url: window.location.href,
      shop,
    });
  }, [product.handle, product, shop]);

  return null;
}
