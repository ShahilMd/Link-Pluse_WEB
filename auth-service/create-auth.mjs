import { betterAuth } from "better-auth";
import { jwt, magicLink } from "better-auth/plugins";
import { createMagicLinkSender, MAGIC_LINK_TTL_SECONDS } from "./resend.mjs";

export function createAuth(config, database, { sendMagicLink = createMagicLinkSender(config) } = {}) {
  return betterAuth({
    appName: "LinkPulse",
    baseURL: config.baseURL,
    secret: config.secret,
    trustedOrigins: [config.frontendOrigin],
    disabledPaths: ["/token"],
    database,
    socialProviders: config.google ? { google: { ...config.google, prompt: "select_account" } } : {},
    // Passwordless email and Google; passwords are intentionally disabled.
    emailAndPassword: { enabled: false },
    user: { modelName: "auth_user" },
    session: { modelName: "auth_session", expiresIn: 604800, updateAge: 86400 },
    account: { modelName: "auth_account", accountLinking: { enabled: true, requireLocalEmailVerified: true } },
    verification: { modelName: "auth_verification" },
    advanced: { ipAddress: { ipAddressHeaders: ["x-linkpulse-client-ip"] }, database: { generateId: "uuid" }, cookiePrefix: "linkpulse", useSecureCookies: config.baseURL.startsWith("https:") },
    rateLimit: {
      enabled: true,
      window: 60,
      max: 20,
      ...(config.rateLimitStorage === "database" ? {
        storage: "database",
        modelName: "auth_rate_limit",
      } : {}),
    },
    plugins: [
      jwt({ jwks: { keyPairConfig: { alg: "RS256" } }, jwt: { issuer: config.baseURL, audience: config.baseURL, expirationTime: "15m" }, disableSettingJwtHeader: true }),
      ...(config.resend ? [magicLink({ expiresIn: MAGIC_LINK_TTL_SECONDS, storeToken: "hashed", rateLimit: { window: 60, max: 5 }, sendMagicLink })] : []),
    ],
  });
}
