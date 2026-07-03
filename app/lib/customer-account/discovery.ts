import "server-only";

import { OUTBOUND_USER_AGENT } from "./config";

// OpenID Connect discovery document. Shopify recommends discovering these URLs
// rather than hardcoding them so the integration keeps working as Shopify's
// infrastructure evolves and across custom customer-account domains.
export type OpenIdConfig = {
  authorization_endpoint: string;
  token_endpoint: string;
  end_session_endpoint: string;
  jwks_uri: string;
  issuer: string;
};

// Customer Account API discovery document. `graphql_api` already includes the
// current stable API version.
export type CustomerAccountApiConfig = {
  graphql_api: string;
  mcp_api: string;
};

const DISCOVERY_TTL_MS = 60 * 60 * 1000;

type CacheEntry = { at: number; value: unknown };
const cache = new Map<string, CacheEntry>();

async function discover<T>(key: string, url: string): Promise<T> {
  const cached = cache.get(key);
  if (cached && Date.now() - cached.at < DISCOVERY_TTL_MS) {
    return cached.value as T;
  }

  const response = await fetch(url, {
    headers: { "User-Agent": OUTBOUND_USER_AGENT },
    // Discovery is stable config; let the runtime cache it too.
    next: { revalidate: 3600 },
  });
  if (!response.ok) {
    throw new Error(`Customer Account discovery failed (${response.status}) for ${url}`);
  }

  const value = (await response.json()) as T;
  cache.set(key, { at: Date.now(), value });
  return value;
}

export function getOpenIdConfig(storeDomain: string): Promise<OpenIdConfig> {
  return discover<OpenIdConfig>(
    `openid:${storeDomain}`,
    `https://${storeDomain}/.well-known/openid-configuration`,
  );
}

export function getCustomerAccountApiConfig(
  storeDomain: string,
): Promise<CustomerAccountApiConfig> {
  return discover<CustomerAccountApiConfig>(
    `customer-account-api:${storeDomain}`,
    `https://${storeDomain}/.well-known/customer-account-api`,
  );
}
