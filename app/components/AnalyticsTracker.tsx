"use client";

import type { ShopAnalytics } from "@shopify/hydrogen";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";

import { AnalyticsEvent, configureAnalytics, getAnalytics } from "../lib/analytics";

// Publishes page_viewed on every route/search-param change.
export function AnalyticsTracker({ shop }: { shop: ShopAnalytics }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const key = `${pathname}?${searchParams?.toString() ?? ""}`;

  useEffect(() => {
    configureAnalytics(shop);
    const bus = getAnalytics();
    if (!bus) return;
    bus.publish(AnalyticsEvent.PAGE_VIEWED, {
      url: window.location.href,
      shop,
    });
  }, [key, shop]);

  return null;
}
