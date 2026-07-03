import "server-only";

// Customer Account API version. The GraphQL endpoint discovered from the shop
// already targets the latest stable version; this constant is only used for
// documentation / explicit-version construction if ever needed.
export const CUSTOMER_ACCOUNT_API_VERSION = "2026-04";

// Sent on every server-to-Shopify request. The token endpoint returns 403
// ("You do not have permission to access this website") when no user-agent is
// present, so this must always be set on outbound fetches.
export const OUTBOUND_USER_AGENT = "snc-hydrogen-storefront";

// OAuth scopes for a full customer-account session.
export const CUSTOMER_ACCOUNT_SCOPE = "openid email customer-account-api:full";

export type CustomerAccountConfig = {
  clientId: string;
  clientSecret: string;
  sessionSecret: string;
  storeDomain: string;
};

// True once every credential the Customer Account flow needs is present. Used
// to render a setup notice instead of throwing before .env.local is filled in.
export function isCustomerAccountConfigured(): boolean {
  return Boolean(
    process.env.PUBLIC_STORE_DOMAIN &&
      process.env.CUSTOMER_ACCOUNT_API_CLIENT_ID &&
      process.env.CUSTOMER_ACCOUNT_API_CLIENT_SECRET &&
      process.env.CUSTOMER_ACCOUNT_SESSION_SECRET,
  );
}

// Reads and validates the server-only Customer Account credentials. Throws when
// misconfigured, so guard with `isCustomerAccountConfigured()` in code paths
// that should degrade gracefully (e.g. rendering a page).
export function getCustomerAccountConfig(): CustomerAccountConfig {
  const clientId = process.env.CUSTOMER_ACCOUNT_API_CLIENT_ID;
  const clientSecret = process.env.CUSTOMER_ACCOUNT_API_CLIENT_SECRET;
  const sessionSecret = process.env.CUSTOMER_ACCOUNT_SESSION_SECRET;
  const storeDomain = process.env.PUBLIC_STORE_DOMAIN;

  if (!clientId || !clientSecret || !sessionSecret || !storeDomain) {
    throw new Error(
      "Customer Account API is not configured. Set PUBLIC_STORE_DOMAIN, " +
        "CUSTOMER_ACCOUNT_API_CLIENT_ID, CUSTOMER_ACCOUNT_API_CLIENT_SECRET, " +
        "and CUSTOMER_ACCOUNT_SESSION_SECRET in your environment.",
    );
  }

  return { clientId, clientSecret, sessionSecret, storeDomain };
}
