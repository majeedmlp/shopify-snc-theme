// Shared, dependency-free env loading for the store-setup ops scripts.
// NOT part of the Next.js storefront runtime. See ./AGENTS.md.

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = resolve(HERE, "../..");
export const ENV_LOCAL_PATH = resolve(REPO_ROOT, ".env.local");

function loadEnvFile(fileName) {
  let raw;
  try {
    raw = readFileSync(resolve(REPO_ROOT, fileName), "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return;
    throw error;
  }

  for (const line of raw.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = value;
  }
}

// Existing process.env values win over file values.
export function loadEnv() {
  loadEnvFile(".env.local");
  loadEnvFile(".env");
}

// Update or append a single KEY=value line in .env.local (git-ignored).
export function upsertEnvLocal(key, value) {
  let content = "";
  try {
    content = readFileSync(ENV_LOCAL_PATH, "utf8");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }

  const line = `${key}=${value}`;
  const pattern = new RegExp(`^${key}=.*$`, "m");
  if (pattern.test(content)) {
    content = content.replace(pattern, line);
  } else {
    if (content && !content.endsWith("\n")) content += "\n";
    content += `${line}\n`;
  }
  writeFileSync(ENV_LOCAL_PATH, content, "utf8");
}
