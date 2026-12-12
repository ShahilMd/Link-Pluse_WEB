import type { Breakdown, DailyPoint, ReportFilters } from "@/lib/analytics-client";
export type { AnalyticsScope, AnalyticsRange, Breakdown, DailyPoint } from "@/lib/analytics-client";
export type AnalyticsFilters = ReportFilters;

export const SAMPLE_LINKS = [
  { id: "video", label: "Latest video", campaign: "launch" },
  { id: "playlist", label: "Creator playlist", campaign: "community" },
  { id: "newsletter", label: "Newsletter", campaign: "launch" },
] as const;
export const SAMPLE_CAMPAIGNS = [
  { id: "launch", label: "Content launch" },
  { id: "community", label: "Community picks" },
] as const;
const SOURCES = ["Instagram", "Direct / unknown", "TikTok", "Facebook"] as const;
const REFERRERS = ["instagram.com", "Direct / unknown", "tiktok.com", "facebook.com"] as const;
const DEVICES = ["Mobile", "Desktop", "Tablet"] as const;
const COUNTRIES = ["India", "United States", "United Kingdom", "Unknown"] as const;
const BLOCKS = ["Latest video", "Social profiles", "Creator website"] as const;
const ANCHOR = Date.UTC(2026, 10, 30);
const DAY = 86400000;
const dateFormatter = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

export function formatReportDate(date: string) {
  return dateFormatter.format(new Date(date + "T00:00:00Z"));
}

function bucket(map: Map<string, number>, label: string, value: number) {
  map.set(label, (map.get(label) || 0) + value);
}
function ordered(map: Map<string, number>): Breakdown[] {
  return [...map]
    .map(([label, value]) => ({ key: label, label, value }))
    .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label));
}

/** A deterministic, synthetic dataset. No user events or network requests are read. */
export function getExampleAnalytics(filters: AnalyticsFilters) {
  const { scope, range, entity, includeBots } = filters;
  const daily: DailyPoint[] = [];
  const sources = new Map<string, number>(),
    referrers = new Map<string, number>(),
    devices = new Map<string, number>(),
    countries = new Map<string, number>(),
    items = new Map<string, number>();
  let primary = 0,
    secondary = 0,
    knownBots = 0,
    androidIntent = 0,
    iosInterstitial = 0,
    web = 0;
  for (let dayIndex = 90 - range; dayIndex < 90; dayIndex++) {
    const date = new Date(ANCHOR - (89 - dayIndex) * DAY).toISOString().slice(0, 10);
    const point = { date, primary: 0, secondary: 0 };
    if (scope === "bio") {
      for (let sourceIndex = 0; sourceIndex < SOURCES.length; sourceIndex++) {
        const views =
          12 + ((dayIndex * 17 + sourceIndex * 11) % 38) + Math.floor(dayIndex / 12) * 2;
        const botViews = (dayIndex + sourceIndex) % 4;
        const humanClicks = Math.floor(views * (0.29 + ((sourceIndex + dayIndex) % 4) * 0.045));
        const botClicks = Math.floor(botViews / 2);
        const totalViews = views + (includeBots ? botViews : 0);
        const totalClicks = humanClicks + (includeBots ? botClicks : 0);
        knownBots += botViews;
        point.primary += totalViews;
        point.secondary += totalClicks;
        bucket(sources, SOURCES[sourceIndex], totalViews);
        bucket(referrers, REFERRERS[(dayIndex + sourceIndex) % REFERRERS.length], totalViews);
        bucket(devices, DEVICES[(dayIndex + sourceIndex * 2) % DEVICES.length], views);
        if (includeBots) {
          bucket(devices, "Bot", botViews);
        }
        bucket(countries, COUNTRIES[(dayIndex + sourceIndex) % COUNTRIES.length], totalViews);
        const first = Math.floor(totalClicks * 0.5),
          second = Math.floor(totalClicks * 0.3);
        [first, second, totalClicks - first - second].forEach((count, index) =>
          bucket(items, BLOCKS[index], count),
        );
      }
    } else {
      SAMPLE_LINKS.forEach((link, linkIndex) => {
        if (
          entity !== "all" &&
          (scope === "links" ? link.id !== entity : link.campaign !== entity)
        ) {
          return;
        }
        SOURCES.forEach((source, sourceIndex) => {
          const clicks =
            4 +
            ((dayIndex * 13 + linkIndex * 7 + sourceIndex * 5) % 24) +
            Math.floor(dayIndex / 15);
          const botClicks = (dayIndex + linkIndex + sourceIndex) % 3;
          const android = Math.floor(clicks * 0.35),
            ios = Math.floor(clicks * 0.25);
          const total = clicks + (includeBots ? botClicks : 0);
          knownBots += botClicks;
          androidIntent += android;
          iosInterstitial += ios;
          web += clicks - android - ios;
          point.primary += total;
          point.secondary += android + ios;
          bucket(sources, source, total);
          bucket(
            referrers,
            REFERRERS[(dayIndex + sourceIndex + linkIndex) % REFERRERS.length],
            total,
          );
          bucket(devices, DEVICES[(dayIndex + sourceIndex + linkIndex) % DEVICES.length], clicks);
          if (includeBots) {
            bucket(devices, "Bot", botClicks);
          }
          bucket(
            countries,
            COUNTRIES[(dayIndex + sourceIndex * 2 + linkIndex) % COUNTRIES.length],
            total,
          );
          bucket(items, link.label, total);
        });
      });
    }
    primary += point.primary;
    secondary += point.secondary;
    daily.push(point);
  }
  return {
    daily,
    primary,
    secondary,
    knownBots,
    androidIntent,
    iosInterstitial,
    web,
    sources: ordered(sources),
    referrers: ordered(referrers),
    devices: ordered(devices),
    countries: ordered(countries),
    items: ordered(items),
  };
}

export type ExampleAnalytics = ReturnType<typeof getExampleAnalytics>;

export function percent(value: number, total: number) {
  return total ? Math.round((value / total) * 100) : 0;
}

function csvCell(value: string | number) {
  const text = String(value);
  const escaped = /^[=+\-@]/.test(text) ? "'" + text : text;
  return '"' + escaped.replaceAll('"', '""') + '"';
}

export function exampleAnalyticsCsv(filters: AnalyticsFilters, report: ExampleAnalytics) {
  const rows: (string | number)[][] = [
    ["EXAMPLE DATA ONLY — not real creator analytics"],
    [
      "Scope",
      filters.scope,
      "Filter",
      filters.entity,
      "Known bots included",
      filters.includeBots ? "yes" : "no",
    ],
    ["Timezone", "Asia/Kolkata", "Period ending", "2026-11-30"],
    [
      "Date",
      filters.scope === "bio" ? "Recorded page views" : "Recorded link clicks",
      filters.scope === "bio" ? "Recorded block clicks" : "App-routing attempts",
    ],
    ...report.daily.map((point) => [point.date, point.primary, point.secondary]),
  ];
  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

export const analyticsNumber = new Intl.NumberFormat("en");
export const formatRate = (value: number | null) => (value === null ? "—" : `${value.toFixed(1)}%`);
