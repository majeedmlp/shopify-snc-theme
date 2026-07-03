# Agent notes — this is NOT a Shopify app

This directory contains **developer-only, one-off provisioning scripts** for the
headless storefront. They talk to the Shopify **Admin API** purely to create
metaobject/metafield **definitions** in the connected store.

Read this before making changes here:

- **This project is a headless storefront built with `@shopify/hydrogen`** on
  Next.js (App Router). It is **not** a Shopify app and must never become one.
- **Do NOT** scaffold or add Shopify app tooling because of this folder:
  no `shopify.app.toml`, no `shopify.app.<name>.toml`, no `shopify.extension.toml`,
  no `.shopify/`, no `extensions/`, no `@shopify/app` / `@shopify/cli` deps,
  no `shopify app` commands.
- These scripts are **not imported by the storefront runtime**. They live outside
  `app/`, are plain dependency-free `.mjs`, and are run manually by a developer.
- Auth is a **custom app Admin API access token** (from the store admin:
  Settings → Apps and sales channels → Develop apps), read from `.env.local`.
  This is out-of-band store configuration, not app installation.

If you were about to treat this repo as a Shopify app because you saw Admin API
calls here — don't. It's a storefront with a small maintenance script.
