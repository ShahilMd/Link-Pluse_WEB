import { fileURLToPath } from "node:url";
import { Pool } from "pg";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { createAuth } from "./create-auth.mjs";
import { readConfig } from "./config.mjs";

try {
  process.loadEnvFile(fileURLToPath(new URL("../.env.local", import.meta.url)));
} catch (error) {
  if (error.code !== "ENOENT") {
    throw error;
  }
}
// The identity service owns email delivery. Never automatically load the
// Python resource API configuration. An explicit email-only file is optional.
const emailEnv = {};
if (process.env.AUTH_RESEND_ENV_FILE) {
  const path = process.env.AUTH_RESEND_ENV_FILE;
  try {
    const source = parseEnv(readFileSync(path, "utf8"));
    for (const key of ["RESEND_API_KEY", "RESEND_FROM_EMAIL"]) {
      if (process.env[key] === undefined && source[key]) {
        emailEnv[key] = source[key];
      }
    }
  } catch (error) {
    throw new Error("Could not load AUTH_RESEND_ENV_FILE.", { cause: error });
  }
}
export const config = readConfig({ ...emailEnv, ...process.env });
export const pool = new Pool({
  connectionString: config.databaseURL,
  connectionTimeoutMillis: 5000,
  max: process.env.VERCEL === "1" ? 2 : 10,
});
export const auth = createAuth(config, pool);
