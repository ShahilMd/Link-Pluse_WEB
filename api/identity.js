import { isIP } from "node:net";
import { createIdentityHandler } from "../auth-service/http-server.mjs";

const rewrittenBioPath = /^\/api\/_bio-page\/(at|u)\/([a-zA-Z0-9_.]{3,30})(?=\/?(?:\?|$))/;
let identityHandler;

function resolveRequestTarget(raw) {
  const request = new URL(raw, "http://localhost");
  if (request.pathname !== "/api/identity") {
    return raw;
  }
  const paths = request.searchParams.getAll("__identity_path");
  const [path] = paths;
  if (
    paths.length !== 1 ||
    !/^\/api\/(?:auth|account|resource|public|_bio-page)\/[a-zA-Z0-9_./-]+$/.test(path) ||
    path.split("/").some((segment) => segment === "." || segment === "..")
  ) {
    return null;
  }
  request.searchParams.delete("__identity_path");
  const bio = rewrittenBioPath.exec(path);
  if (bio && request.searchParams.get("handle") === bio[2]) {
    request.searchParams.delete("handle");
  }
  return path + request.search;
}

async function createHandler() {
  const { auth, config, pool } = await import("../auth-service/auth.mjs");
  if (!config.baseURL.startsWith("https:") || !config.apiBaseURL.startsWith("https:")) {
    throw new Error("Set the public HTTPS origin and Render API origin before deploying identity.");
  }
  const handle = createIdentityHandler(auth, config, {
    clientIp(req) {
      // Vercel supplies this header at the edge. Standalone Node uses the
      // explicit trusted-proxy configuration instead.
      const forwarded = process.env.VERCEL === "1" ? req.headers["x-vercel-forwarded-for"] : null;
      return typeof forwarded === "string" && isIP(forwarded)
        ? forwarded
        : req.socket.remoteAddress || "127.0.0.1";
    },
  });
  return { handle, pool, databaseURL: config.databaseURL };
}

// Log only a fixed category. Driver messages can contain connection details.
function databaseFailure(error) {
  const code = error?.code ?? error?.cause?.code;
  const message = error?.message ?? "";
  if (/tenant or user not found|tenant not found|invalid tenant|invalid user/i.test(message)) {
    return "pooler-user-not-found";
  }
  if (/password authentication failed|sasl.*password|wrong password/i.test(message)) {
    return "access-rejected";
  }
  if (/certificate/i.test(message)) return "tls-verification-failed";
  if (/timeout|timed out|connection terminated/i.test(message)) return "connection-timeout";
  if (code === "42P01" || code === "42703") return "schema-incomplete";
  if (code === "28P01" || code === "28000" || code === "42501") return "access-rejected";
  if (["ENOTFOUND", "EAI_AGAIN", "ENETUNREACH", "EHOSTUNREACH", "ECONNREFUSED", "ETIMEDOUT"].includes(code)) {
    return "connection-unreachable";
  }
  if (["SELF_SIGNED_CERT_IN_CHAIN", "UNABLE_TO_VERIFY_LEAF_SIGNATURE", "UNABLE_TO_GET_ISSUER_CERT_LOCALLY", "ERR_TLS_CERT_ALTNAME_INVALID"].includes(code)) {
    return "tls-verification-failed";
  }
  return "database-error";
}

async function reportAuthFailure(path, status, { pool, databaseURL }) {
  let url;
  try {
    url = new URL(databaseURL);
  } catch {
    console.error("LinkPulse auth failure", { path, status, database: "invalid-connection-url" });
    return;
  }
  const connection = url.hostname.endsWith(".pooler.supabase.com")
    ? url.port === "6543" ? "supabase-transaction" : "supabase-session"
    : url.hostname.endsWith(".supabase.co") ? "supabase-direct" : "other";
  let stage = "connect";
  let database = "reachable";
  let client;
  try {
    client = await pool.connect();
    stage = "query";
    await client.query({
      text: 'SELECT "key" FROM "auth_rate_limit" LIMIT 0',
      query_timeout: 3000,
    });
  } catch (error) {
    database = databaseFailure(error);
  } finally {
    client?.release();
  }
  console.error("LinkPulse auth failure", { path, status, database, connection, stage });
}

export default async function handler(req, res) {
  const target = resolveRequestTarget(req.url ?? "/");
  if (target === null) {
    res.writeHead(404, { "Cache-Control": "no-store" });
    res.end();
    return;
  }
  let runtime;
  try {
    identityHandler ??= createHandler();
    runtime = await identityHandler;
  } catch {
    res.writeHead(503, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify({ message: "Account access is temporarily unavailable." }));
    return;
  }
  req.url = target.replace(rewrittenBioPath, (_, route, username) =>
    route === "at" ? `/@${username}` : `/u/${username}`,
  );
  await runtime.handle(req, res);
  const path = req.url.split("?", 1)[0];
  if (
    res.statusCode >= 400 &&
    (path === "/api/auth/sign-in/social" || path === "/api/auth/jwks")
  ) {
    await reportAuthFailure(path, res.statusCode, runtime);
  }
}
