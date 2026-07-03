import Link from "next/link";

const FOOTER_LINKS: { heading: string; links: { label: string; href: string }[] }[] = [
  {
    heading: "Shop",
    links: [
      { label: "Women", href: "/collections/women-trending" },
      { label: "Men", href: "/collections/men-trending" },
      { label: "Kids", href: "/collections/kids-trending" },
      { label: "Beauty", href: "/collections/beauty-trending" },
    ],
  },
  {
    heading: "Help",
    links: [
      { label: "Shipping", href: "/pages/shipping" },
      { label: "Returns", href: "/pages/returns" },
      { label: "Contact", href: "/pages/contact" },
      { label: "FAQ", href: "/pages/faq" },
    ],
  },
  {
    heading: "About",
    links: [
      { label: "Our story", href: "/pages/about" },
      { label: "Stores", href: "/pages/stores" },
      { label: "Careers", href: "/pages/careers" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-zinc-200 bg-background text-foreground">
      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          <div className="col-span-2 sm:col-span-1">
            <Link href="/" className="text-2xl font-bold lowercase tracking-tight">
              snc
            </Link>
            <p className="mt-3 max-w-xs text-sm text-zinc-500">
              A Shopify Hydrogen storefront built with Next.js.
            </p>
          </div>

          {FOOTER_LINKS.map((column) => (
            <div key={column.heading}>
              <h3 className="text-sm font-semibold uppercase tracking-wide">
                {column.heading}
              </h3>
              <ul className="mt-3 space-y-2">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-zinc-500 transition-colors hover:text-foreground"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 border-t border-zinc-100 pt-6 text-xs text-zinc-400">
          © {new Date().getFullYear()} snc. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
