import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CollectionBrowser } from "../../components/collection/CollectionBrowser";
import { CollectionViewedTracker } from "../../components/CollectionViewedTracker";
import { queryCollection } from "../../lib/collection-queries";
import { isStorefrontConfigured } from "../../lib/config";
import { getAnalyticsShop } from "../../lib/shop";
import { toURLSearchParams, type RawSearchParams } from "../../lib/search-params";

type PageProps = {
  params: Promise<{ handle: string }>;
  searchParams: Promise<RawSearchParams>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { handle } = await params;
  return { title: `${handle} — snc` };
}

export default async function CollectionDetailPage({ params, searchParams }: PageProps) {
  if (!isStorefrontConfigured()) return null;

  const { handle } = await params;
  const urlSearch = toURLSearchParams(await searchParams);
  const result = await queryCollection(handle, urlSearch);
  if (!result) notFound();

  const shop = await getAnalyticsShop();

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
      <CollectionViewedTracker
        collection={{ id: result.collection.id, handle: result.collection.handle }}
        shop={shop}
      />
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">{result.collection.title}</h1>
        {result.collection.description ? (
          <p className="mt-2 max-w-2xl text-sm text-zinc-500">{result.collection.description}</p>
        ) : null}
      </div>
      <CollectionBrowser
        mode="collection"
        handle={result.collection.handle}
        collectionPath={`/collections/${result.collection.handle}`}
        dataSearch={result.dataSearch}
        products={result.products}
        availableFilters={result.availableFilters}
      />
    </main>
  );
}
