import { downloadResource } from "@/lib/resource-client";
import { reportPath } from "@/lib/analytics-client";
import { useCallback, useMemo, useState } from "react";
import {
  ArrowDownToLine,
  BarChart3,
  CalendarDays,
  Link2,
  RefreshCw,
  Smartphone,
  Workflow,
} from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { BrandLoader } from "@/components/ui/brand-loader";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { toast } from "@/lib/toast";
import { analyticsDates, getAnalytics } from "@/lib/analytics-client";
import type { AnalyticsRange, AnalyticsScope, ReportFilters } from "@/lib/analytics-client";
import { AnalyticsReportContent } from "./AnalyticsReportContent";
import type { AnalyticsData } from "./AnalyticsReportContent";
import { AnalyticsCampaignFilter, AnalyticsLinkFilter } from "./AnalyticsEntityFilter";
import type { ReportEntity } from "./AnalyticsEntityFilter";
import {
  exampleAnalyticsCsv,
  formatReportDate,
  getExampleAnalytics,
  SAMPLE_CAMPAIGNS,
  SAMPLE_LINKS,
} from "./analytics-model";
import { useResourceQuery } from "@/lib/hooks/use-resource-query";

const scopes: { id: AnalyticsScope; label: string; icon: typeof Link2 }[] = [
  { id: "links", label: "Smart links", icon: Link2 },
  { id: "bio", label: "Bio page", icon: Smartphone },
  { id: "campaigns", label: "Campaigns", icon: Workflow },
];
const ALL: ReportEntity = { id: "all", label: "All" };
type Props = {
  ownerKey: string;
  refreshRevision: number;
  onNavigate: (path: string) => void;
  defaultRange?: AnalyticsRange;
  defaultIncludeBots?: boolean;
};

export function AnalyticsPage({
  ownerKey,
  refreshRevision,
  onNavigate,
  defaultRange = 30,
  defaultIncludeBots = false,
}: Props) {
  const [preview, setPreview] = useState(false);
  const [scope, setScope] = useState<AnalyticsScope>("links");
  const [range, setRange] = useState<AnalyticsRange>(defaultRange);
  const [selected, setSelected] = useState<ReportEntity>(ALL);
  const [includeBots, setIncludeBots] = useState(defaultIncludeBots);
  const entity = selected.id;
  const filters: ReportFilters = { scope, range, entity, includeBots };
  const { from, to } = analyticsDates(range);
  const load = useCallback(
    (signal: AbortSignal) =>
      getAnalytics(
        { scope, range, entity, includeBots },
        signal,
        selected.label,
        0,
        new Date(to + "T12:00:00+05:30"),
      ),
    [scope, range, entity, includeBots, selected.label, to],
  );
  const key = JSON.stringify([
    ownerKey,
    refreshRevision,
    scope,
    from,
    to,
    entity,
    includeBots,
    selected.label,
  ]);
  const { query, refresh } = useResourceQuery(preview ? null : key, load);
  const example = useMemo(
    () => (preview ? getExampleAnalytics({ scope, range, entity, includeBots }) : undefined),
    [preview, scope, range, entity, includeBots],
  );
  const live = !preview && query.status === "ready" ? query.data : undefined;
  const source: AnalyticsData | undefined = example
    ? { kind: "example", report: example }
    : live
      ? { kind: "live", report: live }
      : undefined;
  const report = source?.report;
  const isBio = scope === "bio";
  const firstDate = report?.daily[0]?.date;
  const lastDate = report?.daily.at(-1)?.date;
  const sampleEntities = scope === "links" ? SAMPLE_LINKS : SAMPLE_CAMPAIGNS;
  function changeScope(value: AnalyticsScope) {
    setScope(value);
    setSelected(ALL);
  }
  function selectPreview(value: boolean) {
    if (value === preview) {
      return;
    }
    setPreview(value);
    setSelected(ALL);
    if (!value) {
      refresh();
    }
  }
  function exportCsv() {
    if (!preview) {
      const [path, queryString] = reportPath(filters).split("?");
      const params = new URLSearchParams(queryString);
      params.delete("limit");
      params.delete("after_id");
      void downloadResource(`${path}.csv?${params}`, `linkpulse-${scope}-${range}d.csv`).catch((error: Error) => toast.error("Could not download report", error.message));
      return;
    }
    if (!example) return;
    const url = URL.createObjectURL(
      new Blob([exampleAnalyticsCsv(filters, example)], { type: "text/csv;charset=utf-8;" }),
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `linkpulse-example-${scope}-${range}d.csv`;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success("Example report prepared", "The CSV contains illustrative data only.");
  }
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold tracking-[0.1em] text-primary uppercase">
              Creator insights
            </span>
            <Badge variant="outline" className="border-[#d8e4ff] bg-[#f5f8ff] text-primary">
              {preview ? "Example data" : live ? "Your data" : "Live reporting"}
            </Badge>
          </div>
          <h1 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-tight tracking-[-0.055em]">
            Analytics
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Understand where your audience comes from and what inspires their next click.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!preview && (
            <Button variant="outline" onClick={refresh} disabled={query.status === "loading"}>
              <RefreshCw />
              Refresh
            </Button>
          )}
          <Button
            variant="outline"
            disabled={!preview && !live}
            onClick={exportCsv}
          >
            <ArrowDownToLine />
            {preview ? "Export example CSV" : "Export CSV"}
          </Button>
        </div>
      </div>
      <Card className="gap-0 overflow-hidden py-0 shadow-none">
        <CardHeader className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-5">
          <div role="group" aria-label="Analytics sections" className="flex flex-wrap gap-1">
            {scopes.map(({ id, label, icon: Icon }) => (
              <Button
                key={id}
                variant="ghost"
                size="sm"
                aria-pressed={scope === id}
                onClick={() => changeScope(id)}
                className={scope === id ? "bg-[#edf3ff] text-primary" : "text-muted-foreground"}
              >
                <Icon />
                {label}
              </Button>
            ))}
          </div>
          <div
            role="group"
            aria-label="Analytics data source"
            className="flex gap-1 rounded-lg border border-border bg-[#f8f9fb] p-1"
          >
            <Button
              variant="ghost"
              size="sm"
              aria-pressed={!preview}
              onClick={() => selectPreview(false)}
              className={!preview ? "bg-white text-primary shadow-xs" : "text-muted-foreground"}
            >
              Your data
            </Button>
            <Button
              variant="ghost"
              size="sm"
              aria-pressed={preview}
              onClick={() => selectPreview(true)}
              className={preview ? "bg-white text-primary shadow-xs" : "text-muted-foreground"}
            >
              Example preview
            </Button>
          </div>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3 px-4 py-3.5 sm:px-5">
          <CalendarDays size={16} className="text-muted-foreground" />
          <NativeSelect
            value={range}
            aria-label="Date range"
            onChange={(event) => setRange(Number(event.target.value) as AnalyticsRange)}
          >
            <NativeSelectOption value={7}>Last 7 days</NativeSelectOption>
            <NativeSelectOption value={30}>Last 30 days</NativeSelectOption>
            <NativeSelectOption value={90}>Last 90 days</NativeSelectOption>
          </NativeSelect>
          {!isBio &&
            (preview ? (
              <NativeSelect
                value={entity}
                aria-label={scope === "links" ? "Select smart link" : "Select campaign"}
                onChange={(event) => {
                  const id = event.target.value;
                  setSelected(sampleEntities.find((item) => item.id === id) ?? ALL);
                }}
              >
                <NativeSelectOption value="all">
                  {scope === "links" ? "All smart links" : "All campaigns"}
                </NativeSelectOption>
                {sampleEntities.map((item) => (
                  <NativeSelectOption key={item.id} value={item.id}>
                    {item.label}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            ) : scope === "links" ? (
              <AnalyticsLinkFilter
                key={refreshRevision}
                selected={selected}
                onChange={setSelected}
              />
            ) : (
              <AnalyticsCampaignFilter
                ownerKey={JSON.stringify([ownerKey, refreshRevision])}
                selected={selected}
                onChange={setSelected}
              />
            ))}
          <label className="ml-auto flex cursor-pointer items-center gap-2 text-xs font-medium text-muted-foreground">
            <input
              type="checkbox"
              role="switch"
              checked={includeBots}
              onChange={(event) => setIncludeBots(event.target.checked)}
              className="size-4 accent-primary"
            />
            Include known bots
          </label>
        </CardContent>
        <div className="border-t border-border bg-[#fafbfc] px-4 py-2.5 text-xs leading-5 text-muted-foreground sm:px-5">
          {preview
            ? "Illustrative data only · Not your actual performance. "
            : "Recorded requests, not unique people. "}
          {firstDate && lastDate
            ? `${formatReportDate(firstDate)} – ${formatReportDate(lastDate)} · Asia/Kolkata.`
            : "Asia/Kolkata."}
          {!preview && " Today may be incomplete."}
          {scope === "campaigns" && " Campaign reports use current link membership."}
        </div>
      </Card>
      {!source ? (
        query.status === "error" ? (
          <Card className="py-5 shadow-none">
            <CardContent className="flex flex-col items-center gap-3 text-center">
              <p role="alert" className="text-sm font-medium">
                {query.message}
              </p>
              <Button variant="outline" onClick={refresh}>
                Retry report
              </Button>
            </CardContent>
          </Card>
        ) : (
          <BrandLoader label="Loading analytics report" />
        )
      ) : (
        <AnalyticsReportContent
          source={source}
          filters={filters}
          ownerKey={ownerKey}
          reportKey={key}
          onNavigate={onNavigate}
        />
      )}
      <div className="flex flex-wrap items-center gap-2 text-[11px] leading-5 text-muted-foreground">
        <span className="grid size-6 shrink-0 place-items-center rounded-md bg-[#edf3ff] text-primary">
          <BarChart3 size={14} />
        </span>
        Recorded requests are not unique people. Bot detection and geographic data are approximate.
      </div>
    </div>
  );
}
