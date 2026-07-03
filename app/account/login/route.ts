import { NextResponse, type NextRequest } from "next/server";

import {
  getCustomerAccountConfig,
  isCustomerAccountConfigured,
} from "@/app/lib/customer-account/config";
import { getOpenIdConfig } from "@/app/lib/customer-account/discovery";
import { getAppOrigin, sanitizeReturnTo } from "@/app/lib/customer-account/http";
import {
  buildAuthorizationUrl,
  createPkcePair,
  randomUrlToken,
} from "@/app/lib/customer-account/oauth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OAUTH_COOKIE_MAX_AGE_SECONDS = 600;

// Starts the OAuth 2.0 authorization code flow: generates CSRF/replay/PKCE
// material, stashes it in short-lived cookies, and redirects the customer to
// Shopify's hosted login page.
export async function GET(request: NextRequest) {
  const origin = getAppOrigin(request);

  if (!isCustomerAccountConfigured()) {
    return NextResponse.redirect(`${origin}/account`);
  }

  const { clientId, storeDomain } = getCustomerAccountConfig();
  const oidc = await getOpenIdConfig(storeDomain);

  const state = randomUrlToken();
  const nonce = randomUrlToken();
  const { verifier, challenge } = await createPkcePair();
  const returnTo = sanitizeReturnTo(
    request.nextUrl.searchParams.get("return_to"),
  );

  const authorizationUrl = buildAuthorizationUrl({
    authorizationEndpoint: oidc.authorization_endpoint,
    clientId,
    redirectUri: `${origin}/account/authorize`,
    state,
    nonce,
    codeChallenge: challenge,
  });

  const response = NextResponse.redirect(authorizationUrl);
  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: OAUTH_COOKIE_MAX_AGE_SECONDS,
  };
  response.cookies.set("ca_oauth_state", state, cookieOptions);
  response.cookies.set("ca_oauth_nonce", nonce, cookieOptions);
  response.cookies.set("ca_oauth_verifier", verifier, cookieOptions);
  response.cookies.set("ca_oauth_return_to", returnTo, cookieOptions);
  return response;
}
