import Link from "next/link";

import { CartTrigger } from "./cart/CartTrigger";

export function Navbar() {
  return (
    <header className="sticky top-0 z-10 border-b border-zinc-200 bg-background/80 backdrop-blur dark:border-zinc-800">
      <nav className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          snc
        </Link>
        <Link href="/collections" className="hidden text-sm text-zinc-600 hover:text-foreground sm:inline dark:text-zinc-400">
          Collections
        </Link>
        <Link href="/account" className="hidden text-sm text-zinc-600 hover:text-foreground sm:inline dark:text-zinc-400">
          Account
        </Link>

        <form action="/search" method="get" className="ml-auto flex min-w-0 max-w-xs flex-1">
          <input
            type="search"
            name="q"
            placeholder="Search products"
            aria-label="Search products"
            className="min-w-0 flex-1 rounded-full border border-zinc-300 bg-transparent px-4 py-1.5 text-sm dark:border-zinc-700"
          />
        </form>

        <CartTrigger />
      </nav>
    </header>
  );
}
