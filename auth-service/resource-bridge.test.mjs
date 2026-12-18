import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createIdentityServer } from "./http-server.mjs";
import { matchResource } from "./resource-bridge.mjs";

test("resource allowlist matches only documented method and raw path combinations", () => {
  for (const [method, path] of [
    ["GET", "links?limit=100&cursor=abc%3D"],
    ["PATCH", "links/12"],
    ["POST", "links/12/activate"],
    ["DELETE", "campaigns/1"],
    ["GET", "campaigns/report"],
    ["GET", "campaigns/12/report"],
    ["PUT", "bio/profile"],
    ["PUT", "bio/document"],
    ["GET", "bio/themes"],
    ["POST", "bio/blocks/reorder"],
    ["GET", "analytics/overview"],
    ["GET", "campaigns/1/report.csv"],
    ["GET", "bio/analytics.csv"],
    ["GET", "bio/forms/1/submissions"],
    ["PUT", "preferences"],
    ["POST", "bio/media"],
  ]) {
    assert.ok(matchResource(method, "/api/resource/" + path), path);
  }
  for (const [method, path] of [
    ["GET", "../auth/token"],
    ["GET", "links%2f1"],
    ["GET", "links/../me"],
    ["GET", "links/abc"],
    ["POST", "analytics/overview"],
    ["GET", "https://somewhere.example"],
    ["GET", "links/1/"],
    ["GET", "links/1/activate"],
    ["GET", "bio/document"],
    ["POST", "campaigns/1/report.csv"],
    ["GET", "analytics/linksXcsv"],
  ]) {
    assert.equal(matchResource(method, "/api/resource/" + path), null, path);
  }
});

async function listen(server) {
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  return "http://127.0.0.1:" + server.address().port;
}

test("resource HTTP boundary enforces session/origin/JSON, forwards only server token, preserves status and empty response", async (t) => {
  const received = [];
  const upstream = createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) {
      chunks.push(chunk);
    }
    received.push({
      method: req.method,
      path: req.url,
      headers: req.headers,
      body: Buffer.concat(chunks).toString(),
    });
    if (req.method === "DELETE") {
      res.writeHead(204);
      res.end();
      return;
    }
    const status = req.url.includes("conflict")
      ? 409
      : req.url.includes("unauthorized")
        ? 401
        : 200;
    res.writeHead(status, {
      "content-type": "application/json",
      "retry-after": "10",
      "set-cookie": "should-not-leak=1",
    });
    res.end(
      JSON.stringify(
        status === 409 ? { detail: "Alias is already in use" } : { items: [], next_cursor: null },
      ),
    );
  });
  const apiBaseURL = await listen(upstream);
  t.after(() => upstream.close());
  const auth = {
    handler: async () => new Response(null, { status: 404 }),
    api: {
      getSession: async ({ headers }) =>
        headers.get("cookie") === "session=valid" ? { user: { id: "test" } } : null,
      getToken: async () => ({ token: "server-only-token" }),
    },
  };
  const origin = "http://localhost:5173";
  const identity = createIdentityServer(auth, {
    baseURL: "http://localhost:3000",
    frontendOrigin: origin,
    apiBaseURL,
  });
  const base = await listen(identity);
  t.after(() => identity.close());
  const call = (path, options) => fetch(base + "/api/resource/" + path, options);
  const cookie = "session=valid";
  assert.equal((await call("links")).status, 401);
  assert.equal(
    (
      await call("links/1", {
        method: "PATCH",
        headers: { cookie, origin: "https://bad.example", "content-type": "application/json" },
        body: "{}",
      })
    ).status,
    403,
  );
  assert.equal(
    (await call("links", { method: "POST", headers: { cookie, origin }, body: "bad" })).status,
    415,
  );
  assert.equal(
    (
      await call("links", {
        method: "POST",
        headers: { cookie, origin, "content-type": "application/json" },
        body: "{",
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await call("links", {
        method: "POST",
        headers: { cookie, origin, "content-type": "application/json" },
        body: JSON.stringify({ x: "x".repeat(66000) }),
      })
    ).status,
    413,
  );
  assert.equal(received.length, 0);
  const list = await call("links?limit=100", {
    headers: { cookie, authorization: "Bearer browser-token" },
  });
  assert.equal(list.status, 200);
  assert.equal(list.headers.get("cache-control"), "no-store");
  assert.equal(list.headers.get("set-cookie"), null);
  assert.equal(received[0].headers.authorization, "Bearer server-only-token");
  assert.equal(received[0].headers.cookie, undefined);
  assert.equal(received[0].path, "/api/v1/links?limit=100");
  const conflict = await call("links?q=conflict", { headers: { cookie } });
  assert.equal(conflict.status, 409);
  assert.equal(conflict.headers.get("retry-after"), "10");
  assert.deepEqual(await conflict.json(), { detail: "Alias is already in use" });
  assert.equal((await call("links?q=unauthorized", { headers: { cookie } })).status, 503);
  const patched = await call("links/1", {
    method: "PATCH",
    headers: { cookie, origin, "content-type": "application/json" },
    body: '{"title":"Updated"}',
  });
  assert.equal(patched.status, 200);
  assert.deepEqual(JSON.parse(received.at(-1).body), { title: "Updated" });
  const deleted = await call("links/1", { method: "DELETE", headers: { cookie, origin } });
  assert.equal(deleted.status, 204);
  assert.equal(await deleted.text(), "");
});

test("public theme catalogue needs no session and forwards no identity headers", async (t) => {
  const received = [];
  const originalFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = originalFetch;
  });
  globalThis.fetch = async (url, options) => {
    received.push({ url, headers: new Headers(options.headers) });
    return Response.json([{ id: "midnight" }], { headers: { "set-cookie": "do-not-forward=1" } });
  };
  const auth = {
    handler: async () => new Response(null, { status: 404 }),
    api: {
      getSession: async () => {
        throw new Error("Public route must not check identity");
      },
      getToken: async () => {
        throw new Error("Public route must not mint a token");
      },
    },
  };
  const apiBaseURL = "http://127.0.0.1:5001";
  const identity = createIdentityServer(auth, {
    baseURL: "http://localhost:3000",
    frontendOrigin: "http://localhost:5173",
    apiBaseURL,
  });
  // Exercise the actual HTTP handler without binding a network socket.
  const call = (url, method = "GET") =>
    new Promise((resolve) => {
      const headers = new Headers();
      let status;
      identity.emit(
        "request",
        {
          url,
          method,
          socket: { remoteAddress: "127.0.0.1" },
          headers: { cookie: "session=private", authorization: "Bearer private" },
        },
        {
          setHeader: (name, value) => headers.set(name, value),
          writeHead: (code, values) => {
            status = code;
            for (const [name, value] of Object.entries(values)) {
              headers.set(name, value);
            }
          },
          end: (body) => resolve({ status, headers, body: JSON.parse(body) }),
        },
      );
    });
  const result = await call("/api/public/themes");
  assert.equal(result.status, 200);
  assert.deepEqual(result.body, [{ id: "midnight" }]);
  assert.equal(result.headers.get("set-cookie"), null);
  assert.equal(received[0].url, apiBaseURL + "/api/v1/bio/themes");
  assert.equal(received[0].headers.get("authorization"), null);
  assert.equal(received[0].headers.get("cookie"), null);
  for (const path of [
    "/api/public/themes?url=https://example.com",
    "/api/public/bio/profile/private",
    "/api/public/themes%2f",
    "/api/public/themes/",
  ]) {
    assert.equal((await call(path)).status, 404);
  }
  assert.equal((await call("/api/public/themes", "POST")).status, 404);
  assert.equal(received.length, 1);
  globalThis.fetch = async () => Response.json({ detail: "Not Found" }, { status: 404 });
  assert.equal((await call("/api/public/themes")).status, 404);
  globalThis.fetch = async () => {
    throw new Error("Upstream unavailable");
  };
  assert.equal((await call("/api/public/themes")).status, 503);
});

test("creator bridge proxies uploads, downloads and anonymous submissions with scoped credentials", async (t) => {
  const calls = [];
  const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const upstream = createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    calls.push({ url: req.url, headers: req.headers, body: Buffer.concat(chunks) });
    if (req.url.endsWith(".png") || req.url.includes("/public/bio-media/")) {
      res.writeHead(200, { "content-type": "image/png", "content-disposition": 'attachment; filename="bio-qr.png"' });
      return res.end(png);
    }
    if (req.url.endsWith(".csv")) {
      res.writeHead(200, { "content-type": "text/csv", "content-disposition": 'attachment; filename="campaign-1.csv"' });
      return res.end("date,clicks\n");
    }
    if (req.url.endsWith("/submissions")) {
      res.writeHead(204);
      return res.end();
    }
    res.writeHead(201, { "content-type": "application/json" });
    return res.end('{"url":"https://links.example/api/v1/public/bio-media/example"}');
  });
  const apiBaseURL = await listen(upstream);
  t.after(() => upstream.close());
  const origin = "http://localhost:5173";
  const identity = createIdentityServer({
    handler: async () => new Response(null, { status: 404 }),
    api: {
      getSession: async ({ headers }) => headers.get("cookie") === "session=valid" ? { user: { id: "test" } } : null,
      getToken: async () => ({ token: "server-token" }),
    },
  }, { baseURL: "http://localhost:3000", frontendOrigin: origin, apiBaseURL });
  const base = await listen(identity);
  t.after(() => identity.close());
  const cookie = "session=valid";
  const upload = await fetch(base + "/api/resource/bio/media", {
    method: "POST", headers: { cookie, origin, "content-type": "image/png" }, body: png,
  });
  assert.equal(upload.status, 201);
  assert.equal(calls[0].headers.authorization, "Bearer server-token");
  assert.equal(calls[0].headers["content-type"], "image/png");
  assert.deepEqual(calls[0].body, png);

  const csv = await fetch(base + "/api/resource/campaigns/1/report.csv", { headers: { cookie } });
  assert.equal(csv.headers.get("content-disposition"), 'attachment; filename="campaign-1.csv"');
  assert.equal(await csv.text(), "date,clicks\n");
  const image = await fetch(base + "/api/resource/bio/qr.png", { headers: { cookie } });
  assert.equal(image.headers.get("content-disposition"), 'attachment; filename="bio-qr.png"');
  assert.deepEqual(Buffer.from(await image.arrayBuffer()), png);

  const body = JSON.stringify({ email: "visitor@example.com" });
  const submission = await fetch(base + "/api/public/bio/creator/forms/12/submissions", {
    method: "POST", headers: { origin, cookie, "content-type": "application/json" }, body,
  });
  assert.equal(submission.status, 204);
  assert.equal(calls[3].url, "/api/v1/public/bio/creator/forms/12/submissions");
  assert.equal(calls[3].headers.authorization, undefined);
  assert.equal(calls[3].headers.cookie, undefined);
  assert.equal(calls[3].body.toString(), body);
  const mediaId = "0123456789abcdef0123456789abcdef";
  const hosted = await fetch(base + "/api/public/bio-media/" + mediaId, { headers: { cookie } });
  assert.deepEqual(Buffer.from(await hosted.arrayBuffer()), png);
  assert.equal(hosted.headers.get("x-content-type-options"), "nosniff");
  assert.equal(calls[4].headers.cookie, undefined);

});
