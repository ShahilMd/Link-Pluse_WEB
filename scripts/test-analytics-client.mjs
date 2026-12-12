import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import { matchResource } from "../auth-service/resource-bridge.mjs";

const vite = await createServer({
  server: { middlewareMode: true, ws: false, watch: null },
  appType: "custom",
});
const originalFetch = globalThis.fetch;
try {
  const api = await vite.ssrLoadModule("/src/lib/analytics-client.ts");
  const { formatRate, getExampleAnalytics, exampleAnalyticsCsv } = await vite.ssrLoadModule(
    "/src/components/dashboard/analytics-model.ts",
  );
  const { BioBlockTable, RoutingBreakdown, RankingCard, CampaignMembers } =
    await vite.ssrLoadModule("/src/components/dashboard/AnalyticsDetails.tsx");
  const { AnalyticsPage } = await vite.ssrLoadModule("/src/components/dashboard/AnalyticsPage.tsx");
  const now = new Date("2026-12-05T18:30:00Z"); // Midnight in Kolkata; still Dec 5 in UTC.
  assert.deepEqual(api.analyticsDates(7, now), { from: "2026-11-30", to: "2026-12-06" });
  assert.equal(api.analyticsDates(7, new Date("2026-12-05T18:29:59Z")).to, "2026-12-05");
  assert.deepEqual(api.analyticsDates(90, now), { from: "2026-09-08", to: "2026-12-06" });
  const range = (days) => ({ ...api.analyticsDates(days, now), timezone: "Asia/Kolkata" });
  const dates = (days) =>
    Array.from({ length: days }, (_, index) =>
      new Date(Date.parse(range(days).from) + index * 86400000).toISOString().slice(0, 10),
    );
  const definitions = { range: "Inclusive calendar days" };
  const bucket = (field, total, bio = false) =>
    total === 0 ? [] : [{ [field]: null, [bio ? "views" : "clicks"]: total, is_other: false }];
  function linkReport(days, bots) {
    const total = bots ? 12 : 10;
    return {
      range: range(days),
      include_bots: bots,
      total_clicks: total,
      known_bot_clicks: 2,
      bot_clicks_excluded: bots ? 0 : 2,
      daily: dates(days).map((date, i) => ({
        date,
        clicks: i === days - 1 ? total : 0,
        app_routing_attempts: i === days - 1 ? 6 : 0,
      })),
      referrers: [
        { host: "Other", clicks: 2, is_other: false },
        { host: "Other", clicks: 3, is_other: true },
        { host: null, clicks: total - 5, is_other: false },
      ],
      source_apps: bucket("app", total),
      devices: {
        device_type: bucket("label", total),
        os: bucket("label", total),
        browser: bucket("label", total),
      },
      countries: bucket("country", total),
      deep_link: {
        eligible: 6,
        android_intent: 4,
        ios_interstitial: 2,
        interstitial_tap: 2,
        web_fallback: 1,
        direct_web_redirects: 4,
        success_estimate: 83.33,
      },
      definitions,
      top_links: [{ id: 7, short_code: "one", title: "Link", clicks: total }],
    };
  }
  function bioReport(days, bots, empty = false) {
    const views = empty ? 0 : bots ? 3 : 2,
      clicks = empty ? 0 : bots ? 6 : 4;
    const blocks = empty
      ? []
      : [
          {
            id: 3,
            type: "link",
            title: "Hidden destination",
            is_visible: false,
            clicks: clicks - 1,
            ctr: ((clicks - 1) / views) * 100,
            share_percent: ((clicks - 1) / clicks) * 100,
          },
          {
            id: 4,
            type: "text",
            title: null,
            is_visible: true,
            clicks: 0,
            ctr: 0,
            share_percent: 0,
          },
        ];
    return {
      profile_id: empty ? null : 42,
      username: empty ? null : "creator",
      range: range(days),
      include_bots: bots,
      page_views: views,
      block_clicks: clicks,
      engagement_rate: views ? (clicks / views) * 100 : null,
      known_bot_views: empty ? 0 : 1,
      known_bot_block_clicks: empty ? 0 : 2,
      bot_views_excluded: empty || bots ? 0 : 1,
      bot_block_clicks_excluded: empty || bots ? 0 : 2,
      daily: dates(days).map((date, i) => ({
        date,
        page_views: i === days - 1 ? views : 0,
        block_clicks: i === days - 1 ? clicks : 0,
      })),
      referrers: bucket("host", views, true),
      source_apps: bucket("app", views, true),
      devices: { device_type: bucket("label", views, true), os: bucket("label", views, true) },
      countries: bucket("country", views, true),
      blocks,
      top_blocks: blocks.slice(0, 1),
      unattributed_block_clicks: empty ? 0 : 1,
      definitions,
    };
  }
  const requests = [];
  let failure = 0,
    emptyBio = false,
    malformed = false;
  globalThis.fetch = async (path, init) => {
    requests.push(path);
    assert.equal(init.credentials, "same-origin");
    assert.equal(init.cache, "no-store");
    assert.ok(init.signal);
    assert.ok(matchResource("GET", path), path);
    if (failure) {
      return Response.json({ detail: "Report temporarily unavailable" }, { status: failure });
    }
    const url = new URL(path, "http://localhost"),
      params = url.searchParams;
    const days = (Date.parse(params.get("to")) - Date.parse(params.get("from"))) / 86400000 + 1;
    const bots = params.get("include_bots") === "true";
    let value;
    if (url.pathname.endsWith("/analytics/overview")) {
      const link = linkReport(30, false);
      value = {
        range: link.range,
        total_links: 4,
        active_links: 3,
        disabled_links: 1,
        total_clicks: 20,
        bio_page_views: 2,
        today_clicks: 10,
        yesterday_clicks: 0,
        daily: link.daily.slice(-7),
        top_links: link.top_links,
        deep_link: link.deep_link,
        include_bots: false,
        known_bot_clicks: 2,
        bot_clicks_excluded: 2,
        definitions,
      };
    } else if (url.pathname.endsWith("/bio/analytics")) {
      value = bioReport(days, bots, emptyBio);
    } else {
      value = linkReport(days, bots);
      if (/\/links\/\d+\/analytics$/.test(url.pathname)) {
        delete value.top_links;
        Object.assign(value, {
          short_code: "one",
          original_url: "https://example.com",
          created_at: "2026-12-01T00:00:00Z",
        });
      }
      if (url.pathname.endsWith("/report")) {
        const selected = /\/campaigns\/(\d+)\/report$/.exec(url.pathname);
        const after = Number(params.get("after_id"));
        assert.equal(params.get("limit"), "25");
        Object.assign(value, {
          campaign_id: selected ? Number(selected[1]) : null,
          campaign_name: selected ? "Launch" : null,
          total_links: 2,
          links: after
            ? [{ id: 9, short_code: "zero", title: null, clicks: 0, campaign_id: 5 }]
            : [
                {
                  id: 7,
                  short_code: "one",
                  title: "Link",
                  clicks: value.total_clicks,
                  campaign_id: 5,
                },
              ],
          next_after_id: after ? null : 7,
        });
      }
    }
    if (malformed) {
      value.daily[0].date = "2026-99-99";
    }
    return Response.json(value);
  };

  let cases = 0;
  const signal = new AbortController().signal;
  for (const days of [7, 30, 90]) {
    for (const includeBots of [false, true]) {
      for (const [scope, entity] of [
        ["links", "all"],
        ["links", "7"],
        ["campaigns", "all"],
        ["campaigns", "5"],
        ["bio", "all"],
      ]) {
        const filters = { scope, range: days, entity, includeBots };
        const report = await api.getAnalytics(filters, signal, "Selected link", 0, now);
        assert.equal(report.kind, scope);
        assert.equal(report.daily.length, days);
        assert.equal(report.daily[0].date, range(days).from);
        assert.equal(report.includeBots, includeBots);
        assert.equal(
          report.daily.reduce((n, row) => n + row.primary, 0),
          report.primary,
        );
        assert.equal(
          report.primary,
          scope === "bio" ? (includeBots ? 3 : 2) : includeBots ? 12 : 10,
        );
        if (scope === "bio") {
          assert.equal(report.secondary, includeBots ? 6 : 4);
          assert.equal(report.engagementRate, 200);
          assert.equal(report.unattributedClicks, 1);
          assert.equal(report.blocks.length, 2);
        } else {
          assert.equal(report.secondary, 6);
          assert.equal(report.deepLink.web, 4);
          assert.equal(report.deepLink.successEstimate, 83.33);
          assert.notEqual(report.referrers[0].key, report.referrers[1].key);
          assert.equal(report.referrers[2].label, "Direct / unknown");
          if (scope === "links" && entity === "7") {
            assert.equal(report.items[0].label, "Selected link");
          }
          if (scope === "campaigns") {
            const page = await api.getAnalytics(
              filters,
              signal,
              undefined,
              report.nextAfterId,
              now,
            );
            assert.equal(page.members[0].clicks, 0);
            assert.equal(page.totalLinks, report.totalLinks);
            assert.deepEqual(page.items, report.items);
            assert.equal(page.nextAfterId, null);
          }
        }
        cases++;
      }
    }
  }
  const overview = await api.getOverview(signal);
  assert.equal(overview.totalClicks, 20);
  assert.equal(
    overview.daily.reduce((n, row) => n + row.primary, 0),
    10,
  ); // 7 days != 30-day total
  assert.equal(overview.yesterdayClicks, 0);
  const bioFilters = { scope: "bio", range: 7, entity: "all", includeBots: false };
  const bio = await api.getAnalytics(bioFilters, signal, undefined, 0, now);
  const bioMarkup = renderToStaticMarkup(React.createElement(BioBlockTable, { report: bio }));
  assert.match(bioMarkup, /150\.0%/);
  assert.match(bioMarkup, /Hidden/);
  assert.match(bioMarkup, /Unattributed clicks: 1/);
  emptyBio = true;
  const empty = await api.getAnalytics(bioFilters, signal, undefined, 0, now);
  assert.equal(empty.profileId, null);
  assert.equal(empty.engagementRate, null);
  assert.equal(empty.primary, 0);
  assert.equal(formatRate(null), "—");
  assert.equal(formatRate(200), "200.0%");
  const emptyMarkup = renderToStaticMarkup(React.createElement(BioBlockTable, { report: empty }));
  assert.match(emptyMarkup, /No views: CTR unavailable/);

  const linksFilters = { scope: "links", range: 7, entity: "all", includeBots: false };
  const link = await api.getAnalytics(linksFilters, signal, undefined, 0, now);
  const noEstimate = renderToStaticMarkup(
    React.createElement(RoutingBreakdown, {
      funnel: { ...link.deepLink, eligible: 0, successEstimate: null },
    }),
  );
  assert.match(noEstimate, /Estimated routing success/);
  assert.match(noEstimate, /—/);
  const ranking = renderToStaticMarkup(
    React.createElement(RankingCard, { items: [], total: 0, isBio: false }),
  );
  assert.match(ranking, /No ranked clicks/);
  const campaigns = { ...linksFilters, scope: "campaigns" };
  const campaign = await api.getAnalytics(campaigns, signal, undefined, 0, now);
  const members = renderToStaticMarkup(
    React.createElement(CampaignMembers, {
      report: campaign,
      filters: campaigns,
      ownerKey: "owner",
    }),
  );
  assert.match(members, /2 current members/);
  assert.match(members, /Next page/);
  const initial = renderToStaticMarkup(
    React.createElement(AnalyticsPage, {
      ownerKey: "owner",
      refreshRevision: 0,
      onNavigate: () => {},
    }),
  );
  assert.match(initial, /Loading analytics report/);
  assert.doesNotMatch(initial, /Example daily activity/);
  assert.match(initial, /CSV export · Coming soon/);
  assert.match(
    initial,
    /disabled=""[^>]*title="Live CSV export — Coming soon"|title="Live CSV export — Coming soon"[^>]*disabled=""/,
  );
  assert.match(
    exampleAnalyticsCsv(linksFilters, getExampleAnalytics(linksFilters)),
    /EXAMPLE DATA ONLY/,
  );
  assert.throws(
    () => api.reportPath({ ...linksFilters, entity: "../bio" }, 0, now),
    /Invalid report identifier/,
  );
  assert.throws(
    () => api.parseReport({ ...linkReport(7, false), total_clicks: 999 }, linksFilters),
    /report totals/,
  );
  assert.throws(
    () => api.parseReport({ ...linkReport(7, false), include_bots: true }, linksFilters),
    /bot filter/,
  );
  malformed = true;
  await assert.rejects(
    api.getAnalytics(linksFilters, signal, undefined, 0, now),
    /Invalid analytics response/,
  );
  malformed = false;
  failure = 503;
  await assert.rejects(api.getAnalytics(linksFilters, signal, undefined, 0, now), {
    status: 503,
    message: "Report temporarily unavailable",
  });
  failure = 404;
  await assert.rejects(
    api.getAnalytics({ ...linksFilters, entity: "7" }, signal, undefined, 0, now),
    { status: 404 },
  );
  assert.ok(requests.some((path) => path.includes("/campaigns/5/report")));
  assert.ok(requests.some((path) => path.includes("/links/7/analytics")));
  assert.ok(requests.some((path) => path.includes("/analytics/overview")));
  console.log(
    `Analytics: ${cases} scope/range/bot combinations, overview, campaign pagination, bio edge cases, rendering and error contracts passed.`,
  );
} finally {
  globalThis.fetch = originalFetch;
  await vite.close();
}
