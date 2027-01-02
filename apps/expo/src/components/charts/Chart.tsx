import { Text, useTheme } from "@rneui/themed";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { runOnJS, useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import Svg, { Circle, ClipPath, Defs, G, Line, Path, Rect, Text as SvgText } from "react-native-svg";

import useTranslation from "@/hooks/translation/useTranslation";
import useNow from "@/hooks/useNow";
import { ChartKind } from "@/lib/charts/kinds";
import { ChartModel, Prim, Series, layoutChart } from "@/lib/charts/layout";
import { chartTheme } from "@/lib/charts/theme";
import { Domain } from "@/lib/charts/ticks";
import { Fingers, TwoFingerLimits, twoFingerWindow, Win } from "@/lib/charts/twoFingers";
import { formatNumber } from "@/lib/units/units";
import { useAppearance } from "@/providers/AppearanceProvider";

type ChartProps = {
  kind: ChartKind;
  unit: string;
  step?: boolean;
  bounds?: [number?, number?];
  series: Series[];
  /** The period chosen with the buttons; zooming stays inside it. */
  period: { start: number; end: number };
  zone: string;
  height?: number;
  /** Timelines: the text of each value; `stateOrder` fixes the colours (see ChartInput). */
  states?: Record<string, string>;
  stateOrder?: string[];
  /** Told what the chart shows (bucket), e.g. to write "per day" above it. */
  onModel?: (model: ChartModel) => void;
};

/** The shortest span one can zoom in to, per kind. */
const MIN_SPAN: Record<ChartKind, number> = { line: 30 * 60_000, bars: 3600_000, timeline: 30 * 60_000 };

/**
 * A chart in the spirit of Home Assistant's (https://www.home-assistant.io, Apache-2.0): two fingers zoom
 * and move it in time and in value at once, one finger moves it in time when zoomed, tap or drag for the value
 * under the finger, double tap or the button to see everything again.
 */
export default function Chart({ kind, unit, step, bounds, series, period, zone, height = 220, states, stateOrder, onModel }: ChartProps) {
  const { theme } = useTheme();
  const { scheme } = useAppearance();
  const { t, resolvedLanguage } = useTranslation();
  const locale = resolvedLanguage ?? "nl";
  const [width, setWidth] = useState(0);
  const [view, setView] = useState({ start: period.start, end: period.end });
  const [yView, setYView] = useState<Domain | undefined>();
  const [selected, setSelected] = useState<number | undefined>();
  // "Now" (the dotted line, the start of "not received yet") moves on with the clock while the chart is in view, and
  // at once when new readings arrive: they are never drawn beyond it.
  const tick = useNow();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const now = useMemo(() => Date.now(), [tick, series, period.start, period.end]);

  // A new period: show all of it again.
  useEffect(() => {
    setView({ start: period.start, end: period.end });
    setYView(undefined);
    setSelected(undefined);
  }, [period.start, period.end]);

  const colors = theme.colors;
  const chart = useMemo(
    () =>
      chartTheme(
        { text: colors.text, textMuted: colors.textMuted, border: colors.border, surface: colors.surface },
        scheme
      ),
    [colors.text, colors.textMuted, colors.border, colors.surface, scheme]
  );

  const model = useMemo(
    () =>
      width > 0
        ? layoutChart({
            kind,
            unit,
            step,
            bounds,
            series,
            view,
            yView,
            zone,
            locale,
            now,
            width,
            height,
            theme: chart,
            selected,
            formatNumber: (v, d) => formatNumber(v, d, locale),
            words: {
              pending: t("screens.measurements.chart.pending"),
              total: t("screens.measurements.chart.total"),
              net: String(t("screens.measurements.chart.net")),
              previous: String(t("screens.measurements.chart.previous_period")),
              gap: String(t("screens.measurements.chart.gap")),
              noData: t("screens.measurements.graph.no_data"),
              states,
            },
            stateOrder,
          })
        : undefined,
    [kind, unit, step, bounds, series, view, yView, zone, locale, now, width, height, chart, selected, states, stateOrder, t]
  );

  useEffect(() => {
    if (model) onModel?.(model);
  }, [model?.bucket, model?.empty, model?.quarters, JSON.stringify(model?.states)]);

  // Gestures, as photo viewers and map apps do: while the fingers move, what is drawn is only moved and stretched
  // (a transform on the UI thread, no new layout, no new SVG); when they let go the chart is laid out once for the new
  // window. Laying out and drawing the SVG for every move (60 times a second) made the screen lag seconds behind.
  // `drawn`: the window the SVG on screen was laid out for; `live`: the window the fingers ask for. The plot layer is
  // transformed from the one to the other.
  const plot = model?.plot ?? { x: 0, y: 0, w: 1, h: 1 };
  const yDomain = model?.yDomain ?? { min: 0, max: 1 };
  const drawn = useSharedValue<Win>({ s: view.start, e: view.end, y0: yDomain.min, y1: yDomain.max });
  const live = useSharedValue<Win>({ s: view.start, e: view.end, y0: yDomain.min, y1: yDomain.max });
  const gesture0 = useSharedValue<Win | null>(null); // one finger: the window it started with
  const two = useSharedValue<{ win: Win; a: number; b: number; from: Fingers } | null>(null);
  // The values the data reach in this period, as far as the automatic axis has shown them: the limits for the fingers.
  const reachKey = `${unit} ${period.start} ${period.end}`;
  const reach = useRef<(Domain & { key: string }) | null>(null);
  if (model && !model.empty && !yView) {
    const known = reach.current?.key === reachKey ? reach.current : yDomain;
    reach.current = {
      key: reachKey,
      min: Math.min(known.min, yDomain.min),
      max: Math.max(known.max, yDomain.max),
    };
  }
  useLayoutEffect(() => {
    if (!model) return;
    const w = { s: view.start, e: view.end, y0: model.yDomain.min, y1: model.yDomain.max };
    drawn.value = w;
    // A gesture that is still going keeps its own window; the transform now starts from the new drawing.
    if (!gesture0.value && !two.value) live.value = w;
  }, [model]);

  const plotStyle = useAnimatedStyle(() => {
    const d = drawn.value;
    const l = live.value;
    const lw = l.e - l.s || 1;
    const lh = l.y1 - l.y0 || 1;
    return {
      transform: [
        { translateX: ((d.s - l.s) / lw) * plot.w },
        { translateY: ((l.y1 - d.y1) / lh) * plot.h },
        { scaleX: (d.e - d.s) / lw },
        { scaleY: (d.y1 - d.y0) / lh },
      ],
    };
  }, [plot.w, plot.h]);

  const clipId = `plot${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const timeZoomed = view.start > period.start || view.end < period.end;
  const zoomed = timeZoomed || yView !== undefined;
  const span = period.end - period.start;
  const minSpan = MIN_SPAN[kind];
  const periodStart = period.start;
  const periodEnd = period.end;
  const limits: TwoFingerLimits = {
    plot: { x: plot.x, y: plot.y, w: plot.w, h: plot.h },
    period: { start: period.start, end: period.end },
    minSpan,
    reach: { min: reach.current?.min ?? yDomain.min, max: reach.current?.max ?? yDomain.max },
    values: kind === "timeline" ? "fixed" : "free",
  };

  const clampView = (s: number, e: number) => {
    "worklet";
    const length = Math.min(span, Math.max(minSpan, e - s));
    let a = s;
    if (a < periodStart) a = periodStart;
    if (a + length > periodEnd) a = periodEnd - length;
    return { start: a, end: a + length };
  };
  const commitView = (start: number, end: number) => setView({ start, end });
  // The value axis follows the data until the fingers have changed it.
  const commitWindow = (w: Win, valuesChanged: boolean) => {
    setView({ start: w.s, end: w.e });
    if (valuesChanged) setYView({ min: w.y0, max: w.y1 });
  };
  const reset = () => {
    setView({ start: period.start, end: period.end });
    setYView(undefined);
    setSelected(undefined);
  };

  // Reading values along the chart: at most one new layout per frame, the latest position wins (no backlog).
  const pendingSelect = useRef<number | undefined>(undefined);
  const selectFrame = useRef<number | null>(null);
  const selectAtX = (x: number) => {
    pendingSelect.current = view.start + ((x - plot.x) / plot.w) * (view.end - view.start);
    if (selectFrame.current !== null) return;
    selectFrame.current = requestAnimationFrame(() => {
      selectFrame.current = null;
      setSelected(pendingSelect.current);
    });
  };
  useEffect(
    () => () => {
      if (selectFrame.current !== null) cancelAnimationFrame(selectFrame.current);
    },
    []
  );
  const clearSelected = () => setSelected(undefined);

  // Two fingers zoom and move in both directions at once. The chart takes the second finger at once, before the
  // screen around it can start to scroll. One finger up or down scrolls the screen.
  const finishTwoFingers = (commit: boolean) => {
    "worklet";
    const t0 = two.value;
    if (!t0) return;
    two.value = null;
    if (!commit) {
      live.value = drawn.value;
      return;
    }
    const l = live.value;
    runOnJS(commitWindow)(l, l.y0 !== t0.win.y0 || l.y1 !== t0.win.y1);
  };
  const twoFingers = Gesture.Manual()
    .onTouchesDown((e, manager) => {
      if (two.value || e.allTouches.length < 2) return;
      const [a, b] = e.allTouches;
      two.value = { win: live.value, a: a.id, b: b.id, from: { ax: a.x, ay: a.y, bx: b.x, by: b.y } };
      manager.activate();
      runOnJS(clearSelected)();
    })
    .onTouchesMove(e => {
      const t0 = two.value;
      if (!t0) return;
      const a = e.allTouches.find(touch => touch.id === t0.a);
      const b = e.allTouches.find(touch => touch.id === t0.b);
      if (!a || !b) return;
      live.value = twoFingerWindow(t0.win, t0.from, { ax: a.x, ay: a.y, bx: b.x, by: b.y }, limits);
    })
    .onTouchesUp((e, manager) => {
      const t0 = two.value;
      if (t0 && e.changedTouches.some(touch => touch.id === t0.a || touch.id === t0.b)) finishTwoFingers(true);
      if (e.numberOfTouches === 0) manager.end();
    })
    .onTouchesCancelled(() => finishTwoFingers(false))
    .onFinalize(() => finishTwoFingers(true));

  const pan = Gesture.Pan()
    .maxPointers(1)
    .activeOffsetX([-8, 8])
    .failOffsetY([-12, 12])
    .onStart(() => {
      if (!two.value) gesture0.value = live.value;
    })
    .onUpdate(e => {
      const g = gesture0.value;
      if (!g || two.value) return; // a second finger takes over
      if (timeZoomed) {
        const shift = (-e.translationX / plot.w) * (g.e - g.s);
        const v = clampView(g.s + shift, g.e + shift);
        live.value = { s: v.start, e: v.end, y0: g.y0, y1: g.y1 };
      } else {
        runOnJS(selectAtX)(e.x); // not zoomed: drag along the chart to read values
      }
    })
    .onEnd(() => {
      if (timeZoomed && gesture0.value && !two.value) runOnJS(commitView)(live.value.s, live.value.e);
    })
    .onFinalize(() => {
      gesture0.value = null;
    });

  const tap = Gesture.Tap()
    .runOnJS(true)
    .onEnd(e => {
      const t0 = view.start + ((e.x - plot.x) / plot.w) * (view.end - view.start);
      setSelected(selected !== undefined && Math.abs((selected - t0) / (view.end - view.start)) < 0.02 ? undefined : t0);
    });

  const doubleTap = Gesture.Tap()
    .runOnJS(true)
    .numberOfTaps(2)
    .onEnd(reset);

  const gesture = Gesture.Simultaneous(twoFingers, Gesture.Exclusive(pan, doubleTap, tap));

  // The SVG elements change only with a new layout, not with each render.
  const layers = useMemo(
    () =>
      model && !model.empty
        ? {
            plot: model.prims.filter(p => "clip" in p && p.clip).map(renderPrim),
            rest: model.prims.filter(p => !("clip" in p && p.clip)).map(renderPrim),
          }
        : undefined,
    [model]
  );

  return (
    <View onLayout={e => setWidth(e.nativeEvent.layout.width)} style={{ height, width: "100%" }}>
      {model && model.empty ? (
        <View style={[styles.empty, { height }]}>
          <Text style={{ color: colors.textMuted }}>{t("screens.measurements.chart.no_data_period")}</Text>
        </View>
      ) : null}
      {layers ? (
        <GestureDetector gesture={gesture}>
          <View collapsable={false} style={{ width, height }}>
            {/* The data, clipped to the plot area; moved and stretched while the fingers move. */}
            <View style={[styles.clip, { left: plot.x, top: plot.y, width: plot.w, height: plot.h }]} pointerEvents="none">
              <Animated.View style={[styles.layer, { width: plot.w, height: plot.h }, plotStyle]}>
                <Svg width={width} height={height} style={{ position: "absolute", left: -plot.x, top: -plot.y }}>
                  <Defs>
                    <ClipPath id={clipId}>
                      <Rect x={plot.x} y={plot.y} width={plot.w} height={plot.h} />
                    </ClipPath>
                  </Defs>
                  <G clipPath={`url(#${clipId})`}>{layers.plot}</G>
                </Svg>
              </Animated.View>
            </View>
            {/* Axes, labels and the value under the finger: redrawn when the fingers let go. */}
            <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
              {layers.rest}
            </Svg>
          </View>
        </GestureDetector>
      ) : null}
      {zoomed ? (
        <TouchableOpacity
          onPress={reset}
          accessibilityRole="button"
          style={[styles.reset, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
        >
          <Text style={{ fontSize: 12, color: colors.text }}>{t("screens.measurements.chart.reset_zoom")}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

function renderPrim(p: Prim, i: number) {
  switch (p.t) {
    case "path":
      return (
        <Path
          key={i}
          d={p.d}
          fill={p.fill ?? "none"}
          stroke={p.stroke ?? "none"}
          strokeWidth={p.width ?? 1}
          strokeDasharray={p.dash}
          opacity={p.opacity ?? 1}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      );
    case "rect":
      return (
        <Rect key={i} x={p.x} y={p.y} width={p.w} height={p.h} rx={p.rx ?? 0} fill={p.fill} stroke={p.stroke} opacity={p.opacity ?? 1} />
      );
    case "line":
      return (
        <Line
          key={i}
          x1={p.x1}
          y1={p.y1}
          x2={p.x2}
          y2={p.y2}
          stroke={p.stroke}
          strokeWidth={p.width ?? 1}
          strokeDasharray={p.dash}
          opacity={p.opacity ?? 1}
        />
      );
    case "circle":
      return <Circle key={i} cx={p.cx} cy={p.cy} r={p.r} fill={p.fill} stroke={p.stroke} strokeWidth={p.width} />;
    case "text":
      return (
        <SvgText
          key={i}
          x={p.x}
          y={p.y}
          fill={p.color}
          fontSize={p.size}
          fontFamily={p.weight === "bold" ? "RobotoBold" : "RobotoRegular"}
          textAnchor={p.anchor ?? "start"}
        >
          {p.text}
        </SvgText>
      );
  }
}

const styles = StyleSheet.create({
  empty: { alignItems: "center", justifyContent: "center" },
  clip: { position: "absolute", overflow: "hidden" },
  layer: { position: "absolute", left: 0, top: 0, transformOrigin: "left top" },
  reset: {
    position: "absolute",
    right: 4,
    bottom: 26,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
});
