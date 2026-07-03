import { gql } from "@shopify/hydrogen";
import Link from "next/link";

import { ProductCard, type ProductCardData } from "./components/ProductCard";
import { isStorefrontConfigured } from "./lib/config";
import { getStorefrontClient } from "./lib/storefront";

const HOME_QUERY = gql(`
  query Home {
    collections(first: 6) {
      nodes {
        id
        title
        handle
        image { url altText }
      }
    }
    products(first: 8) {
      nodes {
        id
        title
        handle
        featuredImage { url altText }
        priceRange { minVariantPrice { amount currencyCode } }
      }
    }
  }
`);

export default async function Home() {
  if (!isStorefrontConfigured()) return null;

  const storefront = await getStorefrontClient();
  const { data, errors } = await storefront.graphql(HOME_QUERY);

  if (errors) {
    console.error("[hydrogen] Home query failed", errors);
  }

  const collections = data?.collections?.nodes ?? [];
  const products = (data?.products?.nodes ?? []) as ProductCardData[];

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
      <section className="mb-12">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="text-xl font-semibold tracking-tight">Collections</h2>
          <Link href="/collections" className="text-sm text-zinc-500 hover:text-foreground">
            View all
          </Link>
        </div>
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
      </section>

      <section>
        <h2 className="mb-4 text-xl font-semibold tracking-tight">Featured products</h2>
        {products.length === 0 ? (
          <p className="text-sm text-zinc-500">No products yet.</p>
        ) : (
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {products.map((product) => (
              <li key={product.id}>
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
