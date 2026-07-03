import "server-only";

import { gql, parseCollectionParams } from "@shopify/hydrogen";
import type { ProductFilter as StorefrontApiProductFilter } from "@shopify/hydrogen/storefront-api-types";

import type { ProductCardData } from "../components/ProductCard";
import { getStorefrontClient } from "./storefront";

const PRODUCT_CARD_FIELDS = gql(`
  fragment ProductCardFields on Product {
    id
    title
    handle
    featuredImage { url altText }
    priceRange { minVariantPrice { amount currencyCode } }
  }
`);

const AVAILABLE_FILTER_FIELDS = gql(`
  fragment AvailableFilterFields on Filter {
    id
    label
    type
    values { id label count input }
  }
`);

const COLLECTION_QUERY = gql(
  `
  query Collection(
    $handle: String!
    $first: Int!
    $filters: [ProductFilter!]
    $sortKey: ProductCollectionSortKeys
    $reverse: Boolean
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    collection(handle: $handle) {
      id
      title
      handle
      description
      products(first: $first, filters: $filters, sortKey: $sortKey, reverse: $reverse) {
        nodes { ...ProductCardFields }
        filters { ...AvailableFilterFields }
      }
    }
  }
`,
  [PRODUCT_CARD_FIELDS, AVAILABLE_FILTER_FIELDS],
);

const SEARCH_QUERY = gql(
  `
  query Search(
    $term: String!
    $first: Int!
    $productFilters: [ProductFilter!]
    $sortKey: SearchSortKeys
    $reverse: Boolean
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    search(
      query: $term
      first: $first
      types: PRODUCT
      productFilters: $productFilters
      sortKey: $sortKey
      reverse: $reverse
    ) {
      totalCount
      productFilters { ...AvailableFilterFields }
      nodes { ...ProductCardFields }
    }
  }
`,
  [PRODUCT_CARD_FIELDS, AVAILABLE_FILTER_FIELDS],
);

const PAGE_SIZE = 24;

export async function queryCollection(handle: string, searchParams: URLSearchParams) {
  const browse = parseCollectionParams(searchParams);
  const storefront = await getStorefrontClient();

  const { data, errors } = await storefront.graphql(COLLECTION_QUERY, {
    variables: {
      handle,
      first: PAGE_SIZE,
      filters:
        browse.filters.length > 0
          ? (browse.filters as StorefrontApiProductFilter[])
          : undefined,
      sortKey: browse.sortKey,
      reverse: browse.reverse || undefined,
    },
  });

  if (errors) {
    console.error("[hydrogen] Collection query failed", errors);
    throw new Response("Collection query failed", { status: 500 });
  }

  if (!data?.collection) return null;

  return {
    collection: data.collection,
    products: (data.collection.products.nodes ?? []) as ProductCardData[],
    availableFilters: data.collection.products.filters ?? [],
    dataSearch: searchParams.toString(),
  };
}

export async function querySearch(term: string, searchParams: URLSearchParams) {
  if (!term.trim()) {
    return { products: [] as ProductCardData[], availableFilters: [], dataSearch: searchParams.toString() };
  }

  const browse = parseCollectionParams(searchParams);
  // Search only supports RELEVANCE and PRICE; map everything else to RELEVANCE.
  const searchSortKey = browse.sortKey === "PRICE" ? "PRICE" : "RELEVANCE";
  const searchReverse = searchSortKey === "PRICE" ? browse.reverse : false;

  const storefront = await getStorefrontClient();
  const { data, errors } = await storefront.graphql(SEARCH_QUERY, {
    variables: {
      term,
      first: PAGE_SIZE,
      productFilters:
        browse.filters.length > 0
          ? (browse.filters as StorefrontApiProductFilter[])
          : undefined,
      sortKey: searchSortKey,
      reverse: searchReverse || undefined,
    },
  });

  if (errors) {
    console.error("[hydrogen] Search query failed", errors);
    throw new Response("Search query failed", { status: 500 });
  }

  return {
    products: (data?.search?.nodes ?? []) as ProductCardData[],
    availableFilters: data?.search?.productFilters ?? [],
    dataSearch: searchParams.toString(),
  };
}
