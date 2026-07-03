// One-off OAuth helper: exchange a dev-dashboard app's client id/secret for an
// offline Admin API access token for this store, then save it to .env.local.
//
// Run with:  npm run store:connect
//
// This runs the standard Shopify authorization-code flow:
//   1. Start a local callback server (http://localhost:<port>/callback).
//   2. Open the store's OAuth consent screen for the requested scopes.
//   3. Receive the `code`, exchange it for an offline access token.
//   4. Write SHOPIFY_ADMIN_API_ACCESS_TOKEN into .env.local.
//
// Prerequisite: in the app's dev dashboard config, add the exact redirect URL
// printed below to the "Allowed redirection URL(s)".
//
// Developer maintenance tooling only — NOT the storefront, NOT a Shopify app.
// See ./AGENTS.md.

import { spawn } from "node:child_process";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { createServer } from "node:http";

import { loadEnv, upsertEnvLocal } from "./env.mjs";

loadEnv();

// Scopes required by the provisioning scripts (see setup-mega-menu.mjs / README).
// write_files is needed so the seed can upload feature-card images by URL.
const SCOPES = [
  "write_metaobject_definitions",
  "write_metaobjects",
  "write_products",
  "write_files",
  "write_online_store_navigation",
];

const shop = process.env.PUBLIC_STORE_DOMAIN;
const clientId = process.env.STORE_SETUP_CLIENT_ID;
const clientSecret = process.env.STORE_SETUP_CLIENT_SECRET;
const port = Number(process.env.STORE_SETUP_CALLBACK_PORT || 3456);
const redirectUri = `http://localhost:${port}/callback`;

function assertConfig() {
  const missing = [];
  if (!shop) missing.push("PUBLIC_STORE_DOMAIN");
  if (!clientId) missing.push("STORE_SETUP_CLIENT_ID");
  if (!clientSecret) missing.push("STORE_SETUP_CLIENT_SECRET");
  if (missing.length) {
    throw new Error(
      `Missing env var(s): ${missing.join(", ")}. Add them to .env.local ` +
        "(see scripts/store-setup/README.md).",
    );
  }
}

function openBrowser(url) {
  const command =
    process.platform === "darwin"
      ? "open"
      : process.platform === "win32"
        ? "cmd"
        : "xdg-open";
  const args = process.platform === "win32" ? ["/c", "start", "", url] : [url];
  try {
    spawn(command, args, { stdio: "ignore", detached: true }).unref();
  } catch {
    // Non-fatal: the URL is also printed for manual opening.
  }
}

// Best-effort HMAC check per Shopify's spec (non-fatal; `state` is the primary
// CSRF guard here since we generated it for this single run).
function hmacValid(params) {
  const received = params.get("hmac");
  if (!received) return false;
  const message = [...params.entries()]
    .filter(([key]) => key !== "hmac" && key !== "signature")
    .map(([key, value]) => [key, value])
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([key, value]) => `${key}=${value}`)
    .join("&");
  const digest = createHmac("sha256", clientSecret).update(message).digest("hex");
  try {
    return timingSafeEqual(Buffer.from(digest), Buffer.from(received));
  } catch {
    return false;
  }
}

async function exchangeToken(code) {
  const response = await fetch(`https://${shop}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ client_id: clientId, client_secret: clientSecret, code }),
  });
  const body = await response.json().catch(() => null);
  if (!response.ok || !body?.access_token) {
    throw new Error(
      `Token exchange failed (HTTP ${response.status}): ${JSON.stringify(body ?? {}, null, 2)}`,
    );
  }
  return body; // { access_token, scope }
}

function main() {
  assertConfig();

  const state = randomBytes(16).toString("hex");
  const authorizeUrl =
    `https://${shop}/admin/oauth/authorize?` +
    new URLSearchParams({
      client_id: clientId,
      scope: SCOPES.join(","),
      redirect_uri: redirectUri,
      state,
    }).toString();

  return new Promise((resolvePromise, rejectPromise) => {
    const server = createServer(async (req, res) => {
      const url = new URL(req.url, `http://localhost:${port}`);
      if (url.pathname !== "/callback") {
        res.writeHead(404).end("Not found");
        return;
      }

      const params = url.searchParams;
      const finish = (statusCode, html) => {
        res.writeHead(statusCode, { "Content-Type": "text/html" }).end(html);
      };

      try {
        if (params.get("state") !== state) {
          finish(400, "<h1>State mismatch</h1><p>You can close this tab and retry.</p>");
          throw new Error("OAuth state mismatch — aborting.");
        }
        if (!hmacValid(params)) {
          console.warn("  ! HMAC check did not match (continuing; state verified).");
        }
        const code = params.get("code");
        if (!code) {
          finish(400, "<h1>No authorization code</h1>");
          throw new Error("No `code` returned from Shopify.");
        }

        const token = await exchangeToken(code);
        upsertEnvLocal("SHOPIFY_ADMIN_API_ACCESS_TOKEN", token.access_token);

        finish(
          200,
          "<h1>Store connected</h1><p>Access token saved to .env.local. " +
            "You can close this tab and run <code>npm run store:setup</code>.</p>",
        );
        console.log("\n  + access token saved to .env.local (SHOPIFY_ADMIN_API_ACCESS_TOKEN)");
        console.log(`  + granted scopes: ${token.scope}`);
        server.close(() => resolvePromise());
      } catch (error) {
        server.close(() => rejectPromise(error));
      }
    });

    server.listen(port, () => {
      console.log(`Connecting ${shop} via OAuth (offline token).\n`);
      console.log("If you haven't yet, add this to the app's Allowed redirection URL(s):");
      console.log(`  ${redirectUri}\n`);
      console.log("Opening the consent screen (or paste this URL in your browser):");
      console.log(`  ${authorizeUrl}\n`);
      openBrowser(authorizeUrl);
      console.log("Waiting for you to approve the install…");
    });
  });
}

main().catch((error) => {
  console.error("\nConnect failed:\n", error.message ?? error);
  process.exitCode = 1;
});
