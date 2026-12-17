import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
const vite = await createServer({
  server: { middlewareMode: true, ws: false, watch: null },
  appType: "custom",
});
const originalFetch = globalThis.fetch;
try {
  const api = await vite.ssrLoadModule("/src/lib/bio-client.ts");
  const model = await vite.ssrLoadModule("/src/components/dashboard/bio-model.ts");
  const signal = new AbortController().signal;
  const json = (v, status = 200) =>
    new Response(JSON.stringify(v), { status, headers: { "content-type": "application/json" } });
  const makeBlock = (id, body, sort_order) => ({
    id,
    sort_order,
    title: null,
    url: null,
    short_link_id: null,
    ...body,
  });
  let profile = null,
    next = 1,
    revision = 0,
    failSave = false,
    missingProfileRoute = false,
    missingThemesRoute = false,
    writes = [],
    reads = [];
  globalThis.fetch = async (url, init) => {
    const path = url.replace("/api/resource", "");
    const method = init.method ?? "GET",
      body = init.body ? JSON.parse(init.body) : undefined;
    if (method !== "GET") {
      writes.push([method, path, body]);
    } else {
      reads.push(url);
    }
    if (path.startsWith("/bio/username-available")) {
      return json({ available: true, reason: null, message: null });
    }
    if (url === "/api/public/themes") {
      assert.equal(init.credentials, "omit");
      if (missingThemesRoute) {
        return json({ detail: "Not Found" }, 404);
      }
      return json([
        {
          id: "midnight",
          name: "Midnight",
          mood: "Dark",
          free: true,
          background: { type: "gradient", from: "#0F172A", to: "#312E81", pattern: "none" },
          text: "#FFFFFF",
          button: { style: "filled", radius: "full", bg: "#FFFFFF", text: "#14171F" },
          accent: "#8B73FF",
          font: "inter",
        },
      ]);
    }
    if (path === "/bio/profile" && method === "GET") {
      return profile
        ? json(profile)
        : json(
            { detail: missingProfileRoute ? "Not Found" : "You have not claimed a username yet." },
            404,
          );
    }
    if (path === "/bio/document" && method === "PUT") {
      if (body.version !== (profile?.version ?? null)) {
        return json(
          {
            detail: "Your bio page changed elsewhere. Reload the saved version before continuing.",
          },
          409,
        );
      }
      if (failSave) {
        return json({ detail: "Unavailable" }, 503);
      }
      profile = {
        id: 10,
        display_name: null,
        bio: null,
        avatar_url: null,
        seo_title: null,
        seo_description: null,
        social_icons: [],
        theme: { preset: "midnight", overrides: {} },
        status: "draft",
        blocks: [],
        ...profile,
        ...body.profile,
        version: String(++revision),
      };
      if (body.blocks) {
        profile.blocks = body.blocks.map((block, index) =>
          makeBlock(block.id ?? next++, block, index),
        );
      }
      return json(profile);
    }
    throw new Error("Unexpected request " + path);
  };
  const workspace = await api.loadBioWorkspace(signal);
  assert.equal(workspace.profile, null);
  assert.equal(workspace.themes.length, 1);
  assert.deepEqual(reads.sort(), ["/api/public/themes", "/api/resource/bio/profile"].sort());
  assert.equal(await api.getBioProfile(signal), null);
  assert.equal((await api.getBioThemes(signal))[0].background_to, "#312E81");
  missingProfileRoute = true;
  await assert.rejects(api.getBioProfile(signal), { status: 404, message: "Not Found" });
  missingProfileRoute = false;
  missingThemesRoute = true;
  await assert.rejects(api.getBioThemes(signal), {
    status: 404,
    message: /Theme catalogue endpoint not found/,
  });
  missingThemesRoute = false;
  assert.equal((await api.checkUsername("creator", signal)).available, true);
  const draft = {
    ...model.emptyBioDraft(),
    username: "creator",
    blocks: [
      { ...model.newBioBlock("link", "temp-a"), title: "Website", url: "https://example.com" },
      { ...model.newBioBlock("smart_link_ref", "temp-b"), short_link_id: 42 },
    ],
  };
  let saved = await api.saveBioDraft(draft, null, true, signal);
  assert.deepEqual(
    saved.draft.blocks.map((b) => b.id),
    ["1", "2"],
  );
  assert.equal(saved.status, "published");
  assert.equal(saved.draft.blocks[1].short_link_id, 42);
  assert.deepEqual(
    writes.map(([method, path]) => method + " " + path),
    ["PUT /bio/document"],
  );
  assert.equal(writes[0][2].version, null);

  profile.theme.overrides = { accent: "#ABCDEF" };
  saved = await api.getBioProfile(signal);
  writes = [];
  const edited = {
    ...saved.draft,
    display_name: "Creator",
    blocks: [{ ...saved.draft.blocks[0], title: "New title" }],
  };
  saved = await api.saveBioDraft(edited, saved, false, signal);
  assert.deepEqual(writes[0][2].profile, { display_name: "Creator" });
  assert.equal(writes[0][2].blocks[0].id, 1);
  assert.deepEqual(
    writes.map(([method, path]) => method + " " + path),
    ["PUT /bio/document"],
  );
  assert.deepEqual(saved.overrides, { accent: "#ABCDEF" });
  const themeOverrides = {
    background: { type: "gradient", from: "#152345", to: "#334455" },
    button: { style: "outline", radius: "full" },
    colors: { text: "#FFFFFF" },
    font: "sora",
    show_badge: true,
  };
  const header = { layout: "banner", name_font: "geist", name_color: "#112233", banner_url: "https://example.com/banner.png" };
  const customized = await api.saveBioDraft({ ...saved.draft, themeOverrides, header }, saved, false, signal);
  assert.deepEqual(writes.at(-1)[2].profile.header, header);
  assert.deepEqual(customized.draft.header, header);
  assert.deepEqual(writes.at(-1)[2].profile.theme, { preset: "midnight", overrides: themeOverrides });
  assert.deepEqual(customized.draft.themeOverrides, themeOverrides);
  saved = customized;

  profile.version = String(++revision);
  await assert.rejects(api.saveBioDraft(edited, saved, false, signal), api.BioWriteConflict);
  saved = await api.getBioProfile(signal);
  failSave = true;
  await assert.rejects(api.saveBioDraft({ ...saved.draft, blocks: [] }, saved, false, signal), {
    status: 503,
  });
  assert.equal(profile.blocks.length, 1);
  failSave = false;
  saved = await api.saveBioDraft({ ...saved.draft, blocks: [] }, saved, false, signal);
  assert.equal(saved.draft.blocks.length, 0);
  assert.equal((await api.setBioStatus("draft", saved, signal)).status, "draft");
  // All domain variants round-trip only their own fields through the API boundary.
  const variants = [
    {
      ...model.newBioBlock("link", "1"),
      title: "Site",
      url: "https://example.com",
      thumbnail: "https://example.com/a.png",
      style: "featured",
    },
    { ...model.newBioBlock("smart_link_ref", "2"), short_link_id: 42, title: "" },
    { ...model.newBioBlock("header", "3"), text: "Heading" },
    { ...model.newBioBlock("text", "4"), text: "Description" },
    {
      ...model.newBioBlock("image", "5"),
      image_url: "https://example.com/p.png",
      alt: "Photo",
      link_url: "https://example.com",
    },
    {
      ...model.newBioBlock("video_embed", "6"),
      provider: "youtube",
      video_url: "https://youtu.be/123",
    },
    model.newBioBlock("social_icons", "7"),
    model.newBioBlock("divider", "8"),
    { ...model.newBioBlock("collection", "9"), title: "Collection", links: [{ title: "Link", url: "https://example.com" }] },
    { ...model.newBioBlock("product", "10"), title: "Product", url: "https://example.com" },
    { ...model.newBioBlock("form", "11"), title: "Form", description: "Subscribe" },
  ];
  for (const block of variants) {
    const body = api.blockPayload(block);
    const parsed = api.parseBlock(makeBlock(Number(block.id), body, 0));
    assert.deepEqual(parsed, block);
    assert.deepEqual(api.blockPayload(parsed), body);
  }
  assert.deepEqual(Object.keys(model.newBioBlock("divider", "new")).sort(), [
    "id",
    "is_visible",
    "type",
  ]);
  assert.throws(
    () =>
      api.parseBlock(
        makeBlock(
          9,
          {
            type: "video_embed",
            payload: { provider: "unknown", video_url: "https://example.com" },
            is_visible: true,
          },
          0,
        ),
      ),
    /Unsupported video provider/,
  );
  const { referencedLinkIds } = await vite.ssrLoadModule(
    "/src/components/dashboard/bio-link-references.ts",
  );
  const ref = {
    ...model.newBioBlock("smart_link_ref", "ref"),
    short_link_id: 42,
    title: "Known link",
  };
  assert.deepEqual(
    referencedLinkIds([
      ref,
      { ...ref, id: "duplicate" },
      { ...model.newBioBlock("smart_link_ref", "empty") },
      model.newBioBlock("text", "text"),
    ]),
    [42],
  );
  const { BioSmartLinkPicker } = await vite.ssrLoadModule(
    "/src/components/dashboard/BioSmartLinkPicker.tsx",
  );
  const beforePicker = reads.length;
  const markup = renderToStaticMarkup(
    React.createElement(BioSmartLinkPicker, { block: ref, onChange() {} }),
  );
  assert.match(markup, /Search your links/);
  assert.match(markup, /<option[^>]*value="42" selected="">Known link<\/option>/);
  assert.match(markup, /Loading smart links/);
  assert.equal(reads.length, beforePicker);
  console.log(
    "Bio workspace independent loading, reference selection, profile, themes, atomic save, publish, failure and conflict checks passed.",
  );
} finally {
  globalThis.fetch = originalFetch;
  await vite.close();
}
