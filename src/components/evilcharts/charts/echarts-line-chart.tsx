"use client";

import { useId, useMemo } from "react";
import type { CSSProperties } from "react";
import { motion, useReducedMotion } from "motion/react";
import { buildChartCss } from "@/components/evilcharts/ui/echarts-chart";
import { LegendOverlay } from "@/components/evilcharts/ui/echarts-legend";
import { Brush } from "@/components/evilcharts/ui/echarts-brush";
import {
  Line,
  Dot,
  ActiveDot,
  XAxis,
  YAxis,
  Grid,
  Tooltip,
  Legend,
  collectConfig,
} from "./line-chart-config";
import type { EChartsLineChartProps } from "./line-chart-config";
import { useLineChart } from "./use-line-chart";

export type { ChartConfig, EChartsRenderer } from "@/components/evilcharts/ui/echarts-chart";
export type { DotVariant } from "@/components/evilcharts/ui/echarts-dot";
export type { LegendVariant } from "@/components/evilcharts/ui/echarts-legend";
export type {
  TooltipPosition,
  TooltipRoundness,
  TooltipVariant,
} from "@/components/evilcharts/ui/echarts-tooltip";
export type {
  EChartsLineChartProps,
  StrokeVariant,
  LineAnimationType,
  CurveType,
  LineProps,
  DotProps,
  XAxisProps,
  YAxisProps,
  TooltipProps,
  LegendProps,
} from "./line-chart-config";

/** Declarative EvilCharts line chart backed by one imperative ECharts instance. */
export function EChartsLineChart<TData extends Record<string, unknown>>(
  props: EChartsLineChartProps<TData>,
) {
  const { children, className, config, isLoading = false } = props;
  const rawId = useId();
  const chartId = `chart-${rawId.replace(/:/g, "")}`;
  const collected = useMemo(() => collectConfig(children), [children]);
  const { lines, legend: legendSlot, brush } = collected;
  const showBrush = brush.present;
  const brushHeight = brush.height ?? 56;
  const seriesKeys = useMemo(() => lines.map((line) => line.dataKey), [lines]);
  const css = useMemo(() => buildChartCss(chartId, config), [chartId, config]);
  const shouldReduceMotion = useReducedMotion();
  const { containerRef, mountRef, selectedDataKey, hoveredDataKey, toggleSelection } = useLineChart(
    {
      ...props,
      collected,
      seriesKeys,
      shouldReduceMotion,
    },
  );

  // ── Legend overlay position ──────────────────────────────────────────────────
  // Insets match the Recharts legend's breathing room inside the plot frame.
  const legendStyle: CSSProperties = {
    position: "absolute",
    left: 16,
    right: 16,
    pointerEvents: "auto",
    ...(legendSlot.verticalAlign === "top"
      ? { top: 12 }
      : legendSlot.verticalAlign === "bottom"
        ? { bottom: showBrush ? brushHeight + 16 : 12 }
        : { top: "50%", transform: "translateY(-50%)" }),
  };

  return (
    <div
      ref={containerRef}
      data-chart={chartId}
      className={`relative flex flex-col text-xs ${className ?? ""}`}
    >
      <style dangerouslySetInnerHTML={{ __html: css }} />

      <div className="relative min-h-0 w-full flex-1">
        <div ref={mountRef} className="h-full min-h-0 w-full" />
      </div>

      {legendSlot.present && !isLoading && (
        <LegendOverlay
          seriesKeys={seriesKeys}
          config={config}
          variant={legendSlot.variant}
          align={legendSlot.align}
          verticalAlign={legendSlot.verticalAlign}
          selectedKey={selectedDataKey}
          hoveredKey={hoveredDataKey}
          isClickable={legendSlot.isClickable}
          onToggle={toggleSelection}
          style={legendStyle}
        />
      )}

      {isLoading && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="text-primary bg-background flex items-center justify-center gap-2 rounded-md border px-2 py-0.5 text-sm"
          >
            <div className="border-border border-t-primary h-3 w-3 animate-spin rounded-full border" />
            <span>Loading</span>
          </motion.div>
        </div>
      )}
    </div>
  );
}

// Compound API: every part hangs off the root as a static member, so a consumer
// writes <EChartsLineChart.Line/>, <EChartsLineChart.Tooltip/>, … from a single
// import — no colliding named marker exports when several charts share one file.
EChartsLineChart.Line = Line;
EChartsLineChart.Dot = Dot;
EChartsLineChart.ActiveDot = ActiveDot;
EChartsLineChart.XAxis = XAxis;
EChartsLineChart.YAxis = YAxis;
EChartsLineChart.Grid = Grid;
EChartsLineChart.Tooltip = Tooltip;
EChartsLineChart.Legend = Legend;
EChartsLineChart.Brush = Brush;
