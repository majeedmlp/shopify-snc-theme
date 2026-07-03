import "server-only";

import { CUSTOMER_ACCOUNT_SCOPE, OUTBOUND_USER_AGENT } from "./config";

// Token endpoint response for both authorization_code and refresh_token grants.
// `id_token` is only returned on the initial authorization_code exchange.
export type TokenResponse = {
  access_token: string;
  expires_in: number;
  refresh_token: string;
  id_token?: string;
};

function base64UrlEncode(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("base64url");
}

// URL-safe random token for `state` and `nonce`.
export function randomUrlToken(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return base64UrlEncode(bytes);
}

// PKCE verifier + S256 challenge. PKCE is layered on top of the confidential
// client secret as defense-in-depth against authorization code interception.
export async function createPkcePair(): Promise<{
  verifier: string;
  challenge: string;
}> {
  const verifier = randomUrlToken(32);
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(verifier),
  );
  return { verifier, challenge: base64UrlEncode(new Uint8Array(digest)) };
}

export function buildAuthorizationUrl(options: {
  authorizationEndpoint: string;
  clientId: string;
  redirectUri: string;
  state: string;
  nonce: string;
  codeChallenge: string;
}): string {
  const url = new URL(options.authorizationEndpoint);
  url.searchParams.set("scope", CUSTOMER_ACCOUNT_SCOPE);
  url.searchParams.set("client_id", options.clientId);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("redirect_uri", options.redirectUri);
  url.searchParams.set("state", options.state);
  url.searchParams.set("nonce", options.nonce);
  url.searchParams.set("code_challenge", options.codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");
  return url.toString();
}

// Confidential clients authenticate to the token endpoint with HTTP Basic auth
// carrying the base64-encoded `client_id:client_secret`.
function basicAuthHeader(clientId: string, clientSecret: string): string {
  return `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`;
}

async function requestToken(
  tokenEndpoint: string,
  clientId: string,
  clientSecret: string,
  body: URLSearchParams,
): Promise<TokenResponse> {
  const response = await fetch(tokenEndpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": OUTBOUND_USER_AGENT,
      Authorization: basicAuthHeader(clientId, clientSecret),
    },
    body,
    cache: "no-store",
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Token request failed (${response.status}): ${detail}`);
  }

  return (await response.json()) as TokenResponse;
}

export function exchangeCodeForTokens(options: {
  tokenEndpoint: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  code: string;
  codeVerifier: string;
}): Promise<TokenResponse> {
  const body = new URLSearchParams();
  body.set("grant_type", "authorization_code");
  body.set("client_id", options.clientId);
  body.set("redirect_uri", options.redirectUri);
  body.set("code", options.code);
  body.set("code_verifier", options.codeVerifier);
  return requestToken(
    options.tokenEndpoint,
    options.clientId,
    options.clientSecret,
    body,
  );
}

export function refreshAccessToken(options: {
  tokenEndpoint: string;
  clientId: string;
  clientSecret: string;
  refreshToken: string;
}): Promise<TokenResponse> {
  const body = new URLSearchParams();
  body.set("grant_type", "refresh_token");
  body.set("client_id", options.clientId);
  body.set("refresh_token", options.refreshToken);
  return requestToken(
    options.tokenEndpoint,
    options.clientId,
    options.clientSecret,
    body,
  );
}

export function buildLogoutUrl(options: {
  endSessionEndpoint: string;
  idTokenHint: string;
  postLogoutRedirectUri: string;
}): string {
  const url = new URL(options.endSessionEndpoint);
  url.searchParams.set("id_token_hint", options.idTokenHint);
  url.searchParams.set("post_logout_redirect_uri", options.postLogoutRedirectUri);
  return url.toString();
}

// Decodes (without verifying) a JWT payload — used only to read the `nonce`
// claim from the id_token for replay protection.
export function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return null;
  }
}
