import "server-only";

import { gql } from "@shopify/hydrogen";
import { cache } from "react";

import { getStorefrontClient } from "./storefront";

// Navigation menu handle created by scripts/store-setup/seed-mega-menu.mjs.
// Kept separate from the store's default `main-menu`.
export const MENU_HANDLE = "snc-mega-menu";

export type NavImage = { url: string; altText: string | null };

export type NavNode = {
  id: string;
  label: string;
  href: string;
  image: NavImage | null;
  /** Rendered with emphasis (e.g. the red "Sale" link in the reference design). */
  highlight: boolean;
  items: NavNode[];
};

export type FeatureCard = {
  title: string;
  subtitle: string | null;
  href: string;
  image: NavImage | null;
};

export type MegaMenu = {
  l1: NavNode;
  featureCards: FeatureCard[];
};

export type HeaderNav = MegaMenu[];

const MENU_QUERY = gql(`
  query MegaMenu($handle: String!) {
    menu(handle: $handle) {
      id
      items {
        id title url type resourceId
        items {
          id title url type resourceId
          items { id title url type resourceId }
        }
      }
    }
  }
`);

const COLLECTIONS_QUERY = gql(`
  query MenuCollections($ids: [ID!]!) {
    nodes(ids: $ids) {
      ... on Collection {
        id
        image { url altText }
        menuThumb: metafield(namespace: "snc", key: "menu_thumbnail") {
          reference { ... on MediaImage { image { url altText } } }
        }
      }
    }
  }
`);

const CARDS_QUERY = gql(`
  query MegaMenuCards {
    metaobjects(type: "mega_menu", first: 20) {
      nodes {
        handle
        cards: field(key: "feature_cards") {
          references(first: 10) {
            nodes {
              ... on Metaobject {
                handle
                cardTitle: field(key: "title") { value }
                subtitle: field(key: "subtitle") { value }
                link: field(key: "link_url") { value }
                image: field(key: "image") {
                  reference { ... on MediaImage { image { url altText } } }
                }
              }
            }
          }
        }
      }
    }
  }
`);

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Storefront menu URLs are absolute (https://shop.myshopify.com/collections/x).
// Convert them to local paths so Next.js <Link> handles client navigation.
function toLocalPath(url: string | null | undefined): string {
  if (!url) return "#";
  try {
    const parsed = new URL(url);
    return `${parsed.pathname}${parsed.search}` || "/";
  } catch {
    return url.startsWith("/") ? url : `/${url}`;
  }
}

function toImage(image: { url: string; altText?: string | null } | null | undefined): NavImage | null {
  if (!image?.url) return null;
  return { url: image.url, altText: image.altText ?? null };
}

// A metafield `reference` is a union of resource types; only MediaImage carries
// an `image`. Narrow it without pulling in the full generated union type.
function imageFromReference(reference: unknown): NavImage | null {
  if (
    reference &&
    typeof reference === "object" &&
    "image" in reference &&
    reference.image &&
    typeof reference.image === "object" &&
    "url" in reference.image &&
    typeof reference.image.url === "string"
  ) {
    const image = reference.image as { url: string; altText?: string | null };
    return { url: image.url, altText: image.altText ?? null };
  }
  return null;
}

/** Loads the full mega-menu tree with thumbnails and feature cards. Cached per request. */
export const getHeaderNav = cache(async (): Promise<HeaderNav> => {
  const storefront = await getStorefrontClient();

  const { data, errors } = await storefront.graphql(MENU_QUERY, {
    variables: { handle: MENU_HANDLE },
  });
  if (errors) console.error("[hydrogen] Menu query failed", errors);

  const menu = data?.menu;
  if (!menu?.items?.length) return [];

  // 1. Collect collection resourceIds so we can resolve thumbnail images.
  const collectionIds = new Set<string>();
  const walk = (items: typeof menu.items) => {
    for (const item of items ?? []) {
      if (item.type === "COLLECTION" && item.resourceId) collectionIds.add(item.resourceId);
      walk(item.items as typeof menu.items);
    }
  };
  walk(menu.items);

  // 2. Batch-fetch collection images (menu_thumbnail override → featured image).
  const imageById = new Map<string, NavImage>();
  if (collectionIds.size) {
    const { data: collectionsData } = await storefront.graphql(COLLECTIONS_QUERY, {
      variables: { ids: [...collectionIds] },
    });
    for (const node of collectionsData?.nodes ?? []) {
      if (!node || !("id" in node)) continue;
      const image = imageFromReference(node.menuThumb?.reference) ?? toImage(node.image);
      if (image) imageById.set(node.id, image);
    }
  }

  // 3. Load feature cards, indexed by mega_menu handle.
  const cardsByHandle = new Map<string, FeatureCard[]>();
  const { data: cardsData } = await storefront.graphql(CARDS_QUERY);
  for (const entry of cardsData?.metaobjects?.nodes ?? []) {
    const cards: FeatureCard[] = (entry.cards?.references?.nodes ?? [])
      .filter((node): node is Extract<typeof node, { __typename?: "Metaobject" }> => !!node)
      .map((card) => ({
        title: card.cardTitle?.value ?? "",
        subtitle: card.subtitle?.value ?? null,
        href: toLocalPath(card.link?.value),
        image: imageFromReference(card.image?.reference),
      }));
    cardsByHandle.set(entry.handle, cards);
  }

  // 4. Normalize the tree into the framework-agnostic HeaderNav shape.
  const toNode = (item: NonNullable<typeof menu.items>[number]): NavNode => ({
    id: item.id,
    label: item.title,
    href: toLocalPath(item.url),
    image: item.resourceId ? imageById.get(item.resourceId) ?? null : null,
    highlight: /^sale$/i.test(item.title ?? ""),
    items: (item.items ?? []).map((child) => toNode(child as typeof item)),
  });

  return menu.items.map((l1) => ({
    l1: toNode(l1),
    featureCards: cardsByHandle.get(slugify(l1.title)) ?? [],
  }));
});
