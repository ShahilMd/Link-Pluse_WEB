import { useEffect } from "react";
import type { RefObject } from "react";
import * as echarts from "echarts/core";
import { withAlpha } from "@/components/evilcharts/ui/echarts-chart";
import type { EChartsRenderer } from "@/components/evilcharts/ui/echarts-chart";
import type { EChartsInstance } from "./line-chart-engine";
import type { LineSeriesConfig } from "./line-chart-config";
import type { LiveState } from "./line-chart-state";

export const REVEAL_DURATION = 1000;
export const LOADING_DEFAULT_POINTS = 14;
const LOADING_ANIMATION_DURATION = 2000;
const LOADING_STROKE_OPACITY = 0.5;
const LOADING_SHIMMER_BAND = 0.2;
const LOADING_SHIMMER_FEATHER = 0.2;

// Skeleton data as a smooth random walk in a comfortable band — reads like a
// resting chart instead of raw noise spikes.
export function getLoadingData(points: number): number[] {
  const rows: number[] = [];
  let value = 30 + Math.random() * 20;
  for (let i = 0; i < points; i++) {
    value = Math.min(58, Math.max(16, value + (Math.random() - 0.5) * 16));
    rows.push(Math.round(value));
  }
  return rows;
}

// Gradient stops forming a hard clip window around `center`: full `peak` alpha
// inside, zero outside, with a small feather so the edge isn't aliased.
// `center` may run outside [0, 1] so the window fully enters and exits the frame.
function shimmerWindowStops(center: number, color: string, peak: number) {
  const half = LOADING_SHIMMER_BAND;
  const feather = LOADING_SHIMMER_FEATHER;

  const alphaAt = (x: number) => {
    const dist = Math.abs(x - center);
    if (dist <= half - feather) {
      return peak;
    }
    if (dist >= half) {
      return 0;
    }
    // Sine-eased falloff — a linear ramp still reads as a hard cut.
    return peak * Math.sin(((1 - (dist - (half - feather)) / feather) * Math.PI) / 2);
  };

  const offsets = [
    0,
    center - half,
    center - half + feather,
    center,
    center + half - feather,
    center + half,
    1,
  ]
    .filter((x) => x >= 0 && x <= 1)
    .sort((a, b) => a - b);

  const stops: { offset: number; color: string }[] = [];
  for (const offset of offsets) {
    if (stops.length === 0 || offset - stops[stops.length - 1].offset > 1e-4) {
      stops.push({ offset, color: withAlpha(color, alphaAt(offset)) });
    }
  }
  return stops;
}

export function useLineChartAnimation({
  echartsRef,
  renderer,
  liveRef,
  lines,
  hasSelection,
  isLoading,
  loadingPoints,
  loadingData,
}: {
  echartsRef: RefObject<EChartsInstance | null>;
  renderer: EChartsRenderer;
  liveRef: RefObject<LiveState>;
  lines: LineSeriesConfig[];
  hasSelection: boolean;
  isLoading: boolean;
  loadingPoints: number;
  loadingData: () => number[];
}) {
  // ── Animated dashed stroke — rAF sweeps the dash offset while unselected ─────
  useEffect(() => {
    const chart = echartsRef.current;
    const live = liveRef.current;
    if (!chart || isLoading) {
      return;
    }
    const animatedKeys = lines
      // A buffer line's body is solid (only its tail dashes), so the sweep skips it.
      .filter((line) => line.strokeVariant === "animated-dashed" && !line.enableBufferLine)
      .map((line) => line.dataKey);
    if (animatedKeys.length === 0 || hasSelection) {
      return;
    }

    let raf = 0;
    let delayTimer: ReturnType<typeof setTimeout> | undefined;
    const begin = () => {
      const loopStart = performance.now();
      const tick = (now: number) => {
        const offset = -(((now - loopStart) / 1000) % 1) * 6; // 0 → -6 per second
        chart.setOption(
          { series: animatedKeys.map((id) => ({ id, lineStyle: { dashOffset: offset } })) },
          { silent: true, lazyUpdate: true },
        );
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };

    // Per-frame setOption churn fights the intro draw-in (each update pass
    // recomputes the reveal clip, crawling it to a standstill) — hold the dash
    // sweep until the entrance has finished.
    const delay = Math.max(0, live.revealEndsAt - performance.now());
    if (delay > 0) {
      delayTimer = setTimeout(begin, delay + 50);
    } else {
      begin();
    }

    return () => {
      if (delayTimer !== undefined) {
        clearTimeout(delayTimer);
      }
      cancelAnimationFrame(raf);
    };
  }, [echartsRef, renderer, liveRef, lines, hasSelection, isLoading]);

  // ── Loading shimmer — rAF sweeps a bright band, regenerating data off-screen ─
  useEffect(() => {
    const chart = echartsRef.current;
    const live = liveRef.current;
    if (!chart || !isLoading) {
      return;
    }

    let raf = 0;
    let lastPhase = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const phase = ((((now - start) / LOADING_ANIMATION_DURATION) % 1) + 1) % 1;
      // Wrapped past 1 → the band is off-screen; swap in fresh random data.
      if (phase < lastPhase) {
        live.loadingRows = getLoadingData(loadingPoints);
      }
      lastPhase = phase;

      // Read tokens per frame, so a theme flip mid-loading retints the shimmer.
      const foreground = live.resolved?.tokens.foreground ?? "rgba(120, 120, 120, 1)";
      // Sweep the clip window from fully off-screen left to fully off-screen
      // right, leaned 45°. The gradient uses ABSOLUTE pixel coordinates so the
      // window lands at the same place along the stroke regardless of the wave's
      // bounding box.
      const w = chart.getWidth();
      const h = chart.getHeight();
      if (!w || !h) {
        raf = requestAnimationFrame(tick);
        return;
      }
      // Farthest plot corner projected onto the 45° axis — keeps the sweep
      // tight instead of dawdling off-plot at the end of each loop.
      const maxT = (w + h) / (2 * w);
      const center = phase * (maxT + 2 * LOADING_SHIMMER_BAND) - LOADING_SHIMMER_BAND;
      const clip = (peak: number) =>
        new echarts.graphic.LinearGradient(
          0,
          0,
          w,
          w,
          shimmerWindowStops(center, foreground, peak),
          true,
        );
      chart.setOption(
        {
          series: [
            {
              id: "__loading",
              data: loadingData(),
              lineStyle: { color: clip(LOADING_STROKE_OPACITY), width: 1 },
            },
          ],
        },
        { silent: true, lazyUpdate: true },
      );
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [echartsRef, renderer, liveRef, isLoading, loadingPoints, loadingData]);
}
