import type { ChartConfig, ResolvedColors } from "@/components/evilcharts/ui/echarts-chart";
import type { BrushRange } from "@/components/evilcharts/ui/echarts-brush";
import type { CurveType, LineSeriesConfig, XAxisSlot, YAxisSlot, TooltipSlot, LegendSlot } from "./line-chart-config";

export type OptionBuildContext = {
  data: Record<string, unknown>[];
  config: ChartConfig;
  lines: LineSeriesConfig[];
  curveType: CurveType;
  selectedDataKey: string | null;
  hasSelection: boolean;
  showGrid: boolean;
  xAxisSlot: XAxisSlot;
  yAxisSlot: YAxisSlot;
  tooltipSlot: TooltipSlot;
  legendSlot: LegendSlot;
  isLoading: boolean;
  loadingData: () => number[];
  showBrush: boolean;
  brushHeight: number;
  enableHoverHighlight: boolean;
  enableHoverReveal: boolean; // hover colors each line up to the pointer, mutes the rest
  revealIndex: number | null; // pointer's x-index while revealing (null = idle → chart looks normal)
  resolved: ResolvedColors;
  rendererSize: { width: number; height: number }; // anchored reveal stroke gradients span the plot in absolute pixels
  categories: string[];
  brushRange: BrushRange; // zoom window carried through rebuilds
  getHoveredKey: () => string | null; // read per tooltip render — hover never repushes the option
};
