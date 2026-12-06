import type { ResolvedColors } from "@/components/evilcharts/ui/echarts-chart";
import type { BrushRange, BrushGeometry, BrushOverlayElements } from "@/components/evilcharts/ui/echarts-brush";

import type { LinePoint } from "./line-chart-series";

export type LiveState = {
  resolved: ResolvedColors | null; // colors read off the live DOM — feeds builds and rAF loops
  hoveredKey: string | null; // tooltip's view of hover — the legend's twin lives in React state
  hasRevealed: boolean; // the intro draw-in already played on this chart instance
  revealEndsAt: number; // performance.now() timestamp when the entrance settles
  loadingRows: number[] | null; // skeleton data, lazily rolled and re-rolled per shimmer sweep
  categories: string[]; // x labels of the last build, for the brush label pills
  dataLength: number; // row count, for the datazoom index math
  brushRange: BrushRange; // live zoom window — carried through every rebuild
  brushGeom: BrushGeometry | null; // brush footer layout of the last build
  brushOverlay: BrushOverlayElements | null; // zrender elements, owned by syncBrushOverlay
  brushHover: { inside: boolean; left: boolean; right: boolean };
  // seriesIndex → clickable key for the last build, `undefined` for internal
  // series. A line-body click (triggerEvent) reports only a seriesIndex, and
  // buffer lines add a second (`__buffer-`) series per key — so the index no
  // longer equals the key's position in seriesKeys and must be mapped explicitly.
  seriesKeyByIndex: (string | undefined)[];
  // key → its silent companion series ids (glow overlays + buffer tail) in the
  // main grid. Under enableHoverHighlight the root highlights/downplays these
  // together with the hovered parent, so focus:"series" can't strand a line's own
  // glow or forecast tail apart from it.
  companionIdsByKey: Map<string, string[]>;
  revealIndex: number | null; // hover-reveal pointer x-index (null = idle); read by builds and the reveal hover handler
  revealValues: Record<string, LinePoint[]>; // per-line FULL per-datum points (with dot itemStyle), sliced to the cursor on hover without a rebuild
  // Latest callbacks/flags for the imperative ECharts event handlers.
  handlers: {
    onBrushChange?: (range: { startIndex: number; endIndex: number }) => void;
    onSelectionChange?: (key: string | null) => void;
    clickableKeys: Set<string>;
    selectedDataKey: string | null;
    brushFormatLabel?: (value: string, index: number) => string;
    seriesKeys: string[];
    enableHoverHighlight: boolean;
    enableHoverReveal: boolean;
  };
  // Update-style re-push for paths that bypass React entirely (theme flips,
  // resizes) — set by the sync effect.
  repush: () => void;
};

export function createLiveState(): LiveState {
  return {
    resolved: null,
    hoveredKey: null,
    hasRevealed: false,
    revealEndsAt: 0,
    loadingRows: null,
    categories: [],
    dataLength: 0,
    brushRange: { start: 0, end: 100 },
    brushGeom: null,
    brushOverlay: null,
    brushHover: { inside: false, left: false, right: false },
    seriesKeyByIndex: [],
    companionIdsByKey: new Map(),
    revealIndex: null,
    revealValues: {},
    handlers: {
      clickableKeys: new Set(),
      selectedDataKey: null,
      seriesKeys: [],
      enableHoverHighlight: false,
      enableHoverReveal: false,
    },
    repush: () => {},
  };
}
