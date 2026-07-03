import { NextResponse, type NextRequest } from "next/server";

import {
  getCustomerAccountConfig,
  isCustomerAccountConfigured,
} from "@/app/lib/customer-account/config";
import { getOpenIdConfig } from "@/app/lib/customer-account/discovery";
import { getAppOrigin } from "@/app/lib/customer-account/http";
import { buildLogoutUrl } from "@/app/lib/customer-account/oauth";
import {
  readCustomerSession,
  sessionClearCookieNames,
} from "@/app/lib/customer-account/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Clears the local session and, when possible, ends the Customer Accounts
// session on Shopify via the discovered end_session_endpoint. `post_logout_
// redirect_uri` must be registered as a Logout URI in the Customer Account API
// settings.
async function handleLogout(request: NextRequest): Promise<NextResponse> {
  const origin = getAppOrigin(request);
  let redirectTarget = `${origin}/`;

  if (isCustomerAccountConfigured()) {
    const session = await readCustomerSession();
    if (session?.idToken) {
      try {
        const { storeDomain } = getCustomerAccountConfig();
        const oidc = await getOpenIdConfig(storeDomain);
        redirectTarget = buildLogoutUrl({
          endSessionEndpoint: oidc.end_session_endpoint,
          idTokenHint: session.idToken,
          postLogoutRedirectUri: `${origin}/`,
        });
      } catch (error) {
        console.error("[customer-account] building logout url failed", error);
      }
    }
  }

  const response = NextResponse.redirect(redirectTarget);
  for (const name of sessionClearCookieNames()) response.cookies.delete(name);
  return response;
}

export function GET(request: NextRequest) {
  return handleLogout(request);
}

export function POST(request: NextRequest) {
  return handleLogout(request);
}
