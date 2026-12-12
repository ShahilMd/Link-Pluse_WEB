import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as echarts from "echarts/core";
import { DEFAULT_ECHARTS_RENDERER, resolveColors } from "@/components/evilcharts/ui/echarts-chart";
import { syncBrushOverlay } from "@/components/evilcharts/ui/echarts-brush";
import "./line-chart-engine";
import type { EChartsInstance } from "./line-chart-engine";
import type { CollectedConfig, EChartsLineChartProps } from "./line-chart-config";
import { buildChartOption } from "./line-chart-options";
import { bindChartEvents } from "./line-chart-events";
import { createLiveState } from "./line-chart-state";
import {
  getLoadingData,
  LOADING_DEFAULT_POINTS,
  REVEAL_DURATION,
  useLineChartAnimation,
} from "./use-line-chart-animation";

type RuntimeProps<TData extends Record<string, unknown>> = Omit<
  EChartsLineChartProps<TData>,
  "className" | "children"
> & {
  collected: CollectedConfig;
  seriesKeys: string[];
  shouldReduceMotion: boolean | null;
};

export function useLineChart<TData extends Record<string, unknown>>({
  data,
  config,
  renderer = DEFAULT_ECHARTS_RENDERER,
  xDataKey,
  curveType = "linear",
  animation = true,
  animationType = "left-to-right",
  enableHoverHighlight = false,
  enableHoverReveal = false,
  defaultSelectedDataKey = null,
  onSelectionChange,
  isLoading = false,
  loadingPoints = LOADING_DEFAULT_POINTS,
  chartOptions,
  collected,
  seriesKeys,
  shouldReduceMotion,
}: RuntimeProps<TData>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const echartsRef = useRef<EChartsInstance | null>(null);
  const liveRef = useRef(createLiveState());

  const loadingData = useCallback(
    () => (liveRef.current.loadingRows ??= getLoadingData(loadingPoints)),
    [loadingPoints],
  );
  const [selectedDataKey, setSelectedDataKey] = useState<string | null>(defaultSelectedDataKey);

  // Hover-highlight mirrors into the legend (React state) and tooltip
  // (live.hoveredKey — its formatter runs on every hover, and pushing an option
  // to sync it would reset ECharts' native blur state mid-hover).
  const [hoveredDataKey, setHoveredDataKey] = useState<string | null>(null);
  const {
    lines,
    xAxis: xAxisSlot,
    yAxis: yAxisSlot,
    showGrid,
    tooltip: tooltipSlot,
    legend: legendSlot,
    brush: brushSlot,
  } = collected;
  // Brush is a <Brush> child now (not props): presence turns it on, its props
  // carry height/formatLabel/onChange.
  const showBrush = brushSlot.present;
  const brushHeight = brushSlot.height ?? 56;
  // x category key: <XAxis dataKey> → root xDataKey → first data column no <Line> claims.
  const xCategoryKey = useMemo(() => {
    if (xAxisSlot.dataKey) {
      return xAxisSlot.dataKey;
    }
    if (xDataKey) {
      return xDataKey;
    }
    const firstRow = data[0];
    if (firstRow) {
      const claimed = new Set(seriesKeys);
      const found = Object.keys(firstRow).find((key) => !claimed.has(key));
      if (found) {
        return found;
      }
    }
    return "";
  }, [xAxisSlot.dataKey, xDataKey, data, seriesKeys]);

  // The intro draw-in follows the first line's setting, falling back to the root default.
  const effectiveAnimation = lines[0]?.animationType ?? animationType;
  const hasSelection = selectedDataKey !== null;

  // Which series may be clicked to toggle selection (consulted by the click handler).
  const clickableKeys = useMemo(
    () => new Set(lines.filter((line) => line.isClickable).map((line) => line.dataKey)),
    [lines],
  );

  // Publish the event snapshot only after React commits; abandoned renders
  // must not change the behavior of listeners on the existing chart.
  useLayoutEffect(() => {
    const live = liveRef.current;
    live.handlers = {
      onBrushChange: brushSlot.onChange,
      onSelectionChange,
      clickableKeys,
      selectedDataKey,
      brushFormatLabel: brushSlot.formatLabel,
      seriesKeys,
      enableHoverHighlight,
      enableHoverReveal,
    };
    live.dataLength = data.length;
  }, [
    brushSlot,
    onSelectionChange,
    clickableKeys,
    selectedDataKey,
    seriesKeys,
    enableHoverHighlight,
    enableHoverReveal,
    data.length,
  ]);

  const toggleSelection = useCallback((key: string) => {
    const live = liveRef.current;
    if (live.hoveredKey !== null) {
      const chart = echartsRef.current;
      const companions = chart ? live.companionIdsByKey.get(live.hoveredKey) : undefined;
      if (chart && companions) {
        for (const seriesId of companions) {
          chart.dispatchAction({ type: "downplay", seriesId });
        }
      }
      live.hoveredKey = null;
      setHoveredDataKey(null);
    }
    const next = live.handlers.selectedDataKey === key ? null : key;
    live.handlers.selectedDataKey = next;
    setSelectedDataKey(next);
    live.handlers.onSelectionChange?.(next);
  }, []);

  // Reposition the brush overlays from the live refs — safe to call from drag
  // events, hover tracking, and pushes alike, since it never touches setOption.
  const syncBrushOverlayNow = useCallback(() => {
    const chart = echartsRef.current;
    const live = liveRef.current;
    if (!chart) {
      return;
    }

    const geom = live.brushGeom;
    const tokens = live.resolved?.tokens;
    if (!geom || !tokens) {
      syncBrushOverlay(chart, live, null);
      return;
    }

    const range = live.brushRange;
    const categories = live.categories;
    const format = live.handlers.brushFormatLabel;
    const lastIndex = Math.max(categories.length - 1, 0);
    const startIndex = Math.round((range.start / 100) * lastIndex);
    const endIndex = Math.round((range.end / 100) * lastIndex);
    const labels =
      format && categories.length
        ? {
            start: format(categories[startIndex] ?? "", startIndex),
            end: format(categories[endIndex] ?? "", endIndex),
          }
        : null;

    syncBrushOverlay(chart, live, {
      range,
      geom,
      size: { width: chart.getWidth(), height: chart.getHeight() },
      tokens,
      labels,
      showLabels: live.brushHover.inside,
      hover: live.brushHover,
    });
  }, []);

  // ── Init + resize + theme observer (per renderer instance) ──────────────────
  useEffect(() => {
    const live = liveRef.current;
    const mount = mountRef.current;
    const container = containerRef.current;
    if (!mount || !container) {
      return;
    }

    // Pointer state belongs to the renderer instance. A renderer switch disposes
    // that surface without emitting mouseout/globalout, so do not carry a hover,
    // reveal slice, or brush-hover treatment into the replacement instance.
    // Keep brushRange: the selected zoom window should survive the switch.
    live.hoveredKey = null;
    live.revealIndex = null;
    live.brushHover = { inside: false, left: false, right: false };
    setHoveredDataKey(null);

    const chart = echarts.init(mount, null, { renderer });
    echartsRef.current = chart;

    const resizeObserver = new ResizeObserver(() => {
      // Observers always fire once right after observe(). Repushing on that
      // no-op fire would land one frame into the intro and stomp the line's
      // reveal clip — only react when the renderer size actually changed.
      if (mount.clientWidth === chart.getWidth() && mount.clientHeight === chart.getHeight()) {
        return;
      }
      chart.resize();
      live.repush();
    });
    resizeObserver.observe(mount);

    // Light/dark flips change no React state — re-resolve and push directly.
    const themeObserver = new MutationObserver(() => {
      live.repush();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    const unbindEvents = bindChartEvents(
      chart,
      live,
      toggleSelection,
      setHoveredDataKey,
      syncBrushOverlayNow,
    );
    return () => {
      unbindEvents();
      resizeObserver.disconnect();
      themeObserver.disconnect();
      chart.dispose();
      echartsRef.current = null;
      // The overlay elements died with the zrender instance.
      live.brushOverlay = null;
      // The reveal guard belongs to the chart instance it guarded. Without this
      // reset, StrictMode's dev-only mount→unmount→remount plays the entrance on
      // the throwaway instance and the surviving one renders without it.
      live.hasRevealed = false;
      live.revealEndsAt = 0;
      live.repush = () => {};
    };
  }, [renderer, toggleSelection, syncBrushOverlayNow]);

  // Resolve CSS tokens and push one coherent option + event metadata snapshot.
  useEffect(() => {
    const live = liveRef.current;
    const chart = echartsRef.current;
    const container = containerRef.current;
    if (!chart || !container) {
      return;
    }

    const push = (withEntrance: boolean) => {
      const resolved = resolveColors(container, config, seriesKeys);
      live.resolved = resolved;
      const categories = data.map((row) => String(row[xCategoryKey]));
      const result = buildChartOption({
        data,
        config,
        lines,
        curveType,
        selectedDataKey,
        hasSelection,
        showGrid,
        xAxisSlot,
        yAxisSlot,
        tooltipSlot,
        legendSlot,
        isLoading,
        loadingData,
        showBrush,
        brushHeight,
        enableHoverHighlight,
        enableHoverReveal,
        revealIndex: live.revealIndex,
        resolved,
        rendererSize: { width: chart.getWidth(), height: chart.getHeight() },
        categories,
        brushRange: live.brushRange,
        getHoveredKey: () => live.hoveredKey,
      });
      live.categories = categories;
      live.brushGeom = result.brushGeom;
      live.seriesKeyByIndex = result.seriesKeyByIndex;
      live.companionIdsByKey = result.companionIdsByKey;
      live.revealValues = result.revealValues;
      chart.setOption(
        {
          ...result.option,
          ...chartOptions,
          animation: withEntrance,
          animationDuration: REVEAL_DURATION,
          animationDurationUpdate: 0,
        },
        { notMerge: true },
      );
      syncBrushOverlayNow();
    };

    // Play the entrance once per instance and once again after loading. Updates
    // otherwise apply immediately so resize, selection and theme do not replay it.
    if (isLoading) {
      live.hasRevealed = false;
    }
    const shouldReveal = !live.hasRevealed && !isLoading;
    if (shouldReveal) {
      live.hasRevealed = true;
    }
    const revealEnabled =
      animation && shouldReveal && effectiveAnimation !== "none" && !shouldReduceMotion;
    if (revealEnabled) {
      live.revealEndsAt = performance.now() + REVEAL_DURATION;
    }
    push(revealEnabled);

    live.repush = () => push(false);
  }, [
    renderer,
    data,
    config,
    lines,
    xCategoryKey,
    curveType,
    selectedDataKey,
    hasSelection,
    showGrid,
    xAxisSlot,
    yAxisSlot,
    tooltipSlot,
    legendSlot,
    isLoading,
    loadingData,
    showBrush,
    brushHeight,
    enableHoverHighlight,
    enableHoverReveal,
    chartOptions,
    animation,
    effectiveAnimation,
    shouldReduceMotion,
    seriesKeys,
    syncBrushOverlayNow,
  ]);

  useLineChartAnimation({
    echartsRef,
    renderer,
    liveRef,
    lines,
    hasSelection,
    isLoading,
    loadingPoints,
    loadingData,
  });

  return { containerRef, mountRef, selectedDataKey, hoveredDataKey, toggleSelection };
}
