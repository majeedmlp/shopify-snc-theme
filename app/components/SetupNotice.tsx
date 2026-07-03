export function SetupNotice() {
  return (
    <main className="mx-auto flex max-w-2xl flex-1 flex-col justify-center gap-6 px-6 py-24">
      <h1 className="text-3xl font-semibold tracking-tight">Finish connecting your store</h1>
      <p className="text-zinc-600 dark:text-zinc-400">
        Your Hydrogen storefront is wired up, but it needs Shopify Storefront API
        credentials before it can load products and carts.
      </p>
      <ol className="list-decimal space-y-2 pl-5 text-sm text-zinc-700 dark:text-zinc-300">
        <li>
          Open <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">.env.local</code> in the
          project root.
        </li>
        <li>
          Set <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">PUBLIC_STORE_DOMAIN</code>,{" "}
          <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">PUBLIC_STOREFRONT_API_TOKEN</code>,
          and{" "}
          <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">PRIVATE_STOREFRONT_API_TOKEN</code>.
        </li>
        <li>Restart the dev server.</li>
      </ol>
      <p className="text-sm text-zinc-500">
        You can create Storefront API tokens from your Shopify admin under Settings → Apps and sales
        channels → Develop apps.
      </p>
    </main>
  );
}
