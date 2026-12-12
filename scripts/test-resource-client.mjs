import assert from "node:assert/strict";
import { createServer } from "vite";

const vite = await createServer({
  server: { middlewareMode: true, ws: false, watch: null },
  appType: "custom",
});
const originalFetch = globalThis.fetch;
try {
  const links = await vite.ssrLoadModule("/src/lib/links-client.ts");
  const { ApiError } = await vite.ssrLoadModule("/src/lib/resource-client.ts");
  const fields = {
    original_url: "https://example.com/",
    title: "Example",
    alias: "example",
    deep_link_enabled: true,
    og_title: "",
    og_description: "",
    og_image: "",
  };
  const link = {
    id: 12,
    short_code: "example",
    short_url: "https://links.example/example",
    original_url: fields.original_url,
    title: fields.title,
    campaign_id: null,
    status: "active",
    deep_link_enabled: true,
    og_title: null,
    og_description: null,
    og_image: null,
    created_at: "2026-12-05T00:00:00Z",
    updated_at: "2026-12-05T00:00:00Z",
    total_clicks_30d: 0,
  };
  const calls = [];
  let nextResponse;
  globalThis.fetch = async (url, init) => {
    calls.push({
      url,
      method: init.method ?? "GET",
      body: init.body ? JSON.parse(init.body) : undefined,
      credentials: init.credentials,
    });
    if (nextResponse) {
      const response = nextResponse;
      nextResponse = undefined;
      return response;
    }
    if (init.method === "DELETE") {
      return new Response(null, { status: 204 });
    }
    if (url.includes("?")) {
      return Response.json({ items: [link], next_cursor: null });
    }
    return Response.json(link, { status: init.method === "POST" ? 201 : 200 });
  };

  assert.equal(links.parseLink(link).id, 12);
  assert.throws(() => links.parseLink({ ...link, short_url: "javascript:alert(1)" }));
  assert.throws(() => links.parseLink({ ...link, total_clicks_30d: -1 }));
  await links.listLinks("next+page", undefined, { q: "my link", status: "active" });
  const query = new URL(calls.at(-1).url, "http://localhost").searchParams;
  assert.equal(query.get("cursor"), "next+page");
  assert.equal(query.get("q"), "my link");
  assert.equal(query.get("status"), "active");
  await links.listLinks(null, undefined, { q: "video", limit: 25 });
  assert.equal(new URL(calls.at(-1).url, "http://localhost").searchParams.get("limit"), "25");
  await links.getLink(12);
  assert.equal(calls.at(-1).url, "/api/resource/links/12");
  assert.equal(calls.at(-1).credentials, "same-origin");

  assert.equal((await links.createLink(fields)).id, 12);
  assert.deepEqual(calls.at(-1).body, {
    original_url: fields.original_url,
    title: "Example",
    deep_link_enabled: true,
    og_title: null,
    og_description: null,
    og_image: null,
    alias: "example",
  });
  await links.updateLink(12, fields);
  assert.equal(calls.at(-1).method, "PATCH");
  assert.equal(calls.at(-1).url, "/api/resource/links/12");
  assert.ok(!("alias" in calls.at(-1).body));
  await links.changeLinkStatus(12, false);
  assert.equal(calls.at(-1).url, "/api/resource/links/12/deactivate");
  await links.deleteLink(12);
  assert.equal(calls.at(-1).method, "DELETE");
  const pages = [];
  for await (const page of links.iterateLinkPages()) {
    pages.push(page);
  }
  assert.deepEqual(pages, [[link]]);
  await links.listLinks(null, undefined, { campaignId: 5, limit: 25 });
  assert.equal(new URL(calls.at(-1).url, "http://localhost").searchParams.get("campaign_id"), "5");

  nextResponse = Response.json(
    { detail: "Alias is already in use" },
    { status: 409, headers: { "Retry-After": "10" } },
  );
  await assert.rejects(
    links.createLink(fields),
    (error) =>
      error instanceof ApiError &&
      error.status === 409 &&
      error.message === "Alias is already in use" &&
      error.retryAfter === "10",
  );
  console.log(
    "Smart link response validation, pagination, mutation contracts and error handling passed.",
  );
} finally {
  globalThis.fetch = originalFetch;
  await vite.close();
}
