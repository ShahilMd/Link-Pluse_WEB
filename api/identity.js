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
  return path + request.search;
}

async function createHandler() {
  const { auth, config } = await import("../auth-service/auth.mjs");
  if (!config.baseURL.startsWith("https:") || !config.apiBaseURL.startsWith("https:")) {
    throw new Error("Set the public HTTPS origin and Render API origin before deploying identity.");
  }
  return createIdentityHandler(auth, config, {
    clientIp(req) {
      // Vercel supplies this header at the edge. Standalone Node uses the
      // explicit trusted-proxy configuration instead.
      const forwarded = process.env.VERCEL === "1" ? req.headers["x-vercel-forwarded-for"] : null;
      return typeof forwarded === "string" && isIP(forwarded)
        ? forwarded
        : req.socket.remoteAddress || "127.0.0.1";
    },
  });
}

export default async function handler(req, res) {
  const target = resolveRequestTarget(req.url ?? "/");
  if (target === null) {
    res.writeHead(404, { "Cache-Control": "no-store" });
    res.end();
    return;
  }
  let handle;
  try {
    identityHandler ??= createHandler();
    handle = await identityHandler;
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
  return handle(req, res);
}
