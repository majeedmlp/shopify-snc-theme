import { NextResponse, type NextRequest } from "next/server";

import {
  getCustomerAccountConfig,
  isCustomerAccountConfigured,
} from "@/app/lib/customer-account/config";
import { getOpenIdConfig } from "@/app/lib/customer-account/discovery";
import { getAppOrigin, sanitizeReturnTo } from "@/app/lib/customer-account/http";
import {
  decodeJwtPayload,
  exchangeCodeForTokens,
} from "@/app/lib/customer-account/oauth";
import {
  encodeSessionCookies,
  sessionClearCookieNames,
  sessionCookieOptions,
  type CustomerSession,
} from "@/app/lib/customer-account/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OAUTH_COOKIES = [
  "ca_oauth_state",
  "ca_oauth_nonce",
  "ca_oauth_verifier",
  "ca_oauth_return_to",
] as const;

function clearOAuthCookies(response: NextResponse): void {
  for (const name of OAUTH_COOKIES) response.cookies.delete(name);
}

// OAuth callback / redirect URI. Validates the returned `state`, exchanges the
// authorization code for tokens, verifies the id_token `nonce`, and persists
// the encrypted session before returning the customer to their destination.
export async function GET(request: NextRequest) {
  const origin = getAppOrigin(request);

  if (!isCustomerAccountConfigured()) {
    return NextResponse.redirect(`${origin}/account`);
  }

  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  const returnedState = params.get("state");

  const expectedState = request.cookies.get("ca_oauth_state")?.value;
  const nonce = request.cookies.get("ca_oauth_nonce")?.value;
  const verifier = request.cookies.get("ca_oauth_verifier")?.value;
  const returnTo = sanitizeReturnTo(
    request.cookies.get("ca_oauth_return_to")?.value,
  );

  const loginError = (reason: string) => {
    const response = NextResponse.redirect(
      `${origin}/account/login?error=${reason}`,
    );
    clearOAuthCookies(response);
    return response;
  };

  if (
    !code ||
    !returnedState ||
    !expectedState ||
    returnedState !== expectedState ||
    !verifier
  ) {
    return loginError("invalid_state");
  }

  const { clientId, clientSecret, storeDomain } = getCustomerAccountConfig();

  let tokens;
  try {
    const oidc = await getOpenIdConfig(storeDomain);
    tokens = await exchangeCodeForTokens({
      tokenEndpoint: oidc.token_endpoint,
      clientId,
      clientSecret,
      redirectUri: `${origin}/account/authorize`,
      code,
      codeVerifier: verifier,
    });
  } catch (error) {
    console.error("[customer-account] token exchange failed", error);
    return loginError("token_exchange");
  }

  // Replay protection: the id_token must echo the nonce we sent.
  if (nonce && tokens.id_token) {
    const payload = decodeJwtPayload(tokens.id_token);
    if (payload?.nonce && payload.nonce !== nonce) {
      return loginError("invalid_nonce");
    }
  }

  const session: CustomerSession = {
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
    idToken: tokens.id_token ?? "",
    expiresAt: Date.now() + tokens.expires_in * 1000,
  };

  const response = NextResponse.redirect(`${origin}${returnTo}`);
  clearOAuthCookies(response);
  for (const name of sessionClearCookieNames()) response.cookies.delete(name);
  for (const cookie of await encodeSessionCookies(session)) {
    response.cookies.set(cookie.name, cookie.value, sessionCookieOptions());
  }
  return response;
}
