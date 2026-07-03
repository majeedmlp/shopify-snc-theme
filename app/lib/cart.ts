"use client";

import { createCartComponents } from "@shopify/hydrogen/react";

import type { cartHandlers } from "./cart-handlers";

// Typed React cart bindings derived from the server cart handlers. The type
// import is erased at build time, so this client module never pulls in the
// server-only handlers module.
export const { CartProvider, useCart, useCartForm } =
  createCartComponents<typeof cartHandlers>();
