// One-off provisioning for the home hero data model (Shopify-as-CMS): a
// `home_slide` metaobject (one full-screen slide) plus a singleton `home_hero`
// container that holds an ordered list of slides. Idempotent: re-running skips
// anything that already exists.
//
// Run with:  npm run store:setup:home
//
// Creates in the connected store:
//   - metaobject definition  `home_slide`  (a single hero slide)
//   - metaobject definition  `home_hero`   (ordered container, handle `main`)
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

const SLIDE_DEFINITION = {
  type: "home_slide",
  name: "Home Slide",
  description: "A single full-screen slide in the home page hero.",
  displayNameKey: "title",
  access: { storefront: "PUBLIC_READ" },
  fieldDefinitions: [
    { key: "title", name: "Title", type: "single_line_text_field", required: true },
    { key: "subtitle", name: "Subtitle", type: "single_line_text_field" },
    { key: "image", name: "Image (desktop)", type: "file_reference" },
    { key: "mobile_image", name: "Image (mobile)", type: "file_reference" },
    { key: "cta_label", name: "CTA Label", type: "single_line_text_field" },
    { key: "cta_url", name: "CTA URL", type: "url" },
    {
      key: "text_theme",
      name: "Text Theme",
      type: "single_line_text_field",
      description: "Overlay text color: `light` (default) or `dark`.",
    },
    {
      key: "text_align",
      name: "Text Align",
      type: "single_line_text_field",
      description: "Caption alignment: `left`, `center` (default), or `right`.",
    },
  ],
};

function heroDefinition(slideDefinitionId) {
  return {
    type: "home_hero",
    name: "Home Hero",
    description:
      "The home page hero. Holds an ordered list of slides. Use the singleton " +
      "entry with handle `main`; the storefront reads that one.",
    displayNameKey: "name",
    access: { storefront: "PUBLIC_READ" },
    fieldDefinitions: [
      { key: "name", name: "Name", type: "single_line_text_field", required: true },
      {
        key: "slides",
        name: "Slides",
        type: "list.metaobject_reference",
        validations: [{ name: "metaobject_definition_id", value: slideDefinitionId }],
      },
    ],
  };
}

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

async function main() {
  assertCredentials();
  console.log(
    `Provisioning home hero data model on ${ADMIN_CONTEXT.STORE_DOMAIN} ` +
      `(Admin API ${ADMIN_CONTEXT.API_VERSION})\n`,
  );

  console.log("Metaobject definitions:");
  const slideDefinitionId = await ensureMetaobjectDefinition(SLIDE_DEFINITION);
  await ensureMetaobjectDefinition(heroDefinition(slideDefinitionId));

  console.log("\nDone. Next: seed slides with `npm run store:seed:home` or add them in the admin.");
}

main().catch((error) => {
  console.error("\nSetup failed:\n", error.message ?? error);
  process.exitCode = 1;
});
