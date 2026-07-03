import { gql } from "@shopify/hydrogen";
import type { Metadata } from "next";
import Link from "next/link";

import { isStorefrontConfigured } from "../lib/config";
import { getStorefrontClient } from "../lib/storefront";

export const metadata: Metadata = {
  title: "Collections — snc",
};

const COLLECTIONS_QUERY = gql(`
  query Collections {
    collections(first: 50) {
      nodes {
        id
        title
        handle
        image { url altText }
      }
    }
  }
`);

export default async function CollectionsPage() {
  if (!isStorefrontConfigured()) return null;

  const storefront = await getStorefrontClient();
  const { data, errors } = await storefront.graphql(COLLECTIONS_QUERY);
  if (errors) console.error("[hydrogen] Collections query failed", errors);
  const collections = data?.collections?.nodes ?? [];

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">Collections</h1>
      {collections.length === 0 ? (
        <p className="text-sm text-zinc-500">No collections yet.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {collections.map((collection) => (
            <li key={collection.id}>
              <Link
                href={`/collections/${collection.handle}`}
                className="group flex flex-col gap-2 rounded-lg border border-zinc-200 p-3 transition-colors hover:border-zinc-400 dark:border-zinc-800 dark:hover:border-zinc-600"
              >
                <div className="aspect-video w-full overflow-hidden rounded-md bg-zinc-100 dark:bg-zinc-800">
                  {collection.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={collection.image.url}
                      alt={collection.image.altText ?? collection.title}
                      className="h-full w-full object-cover transition-transform group-hover:scale-105"
                    />
                  ) : null}
                </div>
                <span className="text-sm font-medium">{collection.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
