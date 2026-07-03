import type { Metadata } from "next";

import { CollectionBrowser } from "../components/collection/CollectionBrowser";
import { SearchViewedTracker } from "../components/SearchViewedTracker";
import { querySearch } from "../lib/collection-queries";
import { isStorefrontConfigured } from "../lib/config";
import { getAnalyticsShop } from "../lib/shop";
import { toURLSearchParams, type RawSearchParams } from "../lib/search-params";

export const metadata: Metadata = {
  title: "Search — snc",
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  if (!isStorefrontConfigured()) return null;

  const urlSearch = toURLSearchParams(await searchParams);
  const term = urlSearch.get("q") ?? "";
  const result = await querySearch(term, urlSearch);
  const shop = await getAnalyticsShop();

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
      <SearchViewedTracker searchTerm={term} shop={shop} />
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">
        {term ? `Results for “${term}”` : "Search"}
      </h1>
      {term ? (
        <CollectionBrowser
          mode="search"
          handle={`search:${term}`}
          term={term}
          collectionPath="/search"
          dataSearch={result.dataSearch}
          products={result.products}
          availableFilters={result.availableFilters}
        />
      ) : (
        <p className="text-sm text-zinc-500">Enter a search term to find products.</p>
      )}
    </main>
  );
}
