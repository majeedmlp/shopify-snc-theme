import "server-only";

import {
  createStorefrontClient,
  createStorefrontRequestContext,
} from "@shopify/hydrogen";
import { headers } from "next/headers";
import { cache } from "react";

import { getBuyerIp } from "./buyer-ip";
import { I18N } from "./i18n";

// Request-scoped private Storefront client. `cache()` dedupes it across a
// single server request so one request never builds more than one client.
// Reading headers() makes any route that calls this dynamic.
export const getStorefrontClient = cache(async () => {
  const requestHeaders = await headers();
  const requestContext = createStorefrontRequestContext({
    headers: requestHeaders,
  });
  const buyerIp = getBuyerIp(requestHeaders);

  return createStorefrontClient({
    type: "private",
    config: {
      storeDomain: process.env.PUBLIC_STORE_DOMAIN!,
      privateStorefrontToken: process.env.PRIVATE_STOREFRONT_API_TOKEN!,
      buyerIp,
      requestContext,
      i18n: I18N,
    },
  });
});
