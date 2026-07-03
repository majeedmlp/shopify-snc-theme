import { getSelectedProductOptions, gql } from "@shopify/hydrogen";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ProductDetails } from "../../components/product/ProductDetails";
import { ProductViewedTracker } from "../../components/ProductViewedTracker";
import { isStorefrontConfigured } from "../../lib/config";
import { getAnalyticsShop } from "../../lib/shop";
import { getStorefrontClient } from "../../lib/storefront";
import { toURLSearchParams, type RawSearchParams } from "../../lib/search-params";

const VARIANT_FIELDS = gql(`
  fragment VariantFields on ProductVariant {
    id
    title
    availableForSale
    selectedOptions { name value }
    price { amount currencyCode }
    compareAtPrice { amount currencyCode }
    image { url altText width height }
    product { title handle }
    sku
  }
`);

export const PRODUCT_QUERY = gql(
  `
  query Product($handle: String!, $selectedOptions: [SelectedOptionInput!]!, $country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    product(handle: $handle) {
      id
      handle
      title
      vendor
      descriptionHtml
      requiresSellingPlan
      encodedVariantExistence
      encodedVariantAvailability
      featuredImage { url altText width height }
      options {
        name
        optionValues {
          name
          firstSelectableVariant { ...VariantFields }
          swatch { color image { previewImage { url } } }
        }
      }
      selectedOrFirstAvailableVariant(
        selectedOptions: $selectedOptions
        ignoreUnknownOptions: true
        caseInsensitiveMatch: true
      ) { ...VariantFields }
      adjacentVariants(
        selectedOptions: $selectedOptions
        ignoreUnknownOptions: true
        caseInsensitiveMatch: true
      ) { ...VariantFields }
      priceRange {
        minVariantPrice { amount currencyCode }
        maxVariantPrice { amount currencyCode }
      }
    }
  }
`,
  [VARIANT_FIELDS],
);

type PageProps = {
  params: Promise<{ handle: string }>;
  searchParams: Promise<RawSearchParams>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { handle } = await params;
  return { title: `${handle} — snc` };
}

export default async function ProductPage({ params, searchParams }: PageProps) {
  if (!isStorefrontConfigured()) return null;

  const { handle } = await params;
  const selectedOptions = getSelectedProductOptions(
    toURLSearchParams(await searchParams),
  );

  const storefront = await getStorefrontClient();
  const { data, errors } = await storefront.graphql(PRODUCT_QUERY, {
    variables: { handle, selectedOptions },
  });

  if (errors) {
    console.error("[hydrogen] Product query failed", errors);
    throw new Response("Product query failed", { status: 500 });
  }

  if (!data?.product) notFound();

  const shop = await getAnalyticsShop();

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
      <ProductViewedTracker product={data.product} shop={shop} />
      <ProductDetails product={data.product} />
    </main>
  );
}
