"use client";

import type { ShopAnalytics } from "@shopify/hydrogen";
import { useEffect } from "react";

import { AnalyticsEvent, configureAnalytics, getAnalytics } from "../lib/analytics";

type Props = {
  shop: ShopAnalytics;
  collection: { id: string; handle: string };
};

export function CollectionViewedTracker({ collection, shop }: Props) {
  useEffect(() => {
    configureAnalytics(shop);
    const bus = getAnalytics();
    if (!bus) return;
    bus.publish(AnalyticsEvent.COLLECTION_VIEWED, {
      collection: { id: collection.id, handle: collection.handle },
      url: window.location.href,
      shop,
    });
  }, [collection.handle, collection.id, shop]);

  return null;
}
