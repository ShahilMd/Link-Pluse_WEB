import { createServer } from "node:http";
import { handleResource, handlePublicResource } from "./resource-bridge.mjs";
import { isIP } from "node:net";
import { handlePublicPage } from "./public-bio.mjs";
import { escapeHtml } from "./resend.mjs";
import { fromNodeHeaders, toNodeHandler } from "better-auth/node";

function json(res, status, body) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  res.end(JSON.stringify(body));
}
export function createIdentityHandler(auth, config, { clientIp = getClientIp } = {}) {
  const authHandler = toNodeHandler(auth);
  const trustedOrigins = new Set([config.baseURL, config.frontendOrigin]);
  return async (req, res) => {
    try {
      // Only an explicitly trusted reverse proxy may supply the client IP.
      // Always overwrite the private header before passing it to Better Auth.
      req.headers["x-linkpulse-client-ip"] = clientIp(req, config);
      if (req.url?.startsWith("/api/resource")) {
        return await handleResource(req, res, auth, config, json);
      }
      if (req.url?.startsWith("/api/public")) {
        return await handlePublicResource(req, res, config, json);
      }
      if (["GET", "HEAD"].includes(req.method) && /^\/(?:@|u\/)/.test(req.url ?? "")) {
        return await handlePublicPage(req, res, config);
      }
      const path = new URL(req.url ?? "/", "http://localhost").pathname;
      if (req.method === "GET" && path === "/health") {
        return json(res, 200, { status: "OK" });
      }
      if (req.method === "GET" && path === "/api/account/capabilities") {
        return json(res, 200, { google: config.google !== null, magicLink: !!config.resend });
      }
      if (req.method === "GET" && path === "/api/account/me") {
        const headers = fromNodeHeaders(req.headers);
        const session = await auth.api.getSession({ headers });
        if (!session) {
          return json(res, 401, { message: "Sign in to continue." });
        }
        const user = {
          name: session.user.name,
          email: session.user.email,
          emailVerified: session.user.emailVerified,
        };
        try {
          const { token } = await auth.api.getToken({ headers });
          const upstream = await fetch(`${config.apiBaseURL}/api/v1/links/me`, {
            headers: { Authorization: `Bearer ${token}` },
            signal: AbortSignal.timeout(8000),
            redirect: "error",
          });
          if (!upstream.ok) {
            throw new Error("Profile unavailable");
          }
          const profile = await upstream.json();
          return json(res, 200, {
            user,
            profile: { id: profile.id, plan: profile.plan, email_verified: profile.email_verified },
          });
        } catch {
          // A verified identity session is still valid while the resource API is down.
          return json(res, 503, {
            user,
            profile: null,
            message: "Signed in. Your creator profile is temporarily unavailable.",
          });
        }
      }
      // Resource JWTs are issued only to this server, never exposed to the SPA.
      if (path.replace(/\/+$/, "") === "/api/auth/token") {
        return json(res, 404, { message: "Not found." });
      }
      const authRoutes = {
        "/api/auth/sign-in/social": "POST",
        "/api/auth/sign-in/magic-link": "POST",
        "/api/auth/magic-link/verify": "GET",
        "/api/auth/magic-link/confirm": "GET",
        "/api/auth/callback/google": "GET",
        "/api/auth/sign-out": "POST",
        "/api/auth/jwks": "GET",
        "/api/auth/error": "GET",
      };
      if (authRoutes[path] === req.method) {
        // Login and logout are browser actions. Require an explicit known
        // origin even before a session exists; Google callbacks are GETs.
        if (req.method === "POST" && !trustedOrigins.has(req.headers.origin)) {
          return json(res, 403, { message: "Untrusted request origin." });
        }
        if (path === "/api/auth/magic-link/verify" || path === "/api/auth/magic-link/confirm") {
          // Better Auth's verification endpoint can return the raw session
          // token if callbackURL is omitted. Keep verification redirect-only.
          const query = new URL(req.url ?? "/", config.baseURL).searchParams;
          const account = config.frontendOrigin + "/account";
          if (
            !config.resend ||
            !query.get("token") ||
            ["token", "callbackURL", "newUserCallbackURL", "errorCallbackURL"].some(
              (key) => query.getAll(key).length > 1,
            ) ||
            query.get("callbackURL") !== account ||
            (query.has("newUserCallbackURL") && query.get("newUserCallbackURL") !== account) ||
            ![config.frontendOrigin + "/login", config.frontendOrigin + "/signup"].includes(
              query.get("errorCallbackURL"),
            )
          ) {
            return json(res, 400, { message: "Invalid sign-in link." });
          }
          res.setHeader("Cache-Control", "no-store");
          res.setHeader("Referrer-Policy", "no-referrer");
          if (path === "/api/auth/magic-link/confirm") {
            res.setHeader("Content-Type", "text/html; charset=utf-8");
            res.setHeader("X-Content-Type-Options", "nosniff");
            res.setHeader("Content-Security-Policy", "default-src 'none'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
            const fields = ["token", "callbackURL", "newUserCallbackURL", "errorCallbackURL"]
              .filter(key => query.has(key))
              .map(key => `<input type="hidden" name="${key}" value="${escapeHtml(query.get(key))}">`)
              .join("");
            return res.end(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Sign in to LinkPulse</title><main><h1>Sign in to LinkPulse</h1><form method="get" action="/api/auth/magic-link/verify">${fields}<button type="submit">Continue signing in</button></form></main></html>`);
          }
        }
        return await authHandler(req, res);
      }
      return json(res, 404, { message: "Not found." });
    } catch {
      if (!res.headersSent) {
        json(res, 503, { message: "Account access is temporarily unavailable." });
      } else {
        res.end();
      }
    }
  };
}

function getClientIp(req, config) {
  const peer = req.socket.remoteAddress?.replace(/^::ffff:/, "");
  const forwarded = req.headers["x-forwarded-for"];
  if (peer && peer === config.trustedProxyIP && typeof forwarded === "string" && isIP(forwarded.trim())) {
    return forwarded.trim();
  }
  return peer || "127.0.0.1";
}

export function createIdentityServer(auth, config) {
  const server = createServer(createIdentityHandler(auth, config));
  server.requestTimeout = 20000;
  server.headersTimeout = 10000;
  return server;
}
