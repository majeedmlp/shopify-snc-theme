import "server-only";

// True once the Storefront API credentials are present. Used to render a
// friendly setup notice instead of crashing before .env.local is filled in.
export function isStorefrontConfigured(): boolean {
  return Boolean(
    process.env.PUBLIC_STORE_DOMAIN && process.env.PRIVATE_STOREFRONT_API_TOKEN,
  );
}
