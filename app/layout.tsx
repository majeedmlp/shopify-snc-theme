import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

import type { ShopAnalytics } from "@shopify/hydrogen";

import { CartDrawer } from "./components/cart/CartDrawer";
import { Footer } from "./components/Footer";
import { Header } from "./components/header/Header";
import { Providers } from "./components/Providers";
import { SetupNotice } from "./components/SetupNotice";
import { cartHandlers } from "./lib/cart-handlers";
import { isStorefrontConfigured } from "./lib/config";
import { getAnalyticsShop } from "./lib/shop";
import { getStorefrontClient } from "./lib/storefront";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "snc — Storefront",
  description: "A Shopify Hydrogen storefront built with Next.js.",
};

type CartInitialData = React.ComponentProps<typeof Providers>["initialCart"];

async function loadStorefrontShell(): Promise<{
  shop: ShopAnalytics;
  initialCart: CartInitialData;
}> {
  const storefrontClient = await getStorefrontClient();
  const [shop, cartResult] = await Promise.all([
    getAnalyticsShop(),
    cartHandlers.get({ storefrontClient }),
  ]);
  return { shop, initialCart: cartResult.data.cart };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const configured = isStorefrontConfigured();
  let shell: { shop: ShopAnalytics; initialCart: CartInitialData } | null = null;

  if (configured) {
    try {
      shell = await loadStorefrontShell();
    } catch (error) {
      console.error("[hydrogen] Failed to load storefront shell", error);
    }
  }

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        {shell ? (
          <Providers shop={shell.shop} initialCart={shell.initialCart}>
            <Header />
            <div className="flex flex-1 flex-col">{children}</div>
            <Footer />
            <CartDrawer />
          </Providers>
        ) : (
          <SetupNotice />
        )}
        {/* Shopify Standard Actions must load as a native ES module script so its
            relative imports resolve from the CDN. next/script cannot preserve
            type="module" for this URL, so a raw module script is required. */}
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script
          type="module"
          src="https://cdn.shopify.com/storefront/standard-actions.js"
          crossOrigin="anonymous"
        />
      </body>
    </html>
  );
}
