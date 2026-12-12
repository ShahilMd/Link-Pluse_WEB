import type { EChartsInstance } from "./line-chart-engine";
import type { LiveState } from "./line-chart-state";
import { REVEAL_PREFIX, sliceToNull, sliceFrom } from "./line-chart-series";

type SeriesEvent = { seriesId?: string; seriesIndex?: number; componentType?: string };

function seriesKey(params: SeriesEvent, live: LiveState) {
  return (
    params.seriesId ??
    (typeof params.seriesIndex === "number" ? live.seriesKeyByIndex[params.seriesIndex] : undefined)
  );
}

export function bindChartEvents(
  chart: EChartsInstance,
  live: LiveState,
  toggleSelection: (key: string) => void,
  setHoveredDataKey: (key: string | null) => void,
  syncBrushOverlayNow: () => void,
) {
  const onClick = (params: SeriesEvent) => {
    const { clickableKeys: clickable } = live.handlers;
    // Symbol clicks carry seriesId; line clicks (triggerEvent) only carry
    // seriesIndex — recover the key from the last build's index map, which
    // accounts for the extra `__buffer-`/`__mini-` series interleaved between
    // the main ones (a raw seriesKeys lookup would land on the wrong key).
    const id = seriesKey(params, live);
    if (typeof id === "string" && clickable.has(id)) {
      toggleSelection(id);
    }
  };

  // Hover-highlight bookkeeping — the canvas blur is ECharts-native
  // (emphasis.focus:"series" + blur), but the HTML legend and tooltip need to
  // know which series is hovered, and the silent glow/buffer overlays must be
  // focus-linked to their parent (they are separate series, so focus:"series"
  // would otherwise blur a line's own glow or forecast tail).
  const onMouseOver = (params: SeriesEvent) => {
    const { enableHoverHighlight: hoverOn, enableHoverReveal: revealOn } = live.handlers;
    // Reveal owns the hover visual, so native highlight stands down while it is on.
    if (!hoverOn || revealOn) {
      return;
    }
    // While a series is click-selected, hover highlighting is disabled — the
    // selection dim owns the canvas, so never arm hover emphasis/blur (or the
    // legend/tooltip hover dimming) until the selection clears.
    if (live.handlers.selectedDataKey !== null) {
      return;
    }
    if (params.componentType !== "series") {
      return;
    }
    const id = seriesKey(params, live);
    if (typeof id !== "string" || id.startsWith("__")) {
      return;
    }
    live.hoveredKey = id;
    setHoveredDataKey(id);
    const companions = live.companionIdsByKey.get(id);
    if (companions) {
      for (const seriesId of companions) {
        chart.dispatchAction({ type: "highlight", seriesId });
      }
    }
  };
  const onMouseOut = () => {
    const prev = live.hoveredKey;
    if (prev === null) {
      return;
    }
    live.hoveredKey = null;
    setHoveredDataKey(null);
    const companions = live.companionIdsByKey.get(prev);
    if (companions) {
      for (const seriesId of companions) {
        chart.dispatchAction({ type: "downplay", seriesId });
      }
    }
  };

  // Hover-reveal: color each line up to the pointer's x-index, mute the rest.
  // Purely TARGETED series updates (real series data + muted base opacity) — we
  // NEVER rebuild the whole option on mousemove, which would replay transitions
  // and fight the tooltip's axis pointer.
  const zr = chart.getZr();
  const pushReveal = (idx: number | null) => {
    const keys = live.handlers.seriesKeys;
    const on = idx !== null;
    chart.setOption(
      {
        series: keys.flatMap((key) => [
          {
            id: key,
            data: on
              ? sliceToNull(live.revealValues[key] ?? [], idx)
              : (live.revealValues[key] ?? []),
          },
          {
            id: `${REVEAL_PREFIX}${key}`,
            // Gray tail keeps only the region from the cursor onward.
            data: on
              ? sliceFrom(live.revealValues[key] ?? [], idx)
              : (live.revealValues[key] ?? []),
            lineStyle: { opacity: on ? 0.3 : 0 },
          },
        ]),
      },
      // NOT lazy: the highlight dispatched just below re-draws the active dot
      // the setOption wipes, so the option must be committed first — a queued
      // (lazy) update would land after the dispatch and erase the dot again.
      { silent: true },
    );
    // The per-frame setOption above cancels the axis tooltip's transient hover
    // symbol, so the <ActiveDot> never lands at the cursor. Re-assert it:
    // highlighting a real series at the cursor index draws its emphasis symbol
    // (the active dot) even with showSymbol:false; downplay clears it on exit.
    for (const key of keys) {
      chart.dispatchAction(
        on
          ? { type: "highlight", seriesId: key, dataIndex: idx }
          : { type: "downplay", seriesId: key },
      );
    }
  };
  const clearReveal = () => {
    if (live.revealIndex === null) {
      return;
    }
    live.revealIndex = null;
    pushReveal(null);
  };
  const applyReveal = (event: { offsetX?: number; offsetY?: number }) => {
    const len = live.dataLength;
    if (len < 1) {
      return;
    }
    const x = event.offsetX ?? -1;
    const y = event.offsetY ?? -1;
    if (!chart.containPixel({ gridIndex: 0 }, [x, y])) {
      clearReveal();
      return;
    }
    const raw = chart.convertFromPixel({ gridIndex: 0 }, [x, y])[0];
    const idx = Math.max(0, Math.min(len - 1, Math.round(raw)));
    if (idx === live.revealIndex) {
      return;
    }
    live.revealIndex = idx;
    pushReveal(idx);
  };
  const onZrRevealMove = (event: { offsetX?: number; offsetY?: number }) => {
    if (!live.handlers.enableHoverReveal) {
      return;
    }
    applyReveal(event);
  };
  const onZrRevealOut = () => {
    if (live.handlers.enableHoverReveal) {
      clearReveal();
    }
  };
  zr.on("mousemove", onZrRevealMove);
  zr.on("globalout", onZrRevealOut);

  const onDataZoom = () => {
    const option = chart.getOption() as { dataZoom?: { start?: number; end?: number }[] };
    const zoom = option.dataZoom?.[0];
    if (!zoom) {
      return;
    }

    // Ride the selection — pure zrender updates, so the drag stays 1:1.
    live.brushRange = { start: zoom.start ?? 0, end: zoom.end ?? 100 };
    syncBrushOverlayNow();

    const { onBrushChange: onChange } = live.handlers;
    if (!onChange) {
      return;
    }
    const len = live.dataLength;
    const startIndex = Math.round(((zoom.start ?? 0) / 100) * (len - 1));
    const endIndex = Math.round(((zoom.end ?? 100) / 100) * (len - 1));
    onChange({ startIndex, endIndex });
  };

  // Hover tracking for the overlay: labels show while the pointer is over the
  // brush, and each pill brightens when the pointer is near its edge.
  const applyHover = (next: { inside: boolean; left: boolean; right: boolean }) => {
    const prev = live.brushHover;
    if (prev.inside === next.inside && prev.left === next.left && prev.right === next.right) {
      return;
    }
    live.brushHover = next;
    syncBrushOverlayNow();
  };
  const onZrMove = (event: { offsetX?: number; offsetY?: number }) => {
    const geom = live.brushGeom;
    if (!geom) {
      return;
    }
    const x = event.offsetX ?? -1;
    const y = event.offsetY ?? -1;
    const top = chart.getHeight() - geom.bottom - geom.height;
    const inside = y >= top - 4 && y <= top + geom.height + 4;
    const trackLeft = 8;
    const trackWidth = Math.max(chart.getWidth() - 16, 1);
    const { start, end } = live.brushRange;
    const selectionLeft = trackLeft + (trackWidth * start) / 100;
    const selectionRight = trackLeft + (trackWidth * end) / 100;
    applyHover({
      inside,
      left: inside && Math.abs(x - selectionLeft) <= 8,
      right: inside && Math.abs(x - selectionRight) <= 8,
    });
  };
  const onZrOut = () => applyHover({ inside: false, left: false, right: false });
  zr.on("mousemove", onZrMove);
  zr.on("globalout", onZrOut);

  chart.on("click", onClick);
  chart.on("mouseover", onMouseOver);
  chart.on("mouseout", onMouseOut);
  chart.on("datazoom", onDataZoom);

  return () => {
    chart.off("click", onClick);
    chart.off("mouseover", onMouseOver);
    chart.off("mouseout", onMouseOut);
    chart.off("datazoom", onDataZoom);
    zr.off("mousemove", onZrRevealMove);
    zr.off("globalout", onZrRevealOut);
    zr.off("mousemove", onZrMove);
    zr.off("globalout", onZrOut);
  };
}
