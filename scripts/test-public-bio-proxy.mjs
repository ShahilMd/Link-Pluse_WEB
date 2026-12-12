import assert from "node:assert/strict";
import { IncomingMessage, ServerResponse } from "node:http";
import { Socket } from "node:net";
import { createServer, resolveConfig } from "vite";

function proxyMatches(proxy, url) {
  // Same matching convention as Vite: regex contexts start with ^.
  return Object.keys(proxy).some(context =>
    context.startsWith("^") ? new RegExp(context).test(url) : url.startsWith(context)
  );
}

for (const command of ["serve", "build"]) {
  const config = await resolveConfig({}, command);
  const proxy = command === "serve" ? config.server.proxy : config.preview.proxy;
  assert.ok(proxy);
  for (const url of ["/@shahil", "/@Creator.Name", "/@creator_name/", "/@creator?utm_source=test", "/u/creator", "/api/public/bio/creator", "/api/resource/bio/profile", "/api/auth/session"]) {
    assert.ok(proxyMatches(proxy, url), command + " must proxy " + url);
  }
  for (const url of ["/", "/dashboard/bio", "/@react-refresh", "/@react-refresh?import", "/@vite/client", "/@vite/env", "/@fs/home/project/src/main.tsx", "/@id/__x00__virtual:module", "/src/main.tsx", "/@ab", "/@creator/extra", "/@creator%2f", "/@creator-name"]) {
    assert.ok(!proxyMatches(proxy, url), command + " must not proxy " + url);
  }
}

// Verify the React plugin can still generate its refresh module; no network
// listener or authenticated API connection is needed for this regression.
const vite = await createServer({ server: { middlewareMode: true, ws: false, watch: null }, appType: "custom" });
try {
  const browserConfig = await resolveConfig({}, "serve");
  assert.notEqual(vite.config.cacheDir, browserConfig.cacheDir);
  assert.ok(browserConfig.optimizeDeps.include.includes("class-variance-authority"));

  const refresh = await vite.transformRequest("/@react-refresh");
  assert.ok(refresh?.code, "React refresh must be served as a JavaScript module");
  assert.match(refresh.code, /injectIntoGlobalHook/);
  assert.doesNotMatch(refresh.code, /^\s*<!doctype html>/i);

  // Exercise the real Vite middleware stack, including the proxy, with
  // in-process HTTP objects. Capture the response without a listening socket.
  const req = new IncomingMessage(new Socket());
  req.method = "GET";
  req.url = "/@react-refresh";
  req.headers = { accept: "*/*", "sec-fetch-dest": "script" };
  const res = new ServerResponse(req);
  const response = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Vite middleware did not respond")), 5000);
    res.end = body => {
      clearTimeout(timer);
      resolve({ status: res.statusCode, type: res.getHeader("Content-Type"), body: String(body ?? "") });
      return res;
    };
    vite.middlewares(req, res, error => {
      clearTimeout(timer);
      reject(error ?? new Error("Vite did not serve the refresh module"));
    });
  });
  assert.equal(response.status, 200);
  assert.match(response.type, /javascript/i);
  assert.match(response.body, /injectIntoGlobalHook/);
  assert.doesNotMatch(response.body, /^\s*<!doctype html>/i);
  req.destroy();
} finally {
  await vite.close();
}
console.log("Public bio dev/preview proxies and React refresh module checks passed.");
