import "server-only";

import { gql, type ShopAnalytics } from "@shopify/hydrogen";
import { cache } from "react";

import { CURRENCY, LANGUAGE } from "./i18n";
import { getStorefrontClient } from "./storefront";

const SHOP_ANALYTICS_QUERY = gql(`
  query ShopAnalytics {
    shop { id }
  }
`);

// Resolves the safe, serializable ShopAnalytics object on the server so it can
// be handed to the client analytics singleton. Cached per request.
export const getAnalyticsShop = cache(async (): Promise<ShopAnalytics> => {
  const storefront = await getStorefrontClient();
  const { data } = await storefront.graphql(SHOP_ANALYTICS_QUERY);

  return {
    shopId: data?.shop?.id ?? "",
    acceptedLanguage: LANGUAGE,
    currency: CURRENCY,
    hydrogenSubchannelId: process.env.PUBLIC_STOREFRONT_ID ?? "0",
  };
});
