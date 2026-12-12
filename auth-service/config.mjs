import { isIP } from "node:net";

function origin(value, name) {
  const url = new URL(value);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (
    (url.protocol !== "https:" && !(local && url.protocol === "http:")) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  ) {
    throw new Error(`${name} must be an HTTPS origin (HTTP allowed for localhost).`);
  }
  return url.origin;
}

export function readConfig(env) {
  if (!env.BETTER_AUTH_SECRET || env.BETTER_AUTH_SECRET.length < 32) {
    throw new Error("BETTER_AUTH_SECRET must contain at least 32 characters.");
  }
  if (!env.AUTH_DATABASE_URL) {
    throw new Error("AUTH_DATABASE_URL is required.");
  }
  if (Boolean(env.GOOGLE_CLIENT_ID) !== Boolean(env.GOOGLE_CLIENT_SECRET)) {
    throw new Error("Both Google OAuth credentials must be configured together.");
  }
  const baseURL = origin(env.BETTER_AUTH_URL ?? "http://localhost:3000", "BETTER_AUTH_URL");
  const frontendOrigin = origin(
    env.FRONTEND_ORIGIN ?? (env.NODE_ENV === "production" ? baseURL : "http://localhost:5173"),
    "FRONTEND_ORIGIN",
  );
  if (
    frontendOrigin !== baseURL &&
    (env.NODE_ENV === "production" ||
      new URL(frontendOrigin).hostname !== new URL(baseURL).hostname)
  ) {
    throw new Error(
      "The frontend and auth service must share the public origin in production and hostname in development.",
    );
  }
  const apiURL = new URL(env.API_BASE_URL ?? "http://127.0.0.1:5001");
  if (
    !["http:", "https:"].includes(apiURL.protocol) ||
    apiURL.username ||
    apiURL.password ||
    apiURL.pathname !== "/" ||
    apiURL.search ||
    apiURL.hash
  ) {
    throw new Error("API_BASE_URL must be an HTTP(S) origin.");
  }
  const resendKey = env.AUTH_ENABLE_MAGIC_LINK === "false" ? undefined : env.RESEND_API_KEY?.trim();
  const resendFrom =
    env.RESEND_FROM_EMAIL?.trim() ||
    (env.NODE_ENV !== "production" ? "LinkPulse <onboarding@resend.dev>" : "");
  if (resendKey && (!resendFrom || /[\r\n]/.test(resendFrom) || !resendFrom.includes("@"))) {
    throw new Error("RESEND_FROM_EMAIL must be a valid verified sender.");
  }
  if (resendKey && env.NODE_ENV === "production" && /@resend\.dev\b/i.test(resendFrom)) {
    throw new Error("Configure a verified sender domain before enabling production email.");
  }
  const trustedProxyIP = env.AUTH_TRUST_PROXY_IP?.trim() || null;
  if (trustedProxyIP && !isIP(trustedProxyIP)) {
    throw new Error("AUTH_TRUST_PROXY_IP must be a single IP address.");
  }
  const port = Number(env.AUTH_PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("AUTH_PORT must be a valid port.");
  }
  return {
    baseURL,
    frontendOrigin,
    apiBaseURL: apiURL.origin,
    port,
    trustedProxyIP,
    host: env.AUTH_BIND_HOST ?? "127.0.0.1",
    databaseURL: env.AUTH_DATABASE_URL,
    rateLimitStorage: env.VERCEL === "1" ? "database" : "memory",
    secret: env.BETTER_AUTH_SECRET,
    resend: resendKey ? { apiKey: resendKey, from: resendFrom } : null,
    google: env.GOOGLE_CLIENT_ID
      ? { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET }
      : null,
  };
}
