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
  const api = await vite.ssrLoadModule("/src/lib/campaigns-client.ts");
  const campaign = { id: 5, name: "Launch", created_at: "2026-12-05T00:00:00Z" };
  const link = (id, campaign_id) => ({
    id,
    campaign_id,
    short_code: "code" + id,
    short_url: "https://links.example/code" + id,
    original_url: "https://example.com/",
    title: null,
    status: "active",
    deep_link_enabled: true,
    og_title: null,
    og_description: null,
    og_image: null,
    created_at: campaign.created_at,
    updated_at: campaign.created_at,
    total_clicks_30d: 0,
  });
  assert.throws(() => api.parseCampaign({ ...campaign, id: "5" }));
  const writes = [];
  const reads = [];
  let fail = false;
  const json = (payload, status = 200) =>
    new Response(JSON.stringify(payload), {
      status,
      headers: { "content-type": "application/json" },
    });
  globalThis.fetch = async (url, init) => {
    if (init.method === "DELETE") {
      return new Response(null, { status: 204 });
    }
    if (init.method === "POST" || init.method === "PATCH") {
      writes.push([init.method, url, JSON.parse(init.body)]);
      return fail
        ? json({ detail: "Unavailable" }, 503)
        : json(campaign, init.method === "POST" ? 201 : 200);
    }
    reads.push(url);
    if (url.endsWith("/campaigns")) {
      return json([campaign]);
    }
    if (url.includes("cursor=")) {
      return json({ items: [link(3, 5)], next_cursor: null });
    }
    return json({ items: [link(1, null), link(2, 9)], next_cursor: "next" });
  };
  // The campaign list is independent, not a combined inventory request.
  assert.deepEqual(await api.listCampaigns(), [campaign]);
  assert.deepEqual(reads, ["/api/resource/campaigns"]);
  const summary = await api.loadCampaignSummary();
  assert.equal(summary.grouped, 2);
  assert.equal(summary.ungrouped, 1);
  assert.deepEqual(summary.byCampaign.get(5), { count: 1, clicks: 0 });
  assert.deepEqual(summary.byCampaign.get(9), { count: 1, clicks: 0 });

  const model = await vite.ssrLoadModule("/src/components/dashboard/campaigns-model.ts");
  let edits = new Map();
  edits = model.changeMembership(edits, link(1, null), true, 5);
  edits = model.changeMembership(edits, link(3, 5), false, 5);
  edits = model.changeMembership(edits, link(2, 9), true, 5);
  assert.deepEqual(model.membershipChanges(edits), { add_link_ids: [1, 2], remove_link_ids: [3] });
  edits = model.changeMembership(edits, link(2, 9), false, 5);
  assert.deepEqual(model.membershipChanges(edits), { add_link_ids: [1], remove_link_ids: [3] });
  assert.deepEqual(model.membershipChanges(new Map()), { add_link_ids: [], remove_link_ids: [] });
  assert.equal(model.isCampaignMember(link(3, 5), 5), true);
  assert.equal(model.isCampaignMember(link(1, null), undefined), false);
  assert.equal(model.filterCampaigns([campaign], undefined, "", "empty", "newest").length, 1);
  assert.equal(
    model.filterCampaigns([campaign], summary.byCampaign, "", "empty", "newest").length,
    0,
  );

  assert.equal(
    (await api.saveCampaign(null, "Launch", { add_link_ids: [1, 2], remove_link_ids: [] })).id,
    5,
  );
  assert.deepEqual(writes.pop(), [
    "POST",
    "/api/resource/campaigns",
    { name: "Launch", add_link_ids: [1, 2] },
  ]);
  assert.equal((await api.saveCampaign(campaign, "Renamed", model.membershipChanges(edits))).id, 5);
  assert.deepEqual(writes.pop(), [
    "PATCH",
    "/api/resource/campaigns/5",
    { name: "Renamed", add_link_ids: [1], remove_link_ids: [3] },
  ]);
  await api.saveCampaign(campaign, "Only rename", { add_link_ids: [], remove_link_ids: [] });
  assert.deepEqual(writes.pop(), [
    "PATCH",
    "/api/resource/campaigns/5",
    { name: "Only rename", add_link_ids: [], remove_link_ids: [] },
  ]);
  await api.deleteCampaign(5);
  fail = true;
  await assert.rejects(api.saveCampaign(campaign, "Launch", model.membershipChanges(edits)), {
    status: 503,
  });
  assert.equal(writes.length, 1);

  const { CampaignsPage, CampaignEditor } = await vite.ssrLoadModule(
    "/src/components/dashboard/CampaignsPage.tsx",
  );
  const initial = renderToStaticMarkup(
    React.createElement(CampaignsPage, { verified: true, onNavigate() {} }),
  );
  assert.match(initial, /Loading campaigns/);
  assert.doesNotMatch(initial, /Make your first campaign/);
  const beforeEditor = reads.length;
  const editor = renderToStaticMarkup(
    React.createElement(CampaignEditor, {
      campaign,
      campaigns: [campaign],
      busy: false,
      blocked: false,
      onSave: async () => {},
      onClose() {},
    }),
  );
  assert.match(editor, /Group your smart links/);
  assert.match(editor, /Current members/);
  assert.match(editor, /Unshown links are unchanged/);
  assert.match(editor, /Loading smart links/);
  assert.equal(reads.length, beforeEditor);
  console.log(
    "Campaign list, background summary, explicit membership deltas, atomic writes and lazy picker checks passed.",
  );
} finally {
  globalThis.fetch = originalFetch;
  await vite.close();
}
