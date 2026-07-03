import "server-only";

import { getCustomerAccountConfig, OUTBOUND_USER_AGENT } from "./config";
import { getCustomerAccountApiConfig } from "./discovery";

export type CustomerQueryResult<T> = {
  /** HTTP status of the GraphQL request; 0 indicates a network failure. */
  status: number;
  data: T | null;
  errors: unknown;
};

// Executes a Customer Account API GraphQL operation on behalf of a logged-in
// customer. The access token is passed directly as the `Authorization` header
// value (no `Bearer` prefix), per the Customer Account API contract.
//
// Callers own token freshness: a `status` of 401 means the token is invalid or
// expired and the caller should refresh (see /account/refresh) or re-login.
export async function queryCustomerAccount<T>(
  accessToken: string,
  query: string,
  variables?: Record<string, unknown>,
): Promise<CustomerQueryResult<T>> {
  const { storeDomain } = getCustomerAccountConfig();

  let response: Response;
  try {
    const { graphql_api } = await getCustomerAccountApiConfig(storeDomain);
    response = await fetch(graphql_api, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": OUTBOUND_USER_AGENT,
        Authorization: accessToken,
      },
      body: JSON.stringify({ query, variables: variables ?? {} }),
      cache: "no-store",
    });
  } catch (error) {
    console.error("[customer-account] GraphQL request failed", error);
    return { status: 0, data: null, errors: "network_error" };
  }

  if (response.status === 401) {
    return { status: 401, data: null, errors: "unauthorized" };
  }

  const json = (await response.json().catch(() => null)) as {
    data?: T;
    errors?: unknown;
  } | null;

  return {
    status: response.status,
    data: json?.data ?? null,
    errors: json?.errors ?? null,
  };
}
