# Store setup scripts

One-off Admin API provisioning for this headless storefront. These scripts create
the custom-data **definitions** the mega menu relies on. They are developer
tooling only — not part of the Next.js app, not a Shopify app (see `AGENTS.md`).

## What `store:setup` creates

The mega menu uses **Option A (hybrid)**:

- The menu **tree** (L1 → L2 → L3, labels, links, order, `Sale` emphasis) lives in
  the store's native **Online Store → Navigation** menu (e.g. `main-menu`).
- **L3 thumbnails** reuse each linked collection's featured image, with an optional
  per-collection override metafield.
- **Feature cards** (the promo tiles) live in metaobjects, one entry per top-level
  nav item, joined by handle.

Running the script creates:

| Definition | Type | Purpose |
| --- | --- | --- |
| `mega_menu_card` | metaobject | A promo card: `title`, `subtitle`, `image`, `link_url` |
| `mega_menu` | metaobject | Per-L1 container with an ordered `feature_cards` list |
| `custom.menu_thumbnail` | collection metafield (`file_reference`) | Optional thumbnail override |

The script is **idempotent** — re-running skips anything that already exists.

## What `store:setup:home` creates

The home page hero is fully **metaobject-driven** (Shopify as CMS), mirroring the
mega-menu container + card pattern:

| Definition | Type | Purpose |
| --- | --- | --- |
| `home_slide` | metaobject | One full-screen slide: `title`, `subtitle`, `image`, `mobile_image`, `cta_label`, `cta_url`, `text_theme`, `text_align` |
| `home_hero` | metaobject | Singleton container (handle `main`) with an ordered `slides` list |

`store:seed:home` uploads demo imagery and creates a `home_hero` entry with
handle **`main`** — the handle the storefront reads. Re-running upserts by handle
(no duplicates). No new Admin scopes are required beyond the mega-menu ones
(`write_metaobject_definitions`, `write_metaobjects`, `write_files`).

## Prerequisites: create the provisioning app

Shopify apps are created in the **dev/Partner dashboard**, not from code. You get a
**client id** + **client secret** and exchange them (OAuth) for an Admin API token.

1. Dev dashboard → create an app for your store.
2. Grant these **Admin API access scopes**:
   - `write_metaobject_definitions` — create the `mega_menu` / `mega_menu_card` definitions
   - `write_metaobjects` — create the metaobject entries (feature cards)
   - `write_products` — the **collection** metafield definition + seed collections
     (collections are governed by the products scope)
   - `write_online_store_navigation` — create the navigation menu (`store:seed`)
   - `write_files` — upload feature-card images by URL (`store:seed`)
3. Add the OAuth callback to **Allowed redirection URL(s)**:
   `http://localhost:3456/callback` (or your `STORE_SETUP_CALLBACK_PORT`).

## Configure env

In `.env.local` (git-ignored — never commit):

```bash
PUBLIC_STORE_DOMAIN=your-shop.myshopify.com
STORE_SETUP_CLIENT_ID=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
STORE_SETUP_CLIENT_SECRET=shpss_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
# Optional, defaults to 2026-04 / 3456
# SHOPIFY_ADMIN_API_VERSION=2026-04
# STORE_SETUP_CALLBACK_PORT=3456
```

## Run

```bash
# 1. Exchange client id/secret for an offline Admin API token (saved to .env.local).
npm run store:connect

# 2. Create the definitions.
npm run store:setup

# 3. Seed demo content (collections + images, navigation menu, feature cards).
npm run store:seed

# 4. (Optional) Home hero: create definitions, then seed demo slides.
npm run store:setup:home
npm run store:seed:home
```

`store:connect` starts a local callback server, opens the store's consent screen,
and writes `SHOPIFY_ADMIN_API_ACCESS_TOKEN` back into `.env.local`.

`store:seed` creates a menu with handle **`snc-mega-menu`** (kept separate from the
store's default `main-menu`). The storefront reads this handle.

## After running

1. In **Online Store → Navigation**, build `main-menu` with your L1/L2/L3 items
   (link L1 and L3 items to collections so thumbnails resolve automatically).
2. Optionally set **Menu Thumbnail** on collections whose featured image isn't the
   right crop for the menu.
3. In **Content → Metaobjects**, add one **Mega Menu** entry per top-level nav
   item — set its **handle** to the L1 item's collection handle (or slugified
   title) and add **Feature Cards**.
