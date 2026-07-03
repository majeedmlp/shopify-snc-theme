// Standalone Admin API client for one-off store provisioning scripts.
//
// IMPORTANT: This file is NOT part of the Next.js storefront runtime. It is a
// developer-only maintenance utility. It is intentionally dependency-free
// (plain fetch, .mjs) and lives outside `app/` so it is never bundled by Next
// and never imported by storefront code. See ./AGENTS.md before editing.

import { loadEnv } from "./env.mjs";

loadEnv();

const STORE_DOMAIN = process.env.PUBLIC_STORE_DOMAIN;
const ACCESS_TOKEN = process.env.SHOPIFY_ADMIN_API_ACCESS_TOKEN;
const API_VERSION = process.env.SHOPIFY_ADMIN_API_VERSION || "2026-04";

export function assertCredentials() {
  const missing = [];
  if (!STORE_DOMAIN) missing.push("PUBLIC_STORE_DOMAIN");
  if (!ACCESS_TOKEN) missing.push("SHOPIFY_ADMIN_API_ACCESS_TOKEN");
  if (missing.length) {
    throw new Error(
      `Missing env var(s): ${missing.join(", ")}. Add them to .env.local ` +
        `(see scripts/store-setup/README.md).`,
    );
  }
}

export async function adminGraphql(query, variables = {}) {
  assertCredentials();

  const endpoint = `https://${STORE_DOMAIN}/admin/api/${API_VERSION}/graphql.json`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Access-Token": ACCESS_TOKEN,
    },
    body: JSON.stringify({ query, variables }),
  });

  const body = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      `Admin API HTTP ${response.status} ${response.statusText}: ` +
        JSON.stringify(body ?? {}, null, 2),
    );
  }
  if (body?.errors) {
    throw new Error(`Admin API GraphQL errors: ${JSON.stringify(body.errors, null, 2)}`);
  }
  return body.data;
}

export const ADMIN_CONTEXT = { STORE_DOMAIN, API_VERSION };
