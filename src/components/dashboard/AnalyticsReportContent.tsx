import { Bot, Eye, Globe2, Link2, MousePointerClick, Smartphone, TrendingUp } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { LiveReport, ReportFilters } from "@/lib/analytics-client";
import { AnalyticsTrend } from "./AnalyticsTrend";
import {
  BioBlockTable,
  CampaignMembers,
  MetricList,
  RankingCard,
  RoutingBreakdown,
  TrafficBreakdowns,
} from "./AnalyticsDetails";
import { analyticsNumber, formatRate } from "./analytics-model";
import type { ExampleAnalytics } from "./analytics-model";

export type AnalyticsData =
  { kind: "live"; report: LiveReport } | { kind: "example"; report: ExampleAnalytics };

type Props = {
  source: AnalyticsData;
  filters: ReportFilters;
  ownerKey: string;
  reportKey: string;
  onNavigate: (path: string) => void;
};

export function AnalyticsReportContent({
  source,
  filters,
  ownerKey,
  reportKey,
  onNavigate,
}: Props) {
  const report = source.report;
  const preview = source.kind === "example";
  const live = source.kind === "live" ? source.report : undefined;
  const example = source.kind === "example" ? source.report : undefined;
  const { scope, includeBots } = filters;
  const isBio = scope === "bio";
  const primaryLabel = isBio ? "Page views" : "Recorded clicks";
  const secondaryLabel = isBio ? "Block clicks" : "App-routing attempts";
  const primary = report.primary;
  const secondary = report.secondary;
  const engagement =
    live?.kind === "bio"
      ? live.engagementRate
      : example && example.primary > 0
        ? (example.secondary / example.primary) * 100
        : null;
  const web = live && live.kind !== "bio" ? live.deepLink.web : example?.web;
  const metricCards = [
    {
      label: primaryLabel,
      value: primary,
      detail: includeBots ? "Includes known bots" : "Known bots excluded",
      icon: isBio ? Eye : MousePointerClick,
      color: "bg-[#edf3ff] text-primary",
    },
    {
      label: secondaryLabel,
      value: secondary,
      detail: isBio ? "Recorded bio block interactions" : "Android intents + iOS interstitials",
      icon: isBio ? Link2 : Smartphone,
      color: "bg-[#edf7f4] text-[#317c60]",
    },
    {
      label: isBio ? "Views → clicks rate" : "Direct web redirects",
      value: isBio ? formatRate(engagement) : (web ?? "—"),
      detail: isBio ? "Block clicks divided by views" : "Non-bot requests routed directly to web",
      icon: isBio ? TrendingUp : Globe2,
      color: "bg-[#f3effc] text-[#7754b3]",
    },
    {
      label: isBio ? "Known bot views" : "Known bot clicks",
      value: report.knownBots,
      detail: includeBots ? "Included in the totals" : "Excluded from headline totals",
      icon: Bot,
      color: "bg-[#fff6e6] text-[#9a6419]",
    },
  ];
  return (
    <>
      {live?.kind === "bio" && live.profileId === null && (
        <Card className="py-4 shadow-none">
          <CardContent className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm">Claim your username to start collecting Bio page analytics.</p>
            <Button onClick={() => onNavigate("/dashboard/bio")}>Set up Bio page</Button>
          </CardContent>
        </Card>
      )}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metricCards.map(({ label, value, detail, icon: Icon, color }) => (
          <Card key={label} className="gap-3 py-4 shadow-none">
            <CardHeader className="flex items-center justify-between gap-2 px-4">
              <CardTitle className="text-xs font-medium sm:text-sm">{label}</CardTitle>
              <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${color}`}>
                <Icon size={18} />
              </span>
            </CardHeader>
            <CardContent className="px-4">
              <p className="font-display text-3xl font-semibold leading-none tracking-tight tabular-nums">
                {typeof value === "number" ? analyticsNumber.format(value) : value}
              </p>
              <p className="mt-2 text-[11px] leading-5 text-muted-foreground">{detail}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <AnalyticsTrend
        points={report.daily}
        primaryLabel={primaryLabel}
        secondaryLabel={secondaryLabel}
        example={preview}
      />
      <TrafficBreakdowns report={report} primary={primary} isBio={isBio} live={live} />
      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <RankingCard
          items={report.items}
          total={isBio ? secondary : primary}
          isBio={isBio}
          unattributed={live?.kind === "bio" ? live.unattributedClicks : 0}
          onNavigate={() => onNavigate(isBio ? "/dashboard/bio" : "/dashboard/links")}
        />
        {live && live.kind !== "bio" ? (
          <RoutingBreakdown funnel={live.deepLink} />
        ) : (
          <MetricList
            title={isBio ? "Bio engagement" : "App-routing breakdown"}
            description={
              isBio
                ? "Views and clicks are separate recorded event types."
                : "Routing attempts are not confirmed app opens."
            }
            metrics={
              isBio
                ? [
                    { label: "Page views", value: primary },
                    { label: "Block clicks", value: secondary },
                    ...(live?.kind === "bio"
                      ? [{ label: "Known bot block clicks", value: live.knownBotBlockClicks }]
                      : []),
                  ]
                : [
                    { label: "Android intents", value: example?.androidIntent ?? 0 },
                    { label: "iOS interstitials", value: example?.iosInterstitial ?? 0 },
                    { label: "Direct web redirects", value: example?.web ?? 0 },
                  ]
            }
            note={
              isBio
                ? "Clicks per view can exceed 100%. No views means no rate."
                : "No success percentage is inferred from example data."
            }
          />
        )}
      </div>
      {live?.kind === "bio" && <BioBlockTable report={live} />}
      {live?.kind === "campaigns" && (
        <CampaignMembers
          key={JSON.stringify([reportKey, live.range.to, live.members.map((member) => member.id)])}
          report={live}
          filters={filters}
          ownerKey={ownerKey}
        />
      )}
    </>
  );
}
