import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import * as echarts from "echarts/core";

const vite = await createServer({
  server: { middlewareMode: true, ws: false, watch: null },
  appType: "custom",
});
try {
  const path = "/src/components/evilcharts/charts/";
  const { EChartsLineChart: Chart } = await vite.ssrLoadModule(path + "echarts-line-chart.tsx");
  const { collectConfig } = await vite.ssrLoadModule(path + "line-chart-config.ts");
  const { buildChartOption } = await vite.ssrLoadModule(path + "line-chart-options.ts");
  const { createLiveState } = await vite.ssrLoadModule(path + "line-chart-state.ts");
  const { bindChartEvents } = await vite.ssrLoadModule(path + "line-chart-events.ts");
  const { getLoadingData } = await vite.ssrLoadModule(path + "use-line-chart-animation.ts");
  const h = React.createElement;
  const children = [
    h(Chart.Grid, { key: "grid" }),
    h(Chart.XAxis, { key: "x", dataKey: "date", tickFormatter: (value) => value.slice(5) }),
    h(Chart.YAxis, { key: "y", label: "Events" }),
    h(Chart.Tooltip, { key: "tooltip", variant: "frosted-glass" }),
    h(Chart.Legend, { key: "legend", isClickable: true, verticalAlign: "bottom" }),
    h(Chart.Brush, { key: "brush", height: 48 }),
    h(
      Chart.Line,
      {
        key: "primary",
        dataKey: "primary",
        strokeWidth: 2,
        glowing: true,
        isClickable: true,
        enableBufferLine: true,
      },
      h(Chart.Dot, { variant: "default" }),
      h(Chart.ActiveDot, { variant: "ping" }),
    ),
    h(Chart.Line, { key: "secondary", dataKey: "secondary", strokeVariant: "animated-dashed" }),
  ];
  const slots = collectConfig(children);
  assert.equal(slots.lines.length, 2);
  assert.equal(slots.lines[0].activeDotVariant, "ping");
  assert.equal(slots.lines[1].dotVariant, "none");
  assert.equal(collectConfig(null).tooltip.present, false);
  assert.equal(collectConfig(null).showGrid, false);

  const data = [
    { date: "2026-12-01", primary: 4, secondary: 2 },
    { date: "2026-12-02", primary: null, secondary: 5 },
    { date: "2026-12-03", primary: 8, secondary: 9 },
  ];
  const config = {
    primary: { label: "<Clicks>", colors: { light: ["#255de8", "#82a7ff"] } },
    secondary: { label: "Visits" },
  };
  const tokens = {
    foreground: "rgba(30, 30, 30, 1)",
    mutedForeground: "rgba(100, 100, 100, 1)",
    border: "rgba(150, 150, 150, 0.5)",
    background: "rgba(255, 255, 255, 1)",
  };
  const resolved = {
    tokens,
    series: {
      primary: ["rgba(37, 93, 232, 1)", "rgba(130, 167, 255, 1)"],
      secondary: ["rgba(22, 160, 133, 1)"],
    },
  };
  const ctx = {
    data,
    config,
    lines: slots.lines,
    curveType: "monotone",
    selectedDataKey: null,
    hasSelection: false,
    showGrid: slots.showGrid,
    xAxisSlot: slots.xAxis,
    yAxisSlot: slots.yAxis,
    tooltipSlot: slots.tooltip,
    legendSlot: slots.legend,
    isLoading: false,
    loadingData: () => [25, 30, 28],
    showBrush: true,
    brushHeight: 48,
    enableHoverHighlight: true,
    enableHoverReveal: false,
    revealIndex: null,
    resolved,
    rendererSize: { width: 640, height: 320 },
    categories: data.map((row) => row.date),
    brushRange: { start: 10, end: 90 },
    getHoveredKey: () => null,
  };

  const result = buildChartOption(ctx);
  const { option } = result;
  const series = Object.fromEntries(option.series.map((line) => [line.id, line]));
  assert.equal(option.xAxis[0].axisLabel.formatter("2026-12-01", 0), "12-01");
  assert.equal(option.yAxis[0].splitLine.show, true);
  assert.equal(series.primary.smooth, true);
  assert.equal(series.primary.data[2], null);
  assert.equal(series["__buffer-primary"].data[2].value, 8);
  assert.equal(result.companionIdsByKey.get("primary").length, 5);
  assert.equal(
    result.seriesKeyByIndex[option.series.findIndex((line) => line.id === "primary")],
    "primary",
  );
  assert.equal(series["__mini-primary"].data[2], 8);
  assert.deepEqual(result.brushGeom, { bottom: 34, height: 48 });
  assert.equal(option.dataZoom[0].start, 10);
  const tooltip = option.tooltip.formatter([
    { axisValue: "<date>", seriesId: "primary", value: null },
    { seriesId: "__buffer-primary", value: 8 },
    { seriesId: "__glow-0-primary", value: 8 },
    { seriesId: "secondary", value: 9 },
  ]);
  assert.match(tooltip, /&lt;date&gt;/);
  assert.match(tooltip, /&lt;Clicks&gt;/);
  assert.equal((tooltip.match(/&lt;Clicks&gt;/g) ?? []).length, 1);
  assert.doesNotMatch(tooltip, /__glow/);
  const selected = buildChartOption({ ...ctx, selectedDataKey: "secondary", hasSelection: true });
  assert.equal(selected.option.series.find((line) => line.id === "primary").lineStyle.opacity, 0.3);

  const reveal = buildChartOption({ ...ctx, enableHoverReveal: true, revealIndex: 0 });
  assert.deepEqual(reveal.companionIdsByKey.get("primary"), ["__reveal-primary"]);
  assert.equal(reveal.revealValues.primary[2].value, 8);
  assert.equal(reveal.option.series.find((line) => line.id === "primary").data[2], null);
  assert.equal(
    reveal.option.series.find((line) => line.id === "__reveal-primary").lineStyle.opacity,
    0.3,
  );

  const loading = buildChartOption({ ...ctx, isLoading: true });
  assert.deepEqual(
    loading.option.series.map((line) => line.id),
    ["__loading"],
  );
  assert.equal(loading.option.tooltip.show, false);
  assert.equal(loading.brushGeom, null);
  assert.deepEqual(loading.seriesKeyByIndex, []);
  const loadingRows = getLoadingData(14);
  assert.equal(loadingRows.length, 14);
  assert.ok(loadingRows.every((value) => value >= 16 && value <= 58));

  // Exercise the engine itself, not just its option object.
  const chart = echarts.init(null, null, { renderer: "svg", ssr: true, width: 640, height: 320 });
  try {
    chart.setOption(buildChartOption({ ...ctx, showBrush: false }).option);
    const svg = chart.renderToSVGString();
    assert.match(svg, /<svg/);
    assert.match(svg, /<path/);
  } finally {
    chart.dispose();
  }
  const markup = renderToStaticMarkup(h(Chart, { data, config }, children));
  assert.match(markup, /data-chart=/);
  assert.match(markup, /Clicks/);

  // Event binding is independently testable with an imperative chart double.
  function emitter() {
    const handlers = new Map();
    return {
      on(name, fn) {
        if (!handlers.has(name)) {
          handlers.set(name, new Set());
        }
        handlers.get(name).add(fn);
      },
      off(name, fn) {
        handlers.get(name)?.delete(fn);
      },
      emit(name, value) {
        for (const fn of handlers.get(name) ?? []) {
          fn(value);
        }
      },
      count() {
        return [...handlers.values()].reduce((count, set) => count + set.size, 0);
      },
    };
  }
  const zr = emitter();
  const events = emitter();
  const actions = [],
    updates = [],
    selections = [],
    hovers = [],
    ranges = [];
  let overlays = 0;
  const mock = {
    ...events,
    getZr: () => zr,
    dispatchAction: (action) => actions.push(action),
    setOption: (option) => updates.push(option),
    getOption: () => ({ dataZoom: [{ start: 0, end: 50 }] }),
    containPixel: () => true,
    convertFromPixel: () => [1, 0],
    getWidth: () => 640,
    getHeight: () => 320,
  };
  const live = createLiveState();
  Object.assign(live, { ...result, dataLength: data.length, revealValues: reveal.revealValues });
  Object.assign(live.handlers, {
    clickableKeys: new Set(["primary"]),
    seriesKeys: ["primary", "secondary"],
    enableHoverHighlight: true,
    onBrushChange: (range) => ranges.push(range),
  });
  const unbind = bindChartEvents(
    mock,
    live,
    (key) => selections.push(key),
    (key) => hovers.push(key),
    () => overlays++,
  );
  events.emit("click", { seriesIndex: result.seriesKeyByIndex.indexOf("primary") });
  events.emit("click", { seriesId: "__buffer-primary" });
  assert.deepEqual(selections, ["primary"]);
  events.emit("mouseover", { componentType: "series", seriesId: "primary" });
  assert.equal(actions.filter((action) => action.type === "highlight").length, 5);
  events.emit("mouseout");
  assert.deepEqual(hovers, ["primary", null]);
  events.emit("datazoom");
  assert.deepEqual(ranges, [{ startIndex: 0, endIndex: 1 }]);
  assert.equal(overlays, 1);
  live.handlers.enableHoverReveal = true;
  zr.emit("mousemove", { offsetX: 100, offsetY: 50 });
  assert.equal(updates.at(-1).series.find((line) => line.id === "primary").data[2], null);
  zr.emit("globalout");
  assert.equal(updates.at(-1).series.find((line) => line.id === "primary").data[2].value, 8);
  unbind();
  assert.equal(zr.count(), 0);
  assert.equal(events.count(), 0);
  console.log(
    "Line chart config, series, tooltip, loading, SVG rendering, pointer/brush events and cleanup passed.",
  );
} finally {
  await vite.close();
}
