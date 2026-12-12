"use client";

// Adapted from the official EvilCharts payouts-echarts-line-chart registry block.
// The two glowing series, active dots, and frosted-glass tooltip are retained;
// LinkPulse supplies the report data and already renders its own summary cards.
import { useReducedMotion } from "motion/react";
import { EChartsLineChart } from "@/components/evilcharts/charts/echarts-line-chart";
import type { ChartConfig } from "@/components/evilcharts/charts/echarts-line-chart";

type ActivityPoint = { date: string; primary: number; secondary: number };

type Props = {
  data: ActivityPoint[];
  primaryLabel: string;
  secondaryLabel: string;
  formatDate: (date: string) => string;
  example?: boolean;
};

export function EChartsPayoutsLineChart({
  data,
  primaryLabel,
  secondaryLabel,
  formatDate,
  example = false,
}: Props) {
  const reduceMotion = useReducedMotion();
  const config = {
    primary: {
      label: primaryLabel,
      colors: { light: ["#255de8", "#82a7ff"], dark: ["#74a0ff", "#a9c4ff"] },
    },
    secondary: {
      label: secondaryLabel,
      colors: { light: ["#16a085", "#77d4be"], dark: ["#42c7a5", "#8de3cf"] },
    },
  } satisfies ChartConfig;
  return (
    <div
      className="h-[260px] w-full min-w-0 sm:h-[320px]"
      role="img"
      aria-label={`${primaryLabel} and ${secondaryLabel} over ${data.length} ${example ? "example" : "recorded"} days. Daily values are available below.`}
    >
      <EChartsLineChart
        data={data}
        config={config}
        xDataKey="date"
        className="h-full w-full"
        curveType="monotone"
        animation={!reduceMotion}
      >
        <EChartsLineChart.Grid />
        <EChartsLineChart.XAxis tickFormatter={formatDate} />
        <EChartsLineChart.YAxis />
        <EChartsLineChart.Tooltip variant="frosted-glass" />
        <EChartsLineChart.Line dataKey="primary" strokeVariant="solid" strokeWidth={2} glowing>
          <EChartsLineChart.ActiveDot variant={reduceMotion ? "default" : "ping"} />
        </EChartsLineChart.Line>
        <EChartsLineChart.Line dataKey="secondary" strokeVariant="solid" strokeWidth={2} glowing>
          <EChartsLineChart.ActiveDot variant={reduceMotion ? "default" : "ping"} />
        </EChartsLineChart.Line>
      </EChartsLineChart>
    </div>
  );
}
