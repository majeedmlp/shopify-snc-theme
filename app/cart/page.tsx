import type { Metadata } from "next";

import { CartContents } from "../components/cart/CartContents";
import { CartViewedTracker } from "../components/cart/CartViewedTracker";

export const metadata: Metadata = {
  title: "Cart — snc",
};

export default function CartPage() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">Your cart</h1>
      <CartViewedTracker />
      <CartContents variant="page" />
    </main>
  );
}
