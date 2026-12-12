import { resource } from "./resource-client";
import { isRecord, isNonNegativeInteger } from "./response-validation";

export type AnalyticsScope = "links" | "campaigns" | "bio";
export type AnalyticsRange = 7 | 30 | 90;
export type ReportRange = { from: string; to: string; timezone: string };
export type ReportFilters = {
  scope: AnalyticsScope;
  range: AnalyticsRange;
  entity: string;
  includeBots: boolean;
};
export type DailyPoint = { date: string; primary: number; secondary: number };
export type Breakdown = { key: string; label: string; value: number };
export type RankedLink = { id: number; shortCode: string; title: string; clicks: number };
export type CampaignMember = RankedLink & { campaignId: number };
export type BioBlockReport = {
  id: number;
  title: string;
  type: string;
  visible: boolean;
  clicks: number;
  ctr: number | null;
  share: number;
};
export type DeepLinkReport = {
  eligible: number;
  androidIntent: number;
  iosInterstitial: number;
  interstitialTap: number;
  webFallback: number;
  web: number;
  successEstimate: number | null;
};
type ReportBase = {
  range: ReportRange;
  includeBots: boolean;
  primary: number;
  secondary: number;
  knownBots: number;
  daily: DailyPoint[];
  sources: Breakdown[];
  referrers: Breakdown[];
  devices: Breakdown[];
  os: Breakdown[];
  countries: Breakdown[];
  items: Breakdown[];
  definitions: Record<string, string>;
};
type LinkReportBase = ReportBase & {
  deepLink: DeepLinkReport;
  browsers: Breakdown[];
  botClicksExcluded: number;
};
export type LiveReport =
  | (LinkReportBase & { kind: "links" })
  | (LinkReportBase & {
      kind: "campaigns";
      campaignId: number | null;
      campaignName: string | null;
      totalLinks: number;
      members: CampaignMember[];
      nextAfterId: number | null;
    })
  | (ReportBase & {
      kind: "bio";
      profileId: number | null;
      username: string | null;
      engagementRate: number | null;
      knownBotBlockClicks: number;
      blocks: BioBlockReport[];
      unattributedClicks: number;
    });
export type OverviewReport = {
  range: ReportRange;
  totalLinks: number;
  activeLinks: number;
  disabledLinks: number;
  totalClicks: number;
  bioPageViews: number;
  todayClicks: number;
  yesterdayClicks: number;
  daily: DailyPoint[];
  topLinks: RankedLink[];
  deepLink: DeepLinkReport;
  knownBots: number;
};

const DAY = 86_400_000;
const localDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const iso = (time: number) => new Date(time).toISOString().slice(0, 10);
export function analyticsDates(days: AnalyticsRange, now = new Date()) {
  const parts = Object.fromEntries(
    localDate.formatToParts(now).map((part) => [part.type, part.value]),
  );
  const end = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day));
  return { from: iso(end - (days - 1) * DAY), to: iso(end) };
}

function invalid(field: string): never {
  throw new Error(`Invalid analytics response: ${field}.`);
}
function object(value: unknown, field: string): Record<string, unknown> {
  if (!isRecord(value)) {
    invalid(field);
  }
  return value;
}
function string(value: unknown, field: string): string {
  return typeof value === "string" ? value : invalid(field);
}
function nullableString(value: unknown, field: string) {
  return value === null ? null : string(value, field);
}
function count(value: unknown, field: string): number {
  return isNonNegativeInteger(value) ? value : invalid(field);
}
function id(value: unknown, field: string) {
  const number = count(value, field);
  return number > 0 ? number : invalid(field);
}
function nullableId(value: unknown, field: string) {
  return value === null ? null : id(value, field);
}
function bool(value: unknown, field: string): boolean {
  return typeof value === "boolean" ? value : invalid(field);
}
function rate(value: unknown, field: string, max = Infinity): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= max
    ? value
    : invalid(field);
}
function nullableRate(value: unknown, field: string, max = Infinity) {
  return value === null ? null : rate(value, field, max);
}
function array<T>(value: unknown, field: string, parse: (item: unknown) => T): T[] {
  if (!Array.isArray(value)) {
    invalid(field);
  }
  return value.map(parse);
}
function date(value: unknown): string {
  const text = string(value, "date");
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(text) ||
    !Number.isFinite(Date.parse(text)) ||
    iso(Date.parse(text)) !== text
  ) {
    invalid("date");
  }
  return text;
}
function reportRange(value: unknown): ReportRange {
  const v = object(value, "range");
  const from = date(v.from),
    to = date(v.to);
  if (v.timezone !== "Asia/Kolkata" || from > to || Date.parse(to) - Date.parse(from) >= 92 * DAY) {
    invalid("range");
  }
  return { from, to, timezone: v.timezone };
}
function daily(value: unknown, range: ReportRange, bio: boolean, days?: number): DailyPoint[] {
  const end = Date.parse(range.to);
  const length = days ?? (end - Date.parse(range.from)) / DAY + 1;
  const rows = array(value, "daily", (item) => {
    const v = object(item, "daily row");
    return {
      date: date(v.date),
      primary: count(v[bio ? "page_views" : "clicks"], "daily primary"),
      secondary: count(v[bio ? "block_clicks" : "app_routing_attempts"], "daily secondary"),
    };
  });
  if (
    rows.length !== length ||
    rows.some((row, index) => row.date !== iso(end - (length - index - 1) * DAY))
  ) {
    invalid("daily range");
  }
  return rows;
}
function breakdown(value: unknown, field: string, labelField: string, bio: boolean): Breakdown[] {
  return array(value, field, (item) => {
    const v = object(item, field);
    const raw = nullableString(v[labelField], labelField);
    const other = bool(v.is_other, "is_other");
    return {
      key: JSON.stringify([raw, other]),
      label: other
        ? "Other (remaining)"
        : (raw ??
          (field === "referrers" || field === "source_apps" ? "Direct / unknown" : "Unknown")),
      value: count(v[bio ? "views" : "clicks"], field),
    };
  });
}
function definitions(value: unknown) {
  return Object.fromEntries(
    Object.entries(object(value, "definitions")).map(([key, value]) => [
      key,
      string(value, "definition"),
    ]),
  );
}
function deepLink(value: unknown): DeepLinkReport {
  const v = object(value, "deep_link");
  return {
    eligible: count(v.eligible, "eligible"),
    androidIntent: count(v.android_intent, "android_intent"),
    iosInterstitial: count(v.ios_interstitial, "ios_interstitial"),
    interstitialTap: count(v.interstitial_tap, "interstitial_tap"),
    webFallback: count(v.web_fallback, "web_fallback"),
    web: count(v.direct_web_redirects, "direct_web_redirects"),
    successEstimate: nullableRate(v.success_estimate, "success_estimate", 100),
  };
}
function rankedLink(value: unknown): RankedLink {
  const v = object(value, "ranked link"),
    shortCode = string(v.short_code, "short_code");
  return {
    id: id(v.id, "link ID"),
    shortCode,
    title: nullableString(v.title, "title") || shortCode,
    clicks: count(v.clicks, "clicks"),
  };
}
function bioBlock(value: unknown): BioBlockReport {
  const v = object(value, "bio block"),
    type = string(v.type, "block type");
  return {
    id: id(v.id, "block ID"),
    type,
    title: nullableString(v.title, "title") || type.replaceAll("_", " "),
    visible: bool(v.is_visible, "is_visible"),
    clicks: count(v.clicks, "clicks"),
    ctr: nullableRate(v.ctr, "ctr"),
    share: rate(v.share_percent, "share_percent", 100),
  };
}
const rankedItems = (links: RankedLink[]): Breakdown[] =>
  links.map((link) => ({ key: String(link.id), label: link.title, value: link.clicks }));

export function reportPath(filters: ReportFilters, afterId = 0, now = new Date()) {
  const dates = analyticsDates(filters.range, now);
  const params = new URLSearchParams({ ...dates, include_bots: String(filters.includeBots) });
  const selected = filters.entity === "all" ? null : Number(filters.entity);
  if (
    selected !== null &&
    (!/^[1-9]\d*$/.test(filters.entity) || !Number.isSafeInteger(selected))
  ) {
    throw new Error("Invalid report identifier.");
  }
  if (filters.scope === "bio") {
    return `/bio/analytics?${params}`;
  }
  if (filters.scope === "links") {
    return `${selected === null ? "/analytics/links" : `/links/${selected}/analytics`}?${params}`;
  }
  params.set("limit", "25");
  params.set("after_id", String(count(afterId, "after_id")));
  return `/campaigns${selected === null ? "" : `/${selected}`}/report?${params}`;
}

export function parseReport(
  value: unknown,
  filters: ReportFilters,
  selectedLabel?: string,
): LiveReport {
  const v = object(value, "report"),
    range = reportRange(v.range),
    bio = filters.scope === "bio";
  const includeBots = bool(v.include_bots, "include_bots");
  if (includeBots !== filters.includeBots) {
    invalid("bot filter");
  }
  const devices = object(v.devices, "devices");
  const primary = count(v[bio ? "page_views" : "total_clicks"], "primary");
  const rows = daily(v.daily, range, bio);
  const base = {
    range,
    includeBots,
    primary,
    knownBots: count(v[bio ? "known_bot_views" : "known_bot_clicks"], "known bots"),
    daily: rows,
    sources: breakdown(v.source_apps, "source_apps", "app", bio),
    referrers: breakdown(v.referrers, "referrers", "host", bio),
    devices: breakdown(devices.device_type, "device_type", "label", bio),
    os: breakdown(devices.os, "os", "label", bio),
    countries: breakdown(v.countries, "countries", "country", bio),
    definitions: definitions(v.definitions),
  };
  const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
  if (
    sum(rows.map((row) => row.primary)) !== primary ||
    [base.sources, base.referrers, base.devices, base.os, base.countries].some(
      (dimension) => sum(dimension.map((bucket) => bucket.value)) !== primary,
    )
  ) {
    invalid("report totals");
  }
  if (bio) {
    const secondary = count(v.block_clicks, "block_clicks");
    if (sum(rows.map((row) => row.secondary)) !== secondary) {
      invalid("bio daily totals");
    }
    const blocks = array(v.blocks, "blocks", bioBlock),
      top = array(v.top_blocks, "top_blocks", bioBlock);
    count(v.bot_views_excluded, "bot_views_excluded");
    count(v.bot_block_clicks_excluded, "bot_block_clicks_excluded");
    return {
      ...base,
      kind: "bio",
      secondary,
      profileId: nullableId(v.profile_id, "profile_id"),
      username: nullableString(v.username, "username"),
      engagementRate: nullableRate(v.engagement_rate, "engagement_rate"),
      knownBotBlockClicks: count(v.known_bot_block_clicks, "known_bot_block_clicks"),
      blocks,
      unattributedClicks: count(v.unattributed_block_clicks, "unattributed_block_clicks"),
      items: top.map((block) => ({
        key: String(block.id),
        label: block.title,
        value: block.clicks,
      })),
    };
  }
  const funnel = deepLink(v.deep_link);
  if (sum(rows.map((row) => row.secondary)) !== funnel.eligible) {
    invalid("routing totals");
  }
  const links = {
    ...base,
    secondary: funnel.eligible,
    deepLink: funnel,
    browsers: breakdown(devices.browser, "browser", "label", false),
    botClicksExcluded: count(v.bot_clicks_excluded, "bot_clicks_excluded"),
  };
  if (filters.scope === "campaigns") {
    const campaignId = nullableId(v.campaign_id, "campaign_id");
    if (campaignId !== (filters.entity === "all" ? null : Number(filters.entity))) {
      invalid("campaign identity");
    }
    return {
      ...links,
      kind: "campaigns",
      campaignId,
      campaignName: nullableString(v.campaign_name, "campaign_name"),
      totalLinks: count(v.total_links, "total_links"),
      items: rankedItems(array(v.top_links, "top_links", rankedLink)),
      members: array(v.links, "links", (item) => ({
        ...rankedLink(item),
        campaignId: id(object(item, "member").campaign_id, "campaign_id"),
      })),
      nextAfterId: nullableId(v.next_after_id, "next_after_id"),
    };
  }
  const items =
    filters.entity === "all"
      ? rankedItems(array(v.top_links, "top_links", rankedLink))
      : (() => {
          const code = string(v.short_code, "short_code");
          string(v.original_url, "original_url");
          string(v.created_at, "created_at");
          return primary > 0
            ? [{ key: filters.entity, label: selectedLabel || code, value: primary }]
            : [];
        })();
  return { ...links, kind: "links", items };
}

export function getAnalytics(
  filters: ReportFilters,
  signal?: AbortSignal,
  selectedLabel?: string,
  afterId = 0,
  now = new Date(),
) {
  const path = reportPath(filters, afterId, now);
  const expected = analyticsDates(filters.range, now);
  return resource(
    path,
    (value) => {
      const report = parseReport(value, filters, selectedLabel);
      if (report.range.from !== expected.from || report.range.to !== expected.to) {
        invalid("requested range");
      }
      if (
        report.kind === "campaigns" &&
        (report.members.some((member) => member.id <= afterId) ||
          (report.nextAfterId !== null && report.nextAfterId <= afterId))
      ) {
        invalid("member pagination");
      }
      return report;
    },
    { signal },
  );
}

export function parseOverview(value: unknown): OverviewReport {
  const v = object(value, "overview"),
    range = reportRange(v.range);
  if (v.include_bots !== false) {
    invalid("overview bot filter");
  }
  count(v.bot_clicks_excluded, "bot_clicks_excluded");
  definitions(v.definitions);
  return {
    range,
    totalLinks: count(v.total_links, "total_links"),
    activeLinks: count(v.active_links, "active_links"),
    disabledLinks: count(v.disabled_links, "disabled_links"),
    totalClicks: count(v.total_clicks, "total_clicks"),
    bioPageViews: count(v.bio_page_views, "bio_page_views"),
    todayClicks: count(v.today_clicks, "today_clicks"),
    yesterdayClicks: count(v.yesterday_clicks, "yesterday_clicks"),
    daily: daily(v.daily, range, false, 7),
    topLinks: array(v.top_links, "top_links", rankedLink),
    deepLink: deepLink(v.deep_link),
    knownBots: count(v.known_bot_clicks, "known_bot_clicks"),
  };
}
export const getOverview = (signal?: AbortSignal) =>
  resource("/analytics/overview", parseOverview, { signal });
