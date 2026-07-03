import {
  createStorefrontAnalytics,
  AnalyticsEvent,
  type ShopAnalytics,
  type StorefrontAnalytics,
} from "@shopify/hydrogen";

export { AnalyticsEvent };

// One analytics bus per page lifetime, lazily created on the client. This
// module must not read env — the ShopAnalytics values are resolved on the
// server and passed into configureAnalytics().
let bus: StorefrontAnalytics | null = null;
let analyticsShop: ShopAnalytics | null = null;
let subscribed = false;

export function configureAnalytics(shop: ShopAnalytics) {
  analyticsShop = shop;
}

export function getAnalyticsShop(): ShopAnalytics | null {
  return analyticsShop;
}

export function getAnalytics(): StorefrontAnalytics | null {
  if (typeof window === "undefined") return null;
  if (!analyticsShop) return null;
  if (bus) return bus;

  bus = createStorefrontAnalytics({
    shop: analyticsShop,
    consent: {
      mode: "default-banner",
    },
    // Leave canTrack at its consent-aware default in production.
  });

  if (!subscribed && process.env.NODE_ENV === "development") {
    subscribed = true;
    for (const event of [
      AnalyticsEvent.PAGE_VIEWED,
      AnalyticsEvent.PRODUCT_VIEWED,
      AnalyticsEvent.COLLECTION_VIEWED,
      AnalyticsEvent.SEARCH_VIEWED,
      AnalyticsEvent.CART_VIEWED,
    ] as const) {
      bus.subscribe(event, (payload) => {
        console.log(`[analytics] ${event}`, payload);
      });
    }
  }

  return bus;
}
