// Seed demo mega-menu content matching the reference design (maxfashion.com):
// top-level nav, L2 tabs, L3 thumbnail grids (as collections), and feature cards.
//
// Run with:  npm run store:seed   (after store:connect + store:setup)
//
// Idempotent: existing collections / menu / metaobjects are reused, not duplicated.
// Developer maintenance tooling only — NOT the storefront. See ./AGENTS.md.

import { adminGraphql, assertCredentials, ADMIN_CONTEXT } from "./admin.mjs";

export const MENU_HANDLE = "snc-mega-menu";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Feature-card images: real photos from Unsplash's CDN, which serves a direct
// (non-redirecting) JPEG that Shopify's file processor accepts.
const unsplash = (id, w = 600, h = 800) =>
  `https://images.unsplash.com/photo-${id}?w=${w}&h=${h}&q=80&auto=format&fit=crop`;

// collectionCreate/Update fetch the image synchronously and don't follow
// redirects, so use a direct (non-redirecting) placeholder for thumbnails.
const collectionImg = (label) =>
  `https://placehold.co/600x600/ede9e3/1a1a1a/png?text=${encodeURIComponent(label)}`;

// The `url` metafield type on cards requires an absolute URL; the storefront
// read layer converts it back to a local path.
const storeUrl = (path) =>
  path.startsWith("/") ? `https://${process.env.PUBLIC_STORE_DOMAIN}${path}` : path;

// --- Nav model -------------------------------------------------------------
// `collection: true` → an L3 item rendered with a thumbnail (backed by a real
// collection so the storefront resolves collection.image). Everything else is a
// plain link. `cards` are the promotional tiles for a top-level entry.
const NAV = [
  {
    title: "Women",
    handle: "women",
    children: [
      {
        title: "Trending Now",
        handle: "women-trending",
        children: [
          { title: "New In", handle: "women-new-in", collection: true },
          { title: "Coords", handle: "women-coords", collection: true },
          { title: "Modest", handle: "women-modest", collection: true },
          { title: "Workwear", handle: "women-workwear", collection: true },
          { title: "Essentials", handle: "women-essentials", collection: true },
          { title: "Denim", handle: "women-denim", collection: true },
          { title: "Neutrals", handle: "women-neutrals", collection: true },
          { title: "Character Shop", handle: "women-character-shop", collection: true },
          { title: "Streetwear", handle: "women-streetwear", collection: true },
        ],
      },
      {
        title: "Clothing",
        handle: "women-clothing",
        children: [
          { title: "Dresses", handle: "women-dresses" },
          { title: "Tops", handle: "women-tops" },
          { title: "Bottoms", handle: "women-bottoms" },
          { title: "Jackets & Coats", handle: "women-jackets" },
        ],
      },
      { title: "Lingerie And Nightwear", handle: "women-lingerie" },
      { title: "Plus Size", handle: "women-plus-size" },
      { title: "Shoes", handle: "women-shoes" },
      { title: "Bags & Accessories", handle: "women-bags" },
      { title: "Sale", handle: "women-sale" },
    ],
    cards: [
      {
        title: "Summer collection",
        handle: "card-women-summer",
        link: "/collections/women-trending",
        image: unsplash("1441984904996-e0b6ba687e04"),
      },
      {
        title: "Linen",
        handle: "card-women-linen",
        link: "/collections/women-essentials",
        image: unsplash("1445205170230-053b83016050"),
      },
      {
        title: "Swimwear",
        handle: "card-women-swim",
        link: "/collections/women-new-in",
        image: unsplash("1483985988355-763728e1935b"),
      },
    ],
  },
  {
    title: "Kids",
    handle: "kids",
    children: [
      {
        title: "Trending Now",
        handle: "kids-trending",
        children: [
          { title: "New In", handle: "kids-new-in", collection: true },
          { title: "Character Shop", handle: "kids-character", collection: true },
          { title: "School", handle: "kids-school", collection: true },
          { title: "Sets", handle: "kids-sets", collection: true },
        ],
      },
      { title: "Girls", handle: "kids-girls" },
      { title: "Boys", handle: "kids-boys" },
      { title: "Baby", handle: "kids-baby" },
      { title: "Sale", handle: "kids-sale" },
    ],
    cards: [
      {
        title: "Back to school",
        handle: "card-kids-school",
        link: "/collections/kids-school",
        image: unsplash("1490481651871-ab68de25d43d"),
      },
    ],
  },
  {
    title: "Men",
    handle: "men",
    children: [
      {
        title: "Trending Now",
        handle: "men-trending",
        children: [
          { title: "New In", handle: "men-new-in", collection: true },
          { title: "Essentials", handle: "men-essentials", collection: true },
          { title: "Activewear", handle: "men-activewear", collection: true },
          { title: "Denim", handle: "men-denim", collection: true },
        ],
      },
      { title: "Clothing", handle: "men-clothing" },
      { title: "Shoes", handle: "men-shoes" },
      { title: "Accessories", handle: "men-accessories" },
      { title: "Sale", handle: "men-sale" },
    ],
    cards: [
      {
        title: "Summer edit",
        handle: "card-men-summer",
        link: "/collections/men-trending",
        image: unsplash("1523381210434-271e8be1f52b"),
      },
    ],
  },
  {
    title: "Beauty",
    handle: "beauty",
    children: [
      {
        title: "Trending Now",
        handle: "beauty-trending",
        children: [
          { title: "Makeup", handle: "beauty-makeup", collection: true },
          { title: "Skincare", handle: "beauty-skincare", collection: true },
          { title: "Fragrance", handle: "beauty-fragrance", collection: true },
          { title: "Hair", handle: "beauty-hair", collection: true },
        ],
      },
      { title: "Bath & Body", handle: "beauty-bath" },
      { title: "Tools", handle: "beauty-tools" },
      { title: "Sale", handle: "beauty-sale" },
    ],
    cards: [
      {
        title: "Glow up",
        handle: "card-beauty-glow",
        link: "/collections/beauty-skincare",
        image: unsplash("1487222477894-8943e31ef7b2"),
      },
    ],
  },
  {
    title: "Home",
    handle: "home",
    children: [
      {
        title: "Home Décor",
        handle: "home-decor",
        children: [
          { title: "Home Accessories", handle: "home-accessories", collection: true },
          { title: "Home Furnishings", handle: "home-furnishings", collection: true },
          { title: "Table Top", handle: "home-table-top", collection: true },
          { title: "Bedding", handle: "home-bedding", collection: true },
          { title: "Floor Coverings", handle: "home-floor", collection: true },
          { title: "Home Fragrance", handle: "home-fragrance", collection: true },
          { title: "Lighting", handle: "home-lighting", collection: true },
          { title: "Bathroom Accessories", handle: "home-bath-acc", collection: true },
          { title: "Bathroom Textiles", handle: "home-bath-textiles", collection: true },
          { title: "Travel Accessories", handle: "home-travel", collection: true },
        ],
      },
      { title: "Living Room", handle: "home-living" },
      { title: "Dining", handle: "home-dining" },
      { title: "Kitchen", handle: "home-kitchen" },
      { title: "Bath & Laundry", handle: "home-bath" },
      { title: "Sale", handle: "home-sale" },
    ],
    cards: [
      {
        title: "Decor and Furnishing",
        handle: "card-home-decor",
        link: "/collections/home-decor",
        image: unsplash("1616486338812-3dadae4b4ace", 640, 480),
      },
    ],
  },
];

// --- GraphQL ---------------------------------------------------------------
const COLLECTION_BY_HANDLE = /* GraphQL */ `
  query CollectionByHandle($handle: String!) {
    collectionByIdentifier(identifier: { handle: $handle }) {
      id
      handle
      image { url }
    }
  }
`;

const CREATE_COLLECTION = /* GraphQL */ `
  mutation CreateCollection($input: CollectionInput!) {
    collectionCreate(input: $input) {
      collection { id handle }
      userErrors { field message }
    }
  }
`;

const UPDATE_COLLECTION = /* GraphQL */ `
  mutation UpdateCollection($input: CollectionInput!) {
    collectionUpdate(input: $input) {
      collection { id }
      userErrors { field message }
    }
  }
`;

const PUBLICATIONS = /* GraphQL */ `
  query Publications { publications(first: 20) { nodes { id } } }
`;

const PUBLISH = /* GraphQL */ `
  mutation Publish($id: ID!, $input: [PublicationInput!]!) {
    publishablePublish(id: $id, input: $input) {
      userErrors { field message }
    }
  }
`;

const MENUS = /* GraphQL */ `
  query Menus { menus(first: 50) { nodes { id handle } } }
`;

const CREATE_MENU = /* GraphQL */ `
  mutation CreateMenu($title: String!, $handle: String!, $items: [MenuItemCreateInput!]!) {
    menuCreate(title: $title, handle: $handle, items: $items) {
      menu { id handle }
      userErrors { field message }
    }
  }
`;

const CREATE_FILES = /* GraphQL */ `
  mutation CreateFiles($files: [FileCreateInput!]!) {
    fileCreate(files: $files) {
      files { id fileStatus }
      userErrors { field message }
    }
  }
`;

const FILE_STATUS = /* GraphQL */ `
  query FileStatus($id: ID!) {
    node(id: $id) {
      ... on MediaImage { id status image { url } }
    }
  }
`;

const METAOBJECT_BY_HANDLE = /* GraphQL */ `
  query MetaobjectByHandle($handle: MetaobjectHandleInput!) {
    metaobjectByHandle(handle: $handle) {
      id
      handle
      image: field(key: "image") {
        reference { ... on MediaImage { image { url } } }
      }
    }
  }
`;

const UPSERT_METAOBJECT = /* GraphQL */ `
  mutation UpsertMetaobject($handle: MetaobjectHandleInput!, $metaobject: MetaobjectUpsertInput!) {
    metaobjectUpsert(handle: $handle, metaobject: $metaobject) {
      metaobject { id handle type }
      userErrors { field message code }
    }
  }
`;

// --- Helpers ---------------------------------------------------------------
async function getOrCreateCollection(node) {
  const image = { src: collectionImg(node.title), altText: node.title };

  const existing = await adminGraphql(COLLECTION_BY_HANDLE, { handle: node.handle });
  if (existing.collectionByIdentifier) {
    const collection = existing.collectionByIdentifier;
    if (!collection.image) {
      const update = await adminGraphql(UPDATE_COLLECTION, { input: { id: collection.id, image } });
      if (update.collectionUpdate.userErrors.length) {
        console.warn(`    ! image update failed for "${node.handle}"`);
      } else {
        console.log(`    ~ image set ${node.handle}`);
      }
    }
    return collection.id;
  }

  const base = { title: node.title, handle: node.handle };
  let data = await adminGraphql(CREATE_COLLECTION, { input: { ...base, image } });
  if (data.collectionCreate.userErrors.length) {
    // Image download can fail; still create the collection without it.
    console.warn(
      `    ! image failed for "${node.handle}" (${data.collectionCreate.userErrors[0].message}); creating without image`,
    );
    data = await adminGraphql(CREATE_COLLECTION, { input: base });
  }
  const { collection, userErrors } = data.collectionCreate;
  if (userErrors.length) {
    throw new Error(`collection "${node.handle}" failed: ${JSON.stringify(userErrors)}`);
  }
  console.log(`    + collection ${node.handle}`);
  return collection.id;
}

function collectCollectionNodes() {
  const out = [];
  const walk = (nodes) => {
    for (const n of nodes ?? []) {
      if (n.collection) out.push(n);
      if (n.children) walk(n.children);
    }
  };
  for (const l1 of NAV) walk(l1.children);
  return out;
}

function toMenuItem(node, collectionIds) {
  const children = (node.children ?? []).map((c) => toMenuItem(c, collectionIds));
  if (node.collection && collectionIds.has(node.handle)) {
    return {
      title: node.title,
      type: "COLLECTION",
      resourceId: collectionIds.get(node.handle),
      url: `/collections/${node.handle}`,
      items: children,
    };
  }
  return {
    title: node.title,
    type: "HTTP",
    url: `/collections/${node.handle}`,
    items: children,
  };
}

async function publishCollections(collectionIds) {
  const { publications } = await adminGraphql(PUBLICATIONS);
  const input = publications.nodes.map((p) => ({ publicationId: p.id }));
  if (!input.length) return;

  for (const id of collectionIds.values()) {
    const data = await adminGraphql(PUBLISH, { id, input });
    if (data.publishablePublish.userErrors.length) {
      console.warn(`    ! publish failed for ${id}`);
    }
    await sleep(150);
  }
  console.log(`  ✓ published ${collectionIds.size} collections to ${input.length} channel(s)`);
}

async function ensureMenu(collectionIds) {
  const menus = await adminGraphql(MENUS);
  if (menus.menus.nodes.some((m) => m.handle === MENU_HANDLE)) {
    console.log(`  ✓ menu "${MENU_HANDLE}" already exists`);
    return;
  }
  const items = NAV.map((l1) => toMenuItem(l1, collectionIds));
  const data = await adminGraphql(CREATE_MENU, {
    title: "SNC Mega Menu",
    handle: MENU_HANDLE,
    items,
  });
  const { menu, userErrors } = data.menuCreate;
  if (userErrors.length) throw new Error(`menu failed: ${JSON.stringify(userErrors)}`);
  console.log(`  + created menu "${menu.handle}"`);
}

// Upload an image and wait until Shopify finishes processing it, so the
// metaobject references a file that actually resolves to an image URL.
async function createImageFile(url, alt) {
  const data = await adminGraphql(CREATE_FILES, {
    files: [{ contentType: "IMAGE", originalSource: url, alt }],
  });
  const { files, userErrors } = data.fileCreate;
  if (userErrors.length || !files?.length) {
    console.warn(`    ! image upload failed for "${alt}"; card will have no image`);
    return null;
  }

  const id = files[0].id;
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const status = await adminGraphql(FILE_STATUS, { id });
    const node = status.node;
    if (node?.status === "READY" && node.image?.url) return id;
    if (node?.status === "FAILED") {
      console.warn(`    ! image processing failed for "${alt}"`);
      return null;
    }
    await sleep(1000);
  }
  console.warn(`    ! image still processing for "${alt}"; linking anyway`);
  return id;
}

async function getOrCreateCard(card) {
  const handle = { type: "mega_menu_card", handle: card.handle };
  const existing = await adminGraphql(METAOBJECT_BY_HANDLE, { handle });
  const node = existing.metaobjectByHandle;
  // Skip only when the card already has a resolvable image.
  if (node?.image?.reference?.image?.url) return node.id;

  const fileId = await createImageFile(card.image, card.title);
  const fields = [
    { key: "title", value: card.title },
    { key: "link_url", value: storeUrl(card.link) },
  ];
  if (card.subtitle) fields.push({ key: "subtitle", value: card.subtitle });
  if (fileId) fields.push({ key: "image", value: fileId });

  const data = await adminGraphql(UPSERT_METAOBJECT, { handle, metaobject: { fields } });
  const { metaobject, userErrors } = data.metaobjectUpsert;
  if (userErrors.length) throw new Error(`card "${card.handle}" failed: ${JSON.stringify(userErrors)}`);
  console.log(`    ${node ? "~ re-imaged" : "+"} card ${card.handle}`);
  return metaobject.id;
}

async function upsertMegaMenu(l1, cardIds) {
  const handle = { type: "mega_menu", handle: l1.handle };
  const data = await adminGraphql(UPSERT_METAOBJECT, {
    handle,
    metaobject: {
      fields: [
        { key: "title", value: l1.title },
        { key: "feature_cards", value: JSON.stringify(cardIds) },
      ],
    },
  });
  const { userErrors } = data.metaobjectUpsert;
  if (userErrors.length) throw new Error(`mega_menu "${l1.handle}" failed: ${JSON.stringify(userErrors)}`);
  console.log(`  + mega_menu ${l1.handle} (${cardIds.length} card${cardIds.length === 1 ? "" : "s"})`);
}

async function main() {
  assertCredentials();
  console.log(
    `Seeding mega menu on ${ADMIN_CONTEXT.STORE_DOMAIN} (Admin API ${ADMIN_CONTEXT.API_VERSION})\n`,
  );

  console.log("Collections (thumbnail grids):");
  const collectionIds = new Map();
  for (const node of collectCollectionNodes()) {
    collectionIds.set(node.handle, await getOrCreateCollection(node));
    await sleep(250);
  }

  console.log("\nPublishing collections:");
  await publishCollections(collectionIds);

  console.log("\nNavigation menu:");
  await ensureMenu(collectionIds);

  console.log("\nFeature cards + mega_menu entries:");
  for (const l1 of NAV) {
    if (!l1.cards?.length) continue;
    const cardIds = [];
    for (const card of l1.cards) {
      cardIds.push(await getOrCreateCard(card));
      await sleep(250);
    }
    await upsertMegaMenu(l1, cardIds);
    await sleep(250);
  }

  console.log(
    `\nDone. Storefront should read the menu with handle "${MENU_HANDLE}".`,
  );
}

main().catch((error) => {
  console.error("\nSeed failed:\n", error.message ?? error);
  process.exitCode = 1;
});
