import {
  createStorefrontClient,
  createStorefrontRequestContext,
  handleShopifyRoutes,
} from "@shopify/hydrogen";
import { NextResponse, type NextRequest } from "next/server";

import { getBuyerIp } from "./app/lib/buyer-ip";
import { cartHandlers } from "./app/lib/cart-handlers";
import { I18N } from "./app/lib/i18n";

// Handles Hydrogen-owned routes before Next.js routing: the SFAPI proxy,
// /checkout, cart permalinks, AJAX cart URLs, and the registered cart handlers.
export async function proxy(request: NextRequest) {
  // Until Storefront API credentials are configured, skip Shopify routing so
  // the app can still render its setup notice instead of 500-ing every request.
  if (!process.env.PUBLIC_STORE_DOMAIN || !process.env.PRIVATE_STOREFRONT_API_TOKEN) {
    return NextResponse.next();
  }

  const requestContext = createStorefrontRequestContext(request);
  const buyerIp = getBuyerIp(request.headers);
  const storefrontClient = createStorefrontClient({
    type: "private",
    config: {
      storeDomain: process.env.PUBLIC_STORE_DOMAIN!,
      privateStorefrontToken: process.env.PRIVATE_STOREFRONT_API_TOKEN!,
      buyerIp,
      requestContext,
      i18n: I18N,
    },
  });

  const shopifyRoute = await handleShopifyRoutes({
    request,
    storefrontClient,
    handlers: [cartHandlers],
  });
  if (shopifyRoute) return shopifyRoute;

  const requestHeaders = requestContext.getForwardedRequestHeaders();
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  requestContext.applyResponseHeaders(response.headers);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|_next/data|favicon.ico).*)"],
};
