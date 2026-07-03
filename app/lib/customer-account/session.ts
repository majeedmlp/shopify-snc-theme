import "server-only";

import { cookies } from "next/headers";

import { getCustomerAccountConfig } from "./config";

// Persisted customer session. Tokens are opaque to us except `idToken`, which
// is a JWT required as `id_token_hint` when logging out.
export type CustomerSession = {
  accessToken: string;
  refreshToken: string;
  idToken: string;
  /** Epoch milliseconds at which `accessToken` stops being valid. */
  expiresAt: number;
};

const SESSION_COOKIE_PREFIX = "ca_session";
const SESSION_COUNT_COOKIE = `${SESSION_COOKIE_PREFIX}_chunks`;
// Cookie values are capped well under the ~4KB browser limit; the encrypted
// session is split across numbered chunk cookies to stay safe.
const MAX_CHUNK_LENGTH = 3500;
const MAX_CHUNKS_TO_CLEAR = 24;
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

// --- AES-GCM helpers (Web Crypto, available in the Node.js runtime) ---------

async function importKey(secret: string): Promise<CryptoKey> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(secret),
  );
  return crypto.subtle.importKey("raw", digest, { name: "AES-GCM" }, false, [
    "encrypt",
    "decrypt",
  ]);
}

async function encrypt(plaintext: string, secret: string): Promise<string> {
  const key = await importKey(secret);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      new TextEncoder().encode(plaintext),
    ),
  );
  const combined = new Uint8Array(iv.length + ciphertext.length);
  combined.set(iv);
  combined.set(ciphertext, iv.length);
  return Buffer.from(combined).toString("base64url");
}

async function decrypt(token: string, secret: string): Promise<string> {
  const combined = new Uint8Array(Buffer.from(token, "base64url"));
  const iv = combined.slice(0, 12);
  const ciphertext = combined.slice(12);
  const key = await importKey(secret);
  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    ciphertext,
  );
  return new TextDecoder().decode(plaintext);
}

function splitChunks(value: string, size: number): string[] {
  const chunks: string[] = [];
  for (let i = 0; i < value.length; i += size) {
    chunks.push(value.slice(i, i + size));
  }
  return chunks;
}

// --- Cookie encoding (shared by next/headers and NextResponse callers) -------

export type SessionCookie = { name: string; value: string };

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}

// Encrypts and splits a session into the cookies that represent it. Callers set
// these on whatever response object they own (route handlers use NextResponse).
export async function encodeSessionCookies(
  session: CustomerSession,
): Promise<SessionCookie[]> {
  const { sessionSecret } = getCustomerAccountConfig();
  const encrypted = await encrypt(JSON.stringify(session), sessionSecret);
  const chunks = splitChunks(encrypted, MAX_CHUNK_LENGTH);
  const cookieList = chunks.map((value, index) => ({
    name: `${SESSION_COOKIE_PREFIX}_${index}`,
    value,
  }));
  cookieList.push({ name: SESSION_COUNT_COOKIE, value: String(chunks.length) });
  return cookieList;
}

// Every cookie name that may hold session data, so a caller can delete them all
// when clearing or before rewriting the session.
export function sessionClearCookieNames(): string[] {
  const names = [SESSION_COUNT_COOKIE];
  for (let i = 0; i < MAX_CHUNKS_TO_CLEAR; i += 1) {
    names.push(`${SESSION_COOKIE_PREFIX}_${i}`);
  }
  return names;
}

// Reads and decrypts the current session using the request cookie store.
// Returns null when absent or tampered with.
export async function readCustomerSession(): Promise<CustomerSession | null> {
  const { sessionSecret } = getCustomerAccountConfig();
  const store = await cookies();
  const count = Number(store.get(SESSION_COUNT_COOKIE)?.value ?? "0");
  if (!count || Number.isNaN(count)) return null;

  let combined = "";
  for (let i = 0; i < count; i += 1) {
    const part = store.get(`${SESSION_COOKIE_PREFIX}_${i}`)?.value;
    if (!part) return null;
    combined += part;
  }

  try {
    return JSON.parse(await decrypt(combined, sessionSecret)) as CustomerSession;
  } catch {
    return null;
  }
}

// True when the access token has expired or is about to (default 60s buffer).
export function isAccessTokenExpired(
  session: CustomerSession,
  bufferMs = 60_000,
): boolean {
  return Date.now() >= session.expiresAt - bufferMs;
}
