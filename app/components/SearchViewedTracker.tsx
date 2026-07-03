"use client";

import type { ShopAnalytics } from "@shopify/hydrogen";
import { useEffect } from "react";

import { AnalyticsEvent, configureAnalytics, getAnalytics } from "../lib/analytics";

export function SearchViewedTracker({
  searchTerm,
  shop,
}: {
  searchTerm: string;
  shop: ShopAnalytics;
}) {
  useEffect(() => {
    configureAnalytics(shop);
    const bus = getAnalytics();
    if (!bus) return;
    bus.publish(AnalyticsEvent.SEARCH_VIEWED, {
      searchTerm,
      url: window.location.href,
      shop,
    });
  }, [searchTerm, shop]);

  return null;
}
