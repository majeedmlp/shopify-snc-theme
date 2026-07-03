// Seed demo home hero content: a handful of full-screen slides plus the
// singleton `home_hero` container (handle `main`) that orders them.
//
// Run with:  npm run store:seed:home   (after store:connect + store:setup:home)
//
// Idempotent: existing slides / container are reused (upserted by handle), not
// duplicated. Developer maintenance tooling only — NOT the storefront. See
// ./AGENTS.md.

import { adminGraphql, assertCredentials, ADMIN_CONTEXT } from "./admin.mjs";

export const HERO_HANDLE = "main";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Full-screen editorial imagery from Unsplash's CDN, which serves a direct
// (non-redirecting) JPEG that Shopify's file processor accepts.
const unsplash = (id, w = 1920, h = 1080) =>
  `https://images.unsplash.com/photo-${id}?w=${w}&h=${h}&q=80&auto=format&fit=crop`;

const storeUrl = (path) =>
  path.startsWith("/") ? `https://${process.env.PUBLIC_STORE_DOMAIN}${path}` : path;

// --- Demo slides -----------------------------------------------------------
const SLIDES = [
  {
    handle: "slide-summer-sale",
    title: "Summer Sale",
    subtitle: "25% to 70% off — in-store & online",
    ctaLabel: "Shop Now",
    ctaUrl: "/collections/women-sale",
    textTheme: "light",
    textAlign: "center",
    image: unsplash("1483985988355-763728e1935b"),
    mobileImage: unsplash("1483985988355-763728e1935b", 900, 1600),
  },
  {
    handle: "slide-new-in-men",
    title: "New In: Men",
    subtitle: "Fresh drops for the season",
    ctaLabel: "Explore",
    ctaUrl: "/collections/men-new-in",
    textTheme: "light",
    textAlign: "left",
    image: unsplash("1516257984-b1b4d707412e"),
    mobileImage: unsplash("1516257984-b1b4d707412e", 900, 1600),
  },
  {
    handle: "slide-women-trending",
    title: "Trending Now",
    subtitle: "The pieces everyone's wearing",
    ctaLabel: "Discover",
    ctaUrl: "/collections/women-trending",
    textTheme: "light",
    textAlign: "right",
    image: unsplash("1485462537746-965f33f7f6a7"),
    mobileImage: unsplash("1485462537746-965f33f7f6a7", 900, 1600),
  },
  {
    handle: "slide-beauty-glow",
    title: "Glow Up",
    subtitle: "Skincare & beauty essentials",
    ctaLabel: "Shop Beauty",
    ctaUrl: "/collections/beauty-trending",
    textTheme: "dark",
    textAlign: "center",
    image: unsplash("1487412720507-e7ab37603c6f"),
    mobileImage: unsplash("1487412720507-e7ab37603c6f", 900, 1600),
  },
];

// --- GraphQL ---------------------------------------------------------------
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
// Upload an image and wait until Shopify finishes processing it, so the
// metaobject references a file that actually resolves to an image URL.
async function createImageFile(url, alt) {
  const data = await adminGraphql(CREATE_FILES, {
    files: [{ contentType: "IMAGE", originalSource: url, alt }],
  });
  const { files, userErrors } = data.fileCreate;
  if (userErrors.length || !files?.length) {
    console.warn(`    ! image upload failed for "${alt}"; slide will have no image`);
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

async function getOrCreateSlide(slide) {
  const handle = { type: "home_slide", handle: slide.handle };
  const existing = await adminGraphql(METAOBJECT_BY_HANDLE, { handle });
  const node = existing.metaobjectByHandle;
  // Skip only when the slide already has a resolvable image.
  if (node?.image?.reference?.image?.url) {
    console.log(`    ✓ slide ${slide.handle} already exists`);
    return node.id;
  }

  const imageId = await createImageFile(slide.image, slide.title);
  const mobileImageId = slide.mobileImage
    ? await createImageFile(slide.mobileImage, `${slide.title} (mobile)`)
    : null;

  const fields = [
    { key: "title", value: slide.title },
    { key: "cta_url", value: storeUrl(slide.ctaUrl) },
  ];
  if (slide.subtitle) fields.push({ key: "subtitle", value: slide.subtitle });
  if (slide.ctaLabel) fields.push({ key: "cta_label", value: slide.ctaLabel });
  if (slide.textTheme) fields.push({ key: "text_theme", value: slide.textTheme });
  if (slide.textAlign) fields.push({ key: "text_align", value: slide.textAlign });
  if (imageId) fields.push({ key: "image", value: imageId });
  if (mobileImageId) fields.push({ key: "mobile_image", value: mobileImageId });

  const data = await adminGraphql(UPSERT_METAOBJECT, { handle, metaobject: { fields } });
  const { metaobject, userErrors } = data.metaobjectUpsert;
  if (userErrors.length) {
    throw new Error(`slide "${slide.handle}" failed: ${JSON.stringify(userErrors)}`);
  }
  console.log(`    ${node ? "~ re-imaged" : "+"} slide ${slide.handle}`);
  return metaobject.id;
}

async function upsertHero(slideIds) {
  const handle = { type: "home_hero", handle: HERO_HANDLE };
  const data = await adminGraphql(UPSERT_METAOBJECT, {
    handle,
    metaobject: {
      fields: [
        { key: "name", value: "Home Hero" },
        { key: "slides", value: JSON.stringify(slideIds) },
      ],
    },
  });
  const { userErrors } = data.metaobjectUpsert;
  if (userErrors.length) {
    throw new Error(`home_hero failed: ${JSON.stringify(userErrors)}`);
  }
  console.log(
    `  + home_hero "${HERO_HANDLE}" (${slideIds.length} slide${slideIds.length === 1 ? "" : "s"})`,
  );
}

async function main() {
  assertCredentials();
  console.log(
    `Seeding home hero on ${ADMIN_CONTEXT.STORE_DOMAIN} (Admin API ${ADMIN_CONTEXT.API_VERSION})\n`,
  );

  console.log("Slides:");
  const slideIds = [];
  for (const slide of SLIDES) {
    slideIds.push(await getOrCreateSlide(slide));
    await sleep(250);
  }

  console.log("\nHero container:");
  await upsertHero(slideIds);

  console.log(
    `\nDone. Storefront reads the container with type "home_hero" / handle "${HERO_HANDLE}".`,
  );
}

main().catch((error) => {
  console.error("\nSeed failed:\n", error.message ?? error);
  process.exitCode = 1;
});
