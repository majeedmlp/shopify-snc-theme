import "server-only";

import { gql } from "@shopify/hydrogen";
import { cache } from "react";

import { getStorefrontClient } from "./storefront";

// The home hero container is a singleton metaobject seeded by
// scripts/store-setup/seed-home-hero.mjs with this type + handle.
export const HERO_TYPE = "home_hero";
export const HERO_HANDLE = "main";

export type HeroImage = { url: string; altText: string | null };

export type HomeSlide = {
  id: string;
  title: string;
  subtitle: string | null;
  href: string;
  ctaLabel: string | null;
  image: HeroImage | null;
  mobileImage: HeroImage | null;
  /** Overlay text color. */
  textTheme: "light" | "dark";
  textAlign: "left" | "center" | "right";
};

const HERO_QUERY = gql(`
  query HomeHero($handle: MetaobjectHandleInput!) {
    metaobject(handle: $handle) {
      id
      slides: field(key: "slides") {
        references(first: 20) {
          nodes {
            ... on Metaobject {
              id
              title: field(key: "title") { value }
              subtitle: field(key: "subtitle") { value }
              ctaLabel: field(key: "cta_label") { value }
              ctaUrl: field(key: "cta_url") { value }
              textTheme: field(key: "text_theme") { value }
              textAlign: field(key: "text_align") { value }
              image: field(key: "image") {
                reference { ... on MediaImage { image { url altText } } }
              }
              mobileImage: field(key: "mobile_image") {
                reference { ... on MediaImage { image { url altText } } }
              }
            }
          }
        }
      }
    }
  }
`);

// Storefront metafield URLs are stored absolute (https://shop.myshopify.com/...).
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

// A metafield `reference` is a union of resource types; only MediaImage carries
// an `image`. Narrow it without pulling in the full generated union type.
function imageFromReference(reference: unknown): HeroImage | null {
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

function toTheme(value: string | null | undefined): "light" | "dark" {
  return value === "dark" ? "dark" : "light";
}

function toAlign(value: string | null | undefined): "left" | "center" | "right" {
  return value === "left" || value === "right" ? value : "center";
}

/** Loads the ordered home hero slides. Cached per request. */
export const getHomeSlides = cache(async (): Promise<HomeSlide[]> => {
  const storefront = await getStorefrontClient();

  const { data, errors } = await storefront.graphql(HERO_QUERY, {
    variables: { handle: { type: HERO_TYPE, handle: HERO_HANDLE } },
  });
  if (errors) console.error("[hydrogen] Home hero query failed", errors);

  const nodes = data?.metaobject?.slides?.references?.nodes ?? [];

  return nodes
    .filter((node): node is Extract<typeof node, { __typename?: "Metaobject" }> => !!node)
    .map((node) => ({
      id: node.id,
      title: node.title?.value ?? "",
      subtitle: node.subtitle?.value ?? null,
      href: toLocalPath(node.ctaUrl?.value),
      ctaLabel: node.ctaLabel?.value ?? null,
      image: imageFromReference(node.image?.reference),
      mobileImage: imageFromReference(node.mobileImage?.reference),
      textTheme: toTheme(node.textTheme?.value),
      textAlign: toAlign(node.textAlign?.value),
    }));
});
