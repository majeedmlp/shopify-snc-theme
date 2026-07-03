import "server-only";

import { createCartServerHandlers } from "@shopify/hydrogen";

// The built-in HydrogenCartFragment already returns everything the cart UI
// renders: per-line costs, merchandise variant details, image, product
// handle/title, selectedOptions, cart cost totals, note, and discount codes.
// A custom fragment would be spread alongside it and its lines(first:) would
// conflict with the built-in lines(first: 250), so we use the default handlers.
export const cartHandlers = createCartServerHandlers();
