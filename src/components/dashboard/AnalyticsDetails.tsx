import { useCallback, useState } from "react";
import type { ReactNode } from "react";
import { ArrowUpRight, Globe2, Link2, Smartphone, UsersRound } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { BrandLoader } from "@/components/ui/brand-loader";
import { getAnalytics } from "@/lib/analytics-client";
import type { Breakdown, DeepLinkReport, LiveReport, ReportFilters } from "@/lib/analytics-client";
import { analyticsNumber, formatRate, percent } from "./analytics-model";
import { useResourceQuery } from "@/lib/hooks/use-resource-query";

const fmt = (value: number) => analyticsNumber.format(value);

export function BreakdownCard({
  title,
  description,
  icon,
  rows,
  total,
}: {
  title: string;
  description: string;
  icon: ReactNode;
  rows: Breakdown[];
  total: number;
}) {
  return (
    <Card className="gap-4 py-5 shadow-none">
      <CardHeader className="gap-2 px-4 sm:px-5">
        <div className="flex items-center gap-2">
          <span className="grid size-8 shrink-0 place-items-center rounded-md bg-[#edf3ff] text-primary">
            {icon}
          </span>
          <CardTitle className="font-display text-base tracking-tight">{title}</CardTitle>
        </div>
        <CardDescription className="text-xs leading-5">{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 px-4 sm:px-5">
        {rows.length ? (
          rows.map((row, index) => (
            <div key={row.key} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="min-w-0 truncate font-medium" title={row.label}>
                  {row.label}
                </span>
                <span className="shrink-0 text-muted-foreground tabular-nums">
                  {fmt(row.value)} · {percent(row.value, total)}%
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-[#edf0f5]" aria-hidden="true">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${total ? Math.min(100, (row.value / total) * 100) : 0}%`,
                    backgroundColor: ["#255de8", "#7898ed", "#a2b9f2", "#c3d1f0"][index % 4],
                  }}
                />
              </div>
            </div>
          ))
        ) : (
          <p className="rounded-lg border border-dashed border-border bg-[#fafbfc] p-4 text-center text-xs text-muted-foreground">
            No recorded events in this period.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export function TrafficBreakdowns({
  report,
  primary,
  isBio,
  live,
}: {
  report: {
    sources: Breakdown[];
    referrers: Breakdown[];
    devices: Breakdown[];
    countries: Breakdown[];
  };
  primary: number;
  isBio: boolean;
  live?: LiveReport;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <BreakdownCard
        title="Source apps"
        icon={<UsersRound size={17} />}
        description={`Where your ${isBio ? "page views" : "recorded clicks"} came from.`}
        rows={report.sources}
        total={primary}
      />
      <BreakdownCard
        title="Referrers"
        icon={<Link2 size={17} />}
        description="Recorded referring host, or direct/unknown."
        rows={report.referrers}
        total={primary}
      />
      <BreakdownCard
        title="Devices"
        icon={<Smartphone size={17} />}
        description="Device categories, not unique people."
        rows={report.devices}
        total={primary}
      />
      <BreakdownCard
        title="Countries"
        icon={<Globe2 size={17} />}
        description="Approximate country from available infrastructure data."
        rows={report.countries}
        total={primary}
      />
      {live && (
        <BreakdownCard
          title="Operating systems"
          icon={<Smartphone size={17} />}
          description="Recorded operating system categories."
          rows={live.os}
          total={primary}
        />
      )}
      {live && live.kind !== "bio" && (
        <BreakdownCard
          title="Browsers"
          icon={<Globe2 size={17} />}
          description="Recorded browser families."
          rows={live.browsers}
          total={primary}
        />
      )}
    </div>
  );
}

export function RankingCard({
  items,
  total,
  isBio,
  onNavigate,
  unattributed = 0,
}: {
  items: Breakdown[];
  total: number;
  isBio: boolean;
  onNavigate?: () => void;
  unattributed?: number;
}) {
  return (
    <Card className="gap-0 overflow-hidden py-0 shadow-none">
      <CardHeader className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-4 sm:px-5">
        <div>
          <CardTitle className="font-display text-base tracking-tight">
            {isBio ? "Top bio blocks" : "Top smart links"}
          </CardTitle>
          <CardDescription className="mt-1.5 text-xs">
            {isBio ? "Recorded block clicks" : "Recorded clicks by destination"}
          </CardDescription>
        </div>
        {onNavigate && (
          <Button variant="ghost" size="sm" className="text-primary" onClick={onNavigate}>
            Manage {isBio ? "bio" : "links"}
            <ArrowUpRight />
          </Button>
        )}
      </CardHeader>
      <Table className="min-w-[300px]" aria-label={isBio ? "Top bio blocks" : "Top smart links"}>
        <TableHeader className="bg-[#fafbfc]">
          <TableRow>
            <TableHead className="px-4">{isBio ? "Block" : "Link"}</TableHead>
            <TableHead className="text-right">Clicks</TableHead>
            <TableHead className="pr-4 text-right">Share</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.key}>
              <TableCell
                className="max-w-[180px] truncate px-4 py-3.5 text-xs font-medium"
                title={item.label}
              >
                {item.label}
              </TableCell>
              <TableCell className="text-right text-xs tabular-nums">{fmt(item.value)}</TableCell>
              <TableCell className="pr-4 text-right text-xs text-muted-foreground">
                {percent(item.value, total)}%
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {!items.length && (
        <CardContent className="py-5 text-center text-xs text-muted-foreground">
          No ranked clicks in this period.
        </CardContent>
      )}
      {isBio && unattributed > 0 && (
        <CardContent className="border-t border-border py-3 text-xs text-muted-foreground">
          Unattributed block clicks: {fmt(unattributed)} (deleted or missing blocks).
        </CardContent>
      )}
    </Card>
  );
}

type Metric = { label: string; value: number | string };
export function MetricList({
  title,
  description,
  metrics,
  note,
}: {
  title: string;
  description: string;
  metrics: Metric[];
  note: string;
}) {
  return (
    <Card className="gap-4 py-5 shadow-none">
      <CardHeader className="px-4 sm:px-5">
        <CardTitle className="font-display text-base tracking-tight">{title}</CardTitle>
        <CardDescription className="mt-1 text-xs leading-5">{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 px-4 sm:px-5">
        {metrics.map((item) => (
          <div
            key={item.label}
            className="flex items-center justify-between gap-2 rounded-md border border-border px-3 py-2.5"
          >
            <span className="text-xs font-medium">{item.label}</span>
            <span className="font-display text-base font-semibold tabular-nums">
              {typeof item.value === "number" ? fmt(item.value) : item.value}
            </span>
          </div>
        ))}
        <p className="text-[11px] leading-5 text-muted-foreground">{note}</p>
      </CardContent>
    </Card>
  );
}

export function RoutingBreakdown({ funnel }: { funnel: DeepLinkReport }) {
  return (
    <MetricList
      title="App-routing breakdown"
      description="Recorded attempts and subsequent funnel signals."
      metrics={[
        { label: "Eligible routing attempts", value: funnel.eligible },
        { label: "Android intents", value: funnel.androidIntent },
        { label: "iOS interstitials", value: funnel.iosInterstitial },
        { label: "Interstitial taps", value: funnel.interstitialTap },
        { label: "Web fallbacks", value: funnel.webFallback },
        { label: "Direct web redirects", value: funnel.web },
        { label: "Estimated routing success", value: formatRate(funnel.successEstimate) },
      ]}
      note="Success is a bounded estimate from attempts and uncorrelated fallbacks, not confirmed app opens. No eligible attempts means no estimate. Direct web redirects exclude known bots; these counts are not a partition of clicks."
    />
  );
}

export function BioBlockTable({ report }: { report: Extract<LiveReport, { kind: "bio" }> }) {
  return (
    <Card className="gap-0 overflow-hidden py-0 shadow-none">
      <CardHeader className="border-b border-border px-5 py-4">
        <CardTitle>All current bio blocks</CardTitle>
        <CardDescription>
          Includes hidden and zero-click blocks. CTR is recorded clicks ÷ page views, not a unique
          visitor conversion rate.
        </CardDescription>
      </CardHeader>
      <Table aria-label="Current bio block analytics">
        <TableHeader>
          <TableRow>
            <TableHead>Block</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Clicks</TableHead>
            <TableHead className="text-right">CTR</TableHead>
            <TableHead className="text-right">Share</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {report.blocks.map((block) => (
            <TableRow key={block.id}>
              <TableCell className="max-w-[200px] truncate" title={block.title}>
                {block.title}
              </TableCell>
              <TableCell>
                <Badge variant="outline">{block.visible ? "Visible" : "Hidden"}</Badge>
              </TableCell>
              <TableCell className="text-right tabular-nums">{fmt(block.clicks)}</TableCell>
              <TableCell className="text-right">{formatRate(block.ctr)}</TableCell>
              <TableCell className="text-right">{formatRate(block.share)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {!report.blocks.length && (
        <CardContent className="py-4 text-xs text-muted-foreground">No current blocks.</CardContent>
      )}
      <CardContent className="border-t border-border py-3 text-xs text-muted-foreground">
        Unattributed clicks: {fmt(report.unattributedClicks)} ·{" "}
        {report.primary === 0
          ? "No views: CTR unavailable."
          : "Share uses all recorded block clicks."}
      </CardContent>
    </Card>
  );
}

type CampaignReport = Extract<LiveReport, { kind: "campaigns" }>;
export function CampaignMembers({
  report,
  filters,
  ownerKey,
}: {
  report: CampaignReport;
  filters: ReportFilters;
  ownerKey: string;
}) {
  const [cursors, setCursors] = useState([0]);
  const afterId = cursors[cursors.length - 1];
  const { scope, range, entity, includeBots } = filters;
  const reportEnd = report.range.to;
  // Pin pagination to the first report's calendar window even across midnight.
  const load = useCallback(
    async (signal: AbortSignal) => {
      const page = await getAnalytics(
        { scope, range, entity, includeBots },
        signal,
        undefined,
        afterId,
        new Date(reportEnd + "T12:00:00+05:30"),
      );
      if (page.kind !== "campaigns") {
        throw new Error("Invalid campaign report.");
      }
      return page;
    },
    [scope, range, entity, includeBots, afterId, reportEnd],
  );
  const { query, refresh } = useResourceQuery(
    afterId
      ? JSON.stringify([ownerKey, scope, range, entity, includeBots, reportEnd, afterId])
      : null,
    load,
  );
  const page = afterId === 0 ? report : query.status === "ready" ? query.data : undefined;
  return (
    <Card className="gap-0 overflow-hidden py-0 shadow-none">
      <CardHeader className="border-b border-border px-5 py-4">
        <CardTitle>Campaign member links</CardTitle>
        <CardDescription>
          {fmt(report.totalLinks)} current members, including links with zero recorded clicks.
          Aggregates cover the entire selection.
        </CardDescription>
      </CardHeader>
      {page ? (
        <Table aria-label="Campaign member analytics">
          <TableHeader>
            <TableRow>
              <TableHead>Link</TableHead>
              <TableHead>Campaign ID</TableHead>
              <TableHead className="text-right">Clicks</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {page.members.map((member) => (
              <TableRow key={member.id}>
                <TableCell>
                  <span className="block font-medium">{member.title}</span>
                  <span className="text-xs text-muted-foreground">{member.shortCode}</span>
                </TableCell>
                <TableCell>{member.campaignId}</TableCell>
                <TableCell className="text-right tabular-nums">{fmt(member.clicks)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : query.status === "error" ? (
        <CardContent className="space-y-2 py-4">
          <p role="alert" className="text-xs">
            {query.message}
          </p>
          <Button variant="outline" size="sm" onClick={refresh}>
            Retry page
          </Button>
        </CardContent>
      ) : (
        <BrandLoader label="Loading campaign members" />
      )}
      {page && !page.members.length && (
        <CardContent className="py-4 text-xs text-muted-foreground">
          No members on this page.
        </CardContent>
      )}
      <CardContent className="flex items-center justify-between gap-2 border-t border-border py-3">
        <Button
          variant="outline"
          size="sm"
          disabled={cursors.length === 1}
          onClick={() => setCursors((previous) => previous.slice(0, -1))}
        >
          Previous
        </Button>
        <span className="text-xs text-muted-foreground">Page {cursors.length}</span>
        <Button
          variant="outline"
          size="sm"
          disabled={(page?.nextAfterId ?? null) === null}
          onClick={() => {
            const next = page?.nextAfterId;
            if (next !== null && next !== undefined) {
              setCursors((previous) => [...previous, next]);
            }
          }}
        >
          Next page
        </Button>
      </CardContent>
    </Card>
  );
}
