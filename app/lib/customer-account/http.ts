import "server-only";

import type { NextRequest } from "next/server";

// Resolves the public origin of this app for building OAuth redirect/callback
// and post-logout URIs. These must exactly match values registered in the
// Customer Account API settings, so an explicit override is supported for
// deployments behind proxies or tunnels where the request host differs.
export function getAppOrigin(request: NextRequest): string {
  const override = process.env.CUSTOMER_ACCOUNT_APP_ORIGIN;
  if (override) return override.replace(/\/+$/, "");

  const proto =
    request.headers.get("x-forwarded-proto") ??
    request.nextUrl.protocol.replace(":", "");
  const host =
    request.headers.get("x-forwarded-host") ??
    request.headers.get("host") ??
    request.nextUrl.host;
  return `${proto}://${host}`;
}

// Restricts post-login redirects to same-app relative paths to avoid open
// redirects. `//evil.com` and absolute URLs fall back to the default.
export function sanitizeReturnTo(
  value: string | null | undefined,
  fallback = "/account",
): string {
  if (!value) return fallback;
  if (!value.startsWith("/") || value.startsWith("//")) return fallback;
  return value;
}
