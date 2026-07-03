import { handleShopifyRedirects } from "@shopify/hydrogen";
import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { isStorefrontConfigured } from "./lib/config";
import { getStorefrontClient } from "./lib/storefront";

export const dynamic = "force-dynamic";

export default async function NotFound() {
  // Only consult the Storefront API for redirects once credentials exist.
  if (isStorefrontConfigured()) {
    const url = (await headers()).get("x-storefront-url");

    if (url) {
      const result = await handleShopifyRedirects({
        request: new Request(url),
        storefrontClient: await getStorefrontClient(),
      });
      const location = result?.headers.get("location");
      if (location) redirect(location);
    }
  }

  return (
    <main className="mx-auto flex max-w-2xl flex-1 flex-col items-center justify-center gap-4 px-6 py-24 text-center">
      <h1 className="text-4xl font-semibold tracking-tight">404</h1>
      <p className="text-zinc-600 dark:text-zinc-400">
        We couldn&apos;t find the page you were looking for.
      </p>
      <Link
        href="/"
        className="rounded-full bg-foreground px-5 py-2.5 text-sm font-medium text-background transition-opacity hover:opacity-90"
      >
        Back to home
      </Link>
    </main>
  );
}
