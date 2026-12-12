import { fromNodeHeaders } from "better-auth/node";
import { loadPublicBio, normalizeHandle, safePublicUrl } from "./public-bio.mjs";
import { isIP } from "node:net";

const id = "[1-9][0-9]{0,18}";
const routes = [
  ["GET POST", "links"],
  ["GET", "links/me"],
  ["GET PATCH DELETE", `links/${id}`],
  ["POST", `links/${id}/(?:activate|deactivate)`],
  ["GET", `links/${id}/analytics`],
  ["GET POST", "campaigns"],
  ["PATCH DELETE", `campaigns/${id}`],
  ["GET", `campaigns/(?:${id}/)?report`],
  ["GET PUT", "bio/profile"],
  ["PUT", "bio/document"],
  ["GET", "bio/username-available"],
  ["GET", "bio/themes"],
  ["POST", "bio/blocks"],
  ["POST", "bio/blocks/reorder"],
  ["PATCH DELETE", `bio/blocks/${id}`],
  ["GET", "bio/analytics"],
  ["GET", "analytics/(?:overview|links)"],
].map(([methods, path]) => [methods.split(" "), new RegExp(`^${path}$`)]);

export function matchResource(method, target) {
  // Match the RAW request target before URL normalization. Only the query
  // may contain encoded characters; identifiers and routes are ASCII.
  if (
    typeof target !== "string" ||
    !target.startsWith("/api/resource/") ||
    target.length > 8192 ||
    /[#\r\n]/.test(target)
  ) {
    return null;
  }
  const [path] = target.split("?", 1);
  const relative = path.slice("/api/resource/".length);
  if (!routes.some(([methods, pattern]) => methods.includes(method) && pattern.test(relative))) {
    return null;
  }
  const query = target.slice(path.length);
  const body =
    method === "PUT" ||
    method === "PATCH" ||
    (method === "POST" && !/\/(activate|deactivate)$/.test(relative));
  return { path: "/api/v1/" + relative + query, body };
}

const MAX_BODY = 64 * 1024;
class BodyError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function readJSON(req, maxBody = MAX_BODY) {
  if (!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers["content-type"] ?? "")) {
    throw new BodyError(415, "Content-Type must be application/json.");
  }
  if (Number(req.headers["content-length"]) > maxBody) {
    throw new BodyError(413, "Request body is too large.");
  }
  const parts = [];
  let size = 0;
  // Do not destroy the HTTP stream on overflow; let the caller send 413.
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > maxBody) {
      throw new BodyError(413, "Request body is too large.");
    }
    parts.push(chunk);
  }
  try {
    const value = JSON.parse(Buffer.concat(parts).toString("utf8"));
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error();
    }
    return JSON.stringify(value);
  } catch {
    throw new BodyError(400, "Invalid JSON object.");
  }
}

export async function handleResource(req, res, auth, config, json) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  const route = matchResource(req.method, req.url);
  if (!route) {
    return json(res, 404, { message: "Not found." });
  }
  if (req.method !== "GET" && req.headers.origin !== config.frontendOrigin) {
    return json(res, 403, { message: "Untrusted request origin." });
  }
  if (
    !route.body &&
    (Number(req.headers["content-length"]) > 0 || req.headers["transfer-encoding"])
  ) {
    return json(res, 400, { message: "This request does not accept a body." });
  }
  try {
    // Only cookie-based identity is accepted; never trust browser Authorization.
    const headers = fromNodeHeaders({ cookie: req.headers.cookie ?? "" });
    if (!(await auth.api.getSession({ headers }))) {
      return json(res, 401, { message: "Sign in to continue." });
    }
    const resourcePath = route.path.split("?", 1)[0];
    let bodyLimit = MAX_BODY;
    if (resourcePath === "/api/v1/bio/document") {
      bodyLimit = 1024 * 1024;
    }
    if (/^\/api\/v1\/campaigns(?:\/\d+)?$/.test(resourcePath)) {
      bodyLimit = 128 * 1024;
    }
    const body = route.body ? await readJSON(req, bodyLimit) : undefined;
    const { token } = await auth.api.getToken({ headers });
    if (typeof token !== "string" || !token) {
      throw new Error("Token unavailable");
    }
    const upstream = await fetch(config.apiBaseURL + route.path, {
      method: req.method,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body,
      signal: AbortSignal.timeout(10000),
      redirect: "error",
    });
    if (upstream.status === 401) {
      await upstream.body?.cancel();
      if (!(await auth.api.getSession({ headers }))) {
        return json(res, 401, { message: "Sign in to continue." });
      }
      return json(res, 503, { message: "Resource authorization is temporarily unavailable." });
    }
    const retryAfter = upstream.headers.get("retry-after");
    if (retryAfter) {
      res.setHeader("Retry-After", retryAfter);
    }
    if (upstream.status === 204) {
      res.writeHead(204);
      return res.end();
    }
    if (!upstream.headers.get("content-type")?.includes("application/json")) {
      throw new Error("Unexpected upstream response");
    }
    return json(res, upstream.status, await upstream.json());
  } catch (error) {
    if (error instanceof BodyError) {
      req.resume();
      return json(res, error.status, { message: error.message });
    }
    return json(res, 503, {
      message: "Resource service is temporarily unavailable. Please try again.",
    });
  }
}

// Only public catalogue, published bio reads and the two visitor beacons.
export function matchPublicResource(method, target) {
  if (method === "GET" && target === "/api/public/themes") {
    return { kind: "themes" };
  }
  const match = /^\/api\/public\/bio\/([a-zA-Z0-9_.]{3,30})(?:\/(page-view|block-click))?$/.exec(
    target ?? "",
  );
  const username = match && normalizeHandle(match[1]);
  if (!username) {
    return null;
  }
  if (method === "GET" && !match[2]) {
    return { kind: "bio", username };
  }
  if (method === "POST" && match[2]) {
    return { kind: match[2], username };
  }
  return null;
}

export async function handlePublicResource(req, res, config, json) {
  const route = matchPublicResource(req.method, req.url);
  if (!route) {
    return json(res, 404, { message: "Not found." });
  }
  const beacon = route.kind === "page-view" || route.kind === "block-click";
  if (beacon && req.headers.origin !== config.frontendOrigin) {
    return json(res, 403, { message: "Untrusted request origin." });
  }
  if (
    route.kind !== "block-click" &&
    (Number(req.headers["content-length"]) > 0 || req.headers["transfer-encoding"])
  ) {
    return json(res, 400, { message: "This request does not accept a body." });
  }
  try {
    if (route.kind === "bio") {
      const page = await loadPublicBio(config, route.username);
      return page ? json(res, 200, page) : json(res, 404, { detail: "That page does not exist." });
    }
    const headers = { Accept: "application/json" };
    let body,
      path = "/api/v1/bio/themes";
    if (beacon) {
      path = "/api/v1/public/bio/" + route.username + "/" + route.kind;
      if (route.kind === "block-click") {
        const input = JSON.parse(await readJSON(req, 1024));
        if (
          Object.keys(input).length !== 1 ||
          !Number.isSafeInteger(input.block_id) ||
          input.block_id <= 0
        ) {
          return json(res, 422, { message: "Invalid block identifier." });
        }
        body = JSON.stringify({ block_id: input.block_id });
        headers["Content-Type"] = "application/json";
      }
      // Forward only the browser-reported referrer origin.
      const source = safePublicUrl(req.headers["x-linkpulse-referrer"]);
      if (source) {
        headers.Referer = new URL(source).origin;
      }
      if (typeof req.headers["user-agent"] === "string") {
        headers["User-Agent"] = req.headers["user-agent"];
      }
      const peer = req.headers["x-linkpulse-client-ip"];
      if (typeof peer === "string" && isIP(peer)) {
        headers["X-Forwarded-For"] = peer;
      }
      // Never accept browser-provided country, cookies, authorization or raw XFF.
    }
    const upstream = await fetch(config.apiBaseURL + path, {
      method: req.method,
      headers,
      body,
      signal: AbortSignal.timeout(10000),
      redirect: "error",
    });
    const retryAfter = upstream.headers.get("retry-after");
    if (retryAfter) {
      res.setHeader("Retry-After", retryAfter);
    }
    if (upstream.status === 204 && beacon) {
      res.writeHead(204, { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
      return res.end();
    }
    if (!upstream.headers.get("content-type")?.includes("application/json")) {
      throw new Error("Unexpected upstream response");
    }
    return json(res, upstream.status, await upstream.json());
  } catch (error) {
    if (error instanceof BodyError) {
      req.resume();
      return json(res, error.status, { message: error.message });
    }
    return json(res, 503, {
      message: "Public service is temporarily unavailable. Please try again.",
    });
  }
}
