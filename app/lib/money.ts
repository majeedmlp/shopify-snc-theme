import { formatMoney, type MoneyV2 } from "@shopify/hydrogen";

import { LOCALE } from "./i18n";

// App wrapper around Hydrogen's formatMoney so locale handling stays consistent.
// Safe to use in server and client components — it performs no env access.
export function formatPrice(money: MoneyV2, locale = LOCALE): string {
  return formatMoney(money, { locale }).toString();
}

export function formatPriceRange(
  min: MoneyV2,
  max: MoneyV2,
  locale = LOCALE,
): string {
  return formatMoney([min, max], { locale, withoutTrailingZeros: true }).toString();
}
