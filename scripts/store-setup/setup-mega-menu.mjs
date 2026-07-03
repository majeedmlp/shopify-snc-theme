// One-off provisioning for the mega menu data model (Option A: native
// Navigation for the tree + collection images for thumbnails + metaobjects for
// feature cards). Idempotent: re-running skips anything that already exists.
//
// Run with:  npm run store:setup
//
// Creates in the connected store:
//   - metaobject definition  `mega_menu_card`  (a promo card)
//   - metaobject definition  `mega_menu`        (one per top-level nav item)
//   - collection metafield   `custom.menu_thumbnail` (optional thumbnail override)
//
// This is a developer maintenance script, NOT part of the storefront. See
// ./AGENTS.md and ./README.md.

import { adminGraphql, assertCredentials, ADMIN_CONTEXT } from "./admin.mjs";

const METAOBJECT_BY_TYPE = /* GraphQL */ `
  query MetaobjectDefinitionByType($type: String!) {
    metaobjectDefinitionByType(type: $type) {
      id
      type
    }
  }
`;

const CREATE_METAOBJECT_DEFINITION = /* GraphQL */ `
  mutation CreateMetaobjectDefinition($definition: MetaobjectDefinitionCreateInput!) {
    metaobjectDefinitionCreate(definition: $definition) {
      metaobjectDefinition {
        id
        type
      }
      userErrors {
        field
        message
        code
      }
    }
  }
`;

const COLLECTION_METAFIELD_DEFINITION = /* GraphQL */ `
  query CollectionMenuThumbnailDefinition {
    metafieldDefinitions(
      first: 1
      ownerType: COLLECTION
      namespace: "snc"
      key: "menu_thumbnail"
    ) {
      nodes {
        id
        name
      }
    }
  }
`;

const CREATE_METAFIELD_DEFINITION = /* GraphQL */ `
  mutation CreateMetafieldDefinition($definition: MetafieldDefinitionInput!) {
    metafieldDefinitionCreate(definition: $definition) {
      createdDefinition {
        id
        namespace
        key
      }
      userErrors {
        field
        message
        code
      }
    }
  }
`;

const CARD_DEFINITION = {
  type: "mega_menu_card",
  name: "Mega Menu Card",
  description: "A promotional card shown in a top-level mega menu dropdown.",
  displayNameKey: "title",
  access: { storefront: "PUBLIC_READ" },
  fieldDefinitions: [
    { key: "title", name: "Title", type: "single_line_text_field", required: true },
    { key: "subtitle", name: "Subtitle", type: "single_line_text_field" },
    { key: "image", name: "Image", type: "file_reference" },
    { key: "link_url", name: "Link URL", type: "url" },
  ],
};

function menuDefinition(cardDefinitionId) {
  return {
    type: "mega_menu",
    name: "Mega Menu",
    description:
      "Rich content for one top-level nav item. The handle must match the L1 " +
      "menu item's collection handle (fallback: slugified title).",
    displayNameKey: "title",
    access: { storefront: "PUBLIC_READ" },
    fieldDefinitions: [
      { key: "title", name: "Title", type: "single_line_text_field", required: true },
      {
        key: "feature_cards",
        name: "Feature Cards",
        type: "list.metaobject_reference",
        validations: [{ name: "metaobject_definition_id", value: cardDefinitionId }],
      },
    ],
  };
}

const COLLECTION_MENU_THUMBNAIL = {
  name: "Menu Thumbnail",
  namespace: "snc",
  key: "menu_thumbnail",
  description:
    "Optional override image for this collection when shown as a thumbnail in " +
    "the mega menu. Falls back to the collection's featured image when empty.",
  type: "file_reference",
  ownerType: "COLLECTION",
  access: { admin: "MERCHANT_READ_WRITE", storefront: "PUBLIC_READ" },
};

async function ensureMetaobjectDefinition(definition) {
  const existing = await adminGraphql(METAOBJECT_BY_TYPE, { type: definition.type });
  if (existing.metaobjectDefinitionByType) {
    const { id } = existing.metaobjectDefinitionByType;
    console.log(`  ✓ metaobject "${definition.type}" already exists (${id})`);
    return id;
  }

  const data = await adminGraphql(CREATE_METAOBJECT_DEFINITION, { definition });
  const { metaobjectDefinition, userErrors } = data.metaobjectDefinitionCreate;
  if (userErrors.length) {
    throw new Error(
      `Failed to create metaobject "${definition.type}": ${JSON.stringify(userErrors, null, 2)}`,
    );
  }
  console.log(`  + created metaobject "${definition.type}" (${metaobjectDefinition.id})`);
  return metaobjectDefinition.id;
}

async function ensureCollectionMetafield() {
  const existing = await adminGraphql(COLLECTION_METAFIELD_DEFINITION);
  if (existing.metafieldDefinitions.nodes.length) {
    console.log("  ✓ collection metafield snc.menu_thumbnail already exists");
    return;
  }

  // Some stores reject explicit storefront access on this owner/type. The
  // metafield is only an optional thumbnail override (collection.image is the
  // primary source), so fall back to default access rather than failing setup.
  const attempts = [
    COLLECTION_MENU_THUMBNAIL,
    { ...COLLECTION_MENU_THUMBNAIL, access: undefined },
  ];

  let lastErrors = [];
  for (const definition of attempts) {
    const data = await adminGraphql(CREATE_METAFIELD_DEFINITION, { definition });
    const { createdDefinition, userErrors } = data.metafieldDefinitionCreate;
    if (!userErrors.length) {
      console.log(
        `  + created collection metafield ${createdDefinition.namespace}.${createdDefinition.key}`,
      );
      return;
    }
    lastErrors = userErrors;
  }

  console.warn(
    `  ! skipped collection metafield snc.menu_thumbnail (${lastErrors[0]?.message}). ` +
      "Thumbnails will use collection.image.",
  );
}

async function main() {
  assertCredentials();
  console.log(
    `Provisioning mega menu data model on ${ADMIN_CONTEXT.STORE_DOMAIN} ` +
      `(Admin API ${ADMIN_CONTEXT.API_VERSION})\n`,
  );

  console.log("Metaobject definitions:");
  const cardDefinitionId = await ensureMetaobjectDefinition(CARD_DEFINITION);
  await ensureMetaobjectDefinition(menuDefinition(cardDefinitionId));

  console.log("\nCollection metafield definition:");
  await ensureCollectionMetafield();

  console.log("\nDone. Next: build the Navigation menu + fill mega_menu entries in the admin.");
}

main().catch((error) => {
  console.error("\nSetup failed:\n", error.message ?? error);
  process.exitCode = 1;
});
