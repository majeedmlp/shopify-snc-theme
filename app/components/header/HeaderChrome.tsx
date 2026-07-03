"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import type { getHeaderNav } from "../../lib/menu";
import { HeaderCart } from "./HeaderCart";
import { GlobeIcon, SearchIcon, UserIcon } from "./icons";
import { MegaNav } from "./MegaNav";

type HeaderNav = Awaited<ReturnType<typeof getHeaderNav>>;

export function HeaderChrome({ nav }: { nav: HeaderNav }) {
  const pathname = usePathname();
  // Home gets a fixed, transparent header with white content overlaying the
  // page; every other route keeps the solid, sticky header.
  const transparent = pathname === "/";

  const headerClass = transparent
    ? "fixed inset-x-0 top-0 z-30 text-white"
    : "sticky top-0 z-30 border-b border-zinc-200 bg-background/95 text-foreground backdrop-blur";

  const iconClass = transparent
    ? "p-1 text-white/90 transition-colors hover:text-white"
    : "p-1 text-zinc-700 transition-colors hover:text-foreground";

  return (
    <header className={headerClass}>
      {transparent ? (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-40 bg-gradient-to-b from-black/50 via-black/15 to-transparent"
        />
      ) : null}

      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
        <Link href="/" className="text-2xl font-bold lowercase tracking-tight">
          snc
        </Link>

        <nav className="hidden flex-1 justify-center lg:flex" aria-label="Primary">
          {nav.length > 0 ? (
            <MegaNav nav={nav} transparent={transparent} />
          ) : (
            <Link href="/collections" className="py-4 text-sm font-semibold uppercase tracking-wide">
              Collections
            </Link>
          )}
        </nav>

        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          <Link href="/search" aria-label="Search" className={iconClass}>
            <SearchIcon />
          </Link>
          <Link href="/account" aria-label="Account" className={iconClass}>
            <UserIcon />
          </Link>
          <HeaderCart className={iconClass} />
          <button type="button" aria-label="Region" className={`hidden sm:inline-flex ${iconClass}`}>
            <GlobeIcon />
          </button>
        </div>
      </div>

      {/* Mobile primary links (mega menu is desktop-only) */}
      <nav
        className={`flex items-center gap-5 overflow-x-auto px-4 py-2 lg:hidden ${
          transparent ? "" : "border-t border-zinc-100"
        }`}
        aria-label="Primary mobile"
      >
        {nav.map((menu) => (
          <Link
            key={menu.l1.id}
            href={menu.l1.href}
            className={`whitespace-nowrap text-xs font-semibold uppercase tracking-wide ${
              transparent ? "text-white/90" : "text-zinc-700"
            }`}
          >
            {menu.l1.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
