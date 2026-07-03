import { NextResponse, type NextRequest } from "next/server";

import {
  getCustomerAccountConfig,
  isCustomerAccountConfigured,
} from "@/app/lib/customer-account/config";
import { getOpenIdConfig } from "@/app/lib/customer-account/discovery";
import { getAppOrigin, sanitizeReturnTo } from "@/app/lib/customer-account/http";
import { refreshAccessToken } from "@/app/lib/customer-account/oauth";
import {
  encodeSessionCookies,
  readCustomerSession,
  sessionClearCookieNames,
  sessionCookieOptions,
  type CustomerSession,
} from "@/app/lib/customer-account/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Renews an expired access token using the stored refresh token, then returns
// the customer to `return_to`. Server Components can't write cookies during
// render, so pages redirect here when their token is stale. On failure the
// session is cleared and the customer is sent to login.
export async function GET(request: NextRequest) {
  const origin = getAppOrigin(request);

  if (!isCustomerAccountConfigured()) {
    return NextResponse.redirect(`${origin}/account`);
  }

  const returnTo = sanitizeReturnTo(
    request.nextUrl.searchParams.get("return_to"),
  );
  const session = await readCustomerSession();

  if (!session?.refreshToken) {
    return NextResponse.redirect(
      `${origin}/account/login?return_to=${encodeURIComponent(returnTo)}`,
    );
  }

  const clearSession = (response: NextResponse) => {
    for (const name of sessionClearCookieNames()) response.cookies.delete(name);
    return response;
  };

  const { clientId, clientSecret, storeDomain } = getCustomerAccountConfig();

  try {
    const oidc = await getOpenIdConfig(storeDomain);
    const tokens = await refreshAccessToken({
      tokenEndpoint: oidc.token_endpoint,
      clientId,
      clientSecret,
      refreshToken: session.refreshToken,
    });

    const next: CustomerSession = {
      accessToken: tokens.access_token,
      // Shopify may rotate the refresh token; fall back to the existing one.
      refreshToken: tokens.refresh_token ?? session.refreshToken,
      // refresh_token grants don't return a new id_token; keep the existing one
      // so logout still has an id_token_hint.
      idToken: tokens.id_token ?? session.idToken,
      expiresAt: Date.now() + tokens.expires_in * 1000,
    };

    const response = NextResponse.redirect(`${origin}${returnTo}`);
    clearSession(response);
    for (const cookie of await encodeSessionCookies(next)) {
      response.cookies.set(cookie.name, cookie.value, sessionCookieOptions());
    }
    return response;
  } catch (error) {
    console.error("[customer-account] token refresh failed", error);
    return clearSession(NextResponse.redirect(`${origin}/account/login`));
  }
}
