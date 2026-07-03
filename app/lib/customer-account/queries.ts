import type { MoneyV2 } from "@shopify/hydrogen";

// NOTE: These operations run against the Customer Account API, NOT the
// Storefront API. Do not use the `gql()` tag from `@shopify/hydrogen` here — it
// is typed against the Storefront schema. This query is validated against the
// Customer Account API schema via Shopify's GraphQL validation tooling.
export const CUSTOMER_OVERVIEW_QUERY = /* GraphQL */ `
  query CustomerAccountOverview {
    customer {
      firstName
      lastName
      displayName
      emailAddress {
        emailAddress
      }
      defaultAddress {
        formatted
      }
      orders(first: 10, sortKey: PROCESSED_AT, reverse: true) {
        nodes {
          id
          name
          processedAt
          financialStatus
          totalPrice {
            amount
            currencyCode
          }
          lineItems(first: 5) {
            nodes {
              title
              quantity
            }
          }
        }
      }
    }
  }
`;

export type CustomerMoney = Pick<MoneyV2, "amount" | "currencyCode">;

export type CustomerOrder = {
  id: string;
  name: string;
  processedAt: string;
  financialStatus: string | null;
  totalPrice: CustomerMoney;
  lineItems: {
    nodes: Array<{ title: string; quantity: number }>;
  };
};

export type CustomerOverview = {
  customer: {
    firstName: string | null;
    lastName: string | null;
    displayName: string;
    emailAddress: { emailAddress: string } | null;
    defaultAddress: { formatted: string[] } | null;
    orders: { nodes: CustomerOrder[] };
  } | null;
};
