import { lazy, Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Activity, ChartNoAxesCombined } from "@/components/icons";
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
import { formatReportDate } from "./analytics-model";
import type { DailyPoint } from "./analytics-model";

const EChartsPayoutsLineChart = lazy(() =>
  import("@/components/evilcharts/blocks/payouts-echarts-line-chart").then((module) => ({
    default: module.EChartsPayoutsLineChart,
  })),
);

type Props = {
  points?: DailyPoint[];
  primaryLabel: string;
  secondaryLabel: string;
  onPreview?: () => void;
  example?: boolean;
  loading?: boolean;
  title?: string;
  description?: string;
};

export function AnalyticsTrend({
  points,
  primaryLabel,
  secondaryLabel,
  onPreview,
  example = false,
  loading = false,
  title = "Activity over time",
  description = "Daily recorded events, grouped by Asia/Kolkata calendar day.",
}: Props) {
  return (
    <Card className="gap-4 py-5 shadow-none">
      <CardHeader className="flex flex-wrap items-start justify-between gap-3 px-4 sm:px-5">
        <div>
          <CardTitle className="flex items-center gap-2 font-display text-lg tracking-tight">
            <Activity size={18} className="text-primary" /> {title}
          </CardTitle>
          <CardDescription className="mt-1.5 text-xs leading-5">{description}</CardDescription>
        </div>
        {example && (
          <Badge variant="outline" className="border-[#d8e4ff] bg-[#f5f8ff] text-primary">
            Example data
          </Badge>
        )}
      </CardHeader>
      <CardContent className="px-4 sm:px-5">
        {loading ? (
          <Skeleton
            aria-label="Loading activity report"
            className="h-[260px] w-full sm:h-[320px]"
          />
        ) : points ? (
          <>
            <div className="mb-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <i className="size-2.5 rounded-full bg-primary" />
                {primaryLabel}
              </span>
              <span className="flex items-center gap-1.5">
                <i className="size-2.5 rounded-full bg-[#16a085]" />
                {secondaryLabel}
              </span>
            </div>
            <div className="rounded-lg border border-border bg-[#fcfdff] p-2">
              <Suspense
                fallback={
                  <Skeleton
                    aria-label="Loading activity chart"
                    className="h-[260px] w-full sm:h-[320px]"
                  />
                }
              >
                <EChartsPayoutsLineChart
                  data={points}
                  primaryLabel={primaryLabel}
                  secondaryLabel={secondaryLabel}
                  formatDate={formatReportDate}
                  example={example}
                />
              </Suspense>
            </div>
            <details className="mt-3 rounded-lg border border-border">
              <summary className="cursor-pointer px-3 py-2.5 text-xs font-medium text-muted-foreground">
                View daily values
              </summary>
              <div className="max-h-64 overflow-y-auto border-t border-border">
                <Table aria-label={example ? "Example daily activity" : "Recorded daily activity"}>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead className="text-right">{primaryLabel}</TableHead>
                      <TableHead className="text-right">{secondaryLabel}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {points.map((point) => (
                      <TableRow key={point.date}>
                        <TableCell>{formatReportDate(point.date)}</TableCell>
                        <TableCell className="text-right tabular-nums">{point.primary}</TableCell>
                        <TableCell className="text-right tabular-nums">{point.secondary}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </details>
          </>
        ) : (
          <div className="relative grid min-h-[236px] place-items-center overflow-hidden rounded-lg border border-border bg-[#fafbfe] p-5 text-center">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-60 [background-image:linear-gradient(#e8ecf4_1px,transparent_1px)] [background-size:100%_38px] [mask-image:linear-gradient(to_right,black,transparent_90%)]"
            />
            <div className="relative flex max-w-xs flex-col items-center gap-2">
              <span className="grid size-11 place-items-center rounded-lg border border-border bg-white text-primary">
                <ChartNoAxesCombined size={23} />
              </span>
              <p className="text-sm font-semibold">Activity unavailable</p>
              <p className="text-xs leading-5 text-muted-foreground">
                Load a report to view recorded activity.
              </p>
              {onPreview && (
                <Button variant="outline" size="sm" onClick={onPreview} className="mt-1">
                  Explore example data
                </Button>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
