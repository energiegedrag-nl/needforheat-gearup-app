import { Text, useTheme } from "@rneui/themed";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Svg, { Circle, ClipPath, Defs, G, Line, Path, Rect, Text as SvgText } from "react-native-svg";

import useTranslation from "@/hooks/translation/useTranslation";
import useNow from "@/hooks/useNow";
import { ChartKind } from "@/lib/charts/kinds";
import { ChartModel, Prim, Series, layoutChart } from "@/lib/charts/layout";
import { chartTheme } from "@/lib/charts/theme";
import { Domain } from "@/lib/charts/ticks";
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
  /** Told what the chart shows (bucket), e.g. to write "per day" above it. */
  onModel?: (model: ChartModel) => void;
};

/** The shortest span one can zoom in to, per kind. */
const MIN_SPAN: Record<ChartKind, number> = { line: 30 * 60_000, bars: 3 * 3600_000, timeline: 30 * 60_000 };

/**
 * A chart in the spirit of Home Assistant's (https://www.home-assistant.io, Apache-2.0): pinch to zoom (spread
 * the fingers side by side for time, one above the other for values), drag to move when zoomed, tap or drag
 * for the value under the finger, double tap or the button to zoom out again.
 */
export default function Chart({ kind, unit, step, bounds, series, period, zone, height = 220, onModel }: ChartProps) {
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
              noData: t("screens.measurements.graph.no_data"),
              states: { true: t("common.yes"), false: t("common.no"), "1": t("common.yes"), "0": t("common.no") },
            },
          })
        : undefined,
    [kind, unit, step, bounds, series, view, yView, zone, locale, now, width, height, chart, selected, t]
  );

  useEffect(() => {
    if (model) onModel?.(model);
  }, [model?.bucket, model?.empty]);

  // Gesture state at the start of a pinch or drag.
  const start = useRef<{ view: typeof view; y: Domain | undefined; axis: "x" | "y"; focal: { x: number; y: number } } | null>(null);
  const pinchAxis = useRef<"x" | "y">("x");
  const clipId = `plot${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const plot = model?.plot ?? { x: 0, y: 0, w: 1, h: 1 };
  const zoomed = view.start > period.start || view.end < period.end || yView !== undefined;
  const span = period.end - period.start;

  const timeAt = (x: number) => view.start + ((x - plot.x) / plot.w) * (view.end - view.start);
  const clampView = (s: number, e: number) => {
    const length = Math.min(span, Math.max(MIN_SPAN[kind], e - s));
    let a = s;
    if (a < period.start) a = period.start;
    if (a + length > period.end) a = period.end - length;
    return { start: a, end: a + length };
  };
  const reset = () => {
    setView({ start: period.start, end: period.end });
    setYView(undefined);
    setSelected(undefined);
  };

  const pinch = Gesture.Pinch()
    .runOnJS(true)
    .onTouchesDown(e => {
      if (e.allTouches.length === 2) {
        const [a, b] = e.allTouches;
        // Fingers one above the other zoom the values (lines only); side by side zoom time.
        pinchAxis.current = kind === "line" && Math.abs(a.y - b.y) > 1.5 * Math.abs(a.x - b.x) ? "y" : "x";
      }
    })
    .onStart(e => {
      start.current = { view, y: model?.yDomain, axis: pinchAxis.current, focal: { x: e.focalX, y: e.focalY } };
      setSelected(undefined);
    })
    .onUpdate(e => {
      const s = start.current;
      if (!s) return;
      if (s.axis === "x") {
        const length = s.view.end - s.view.start;
        const focus = s.view.start + ((s.focal.x - plot.x) / plot.w) * length;
        const next = length / Math.max(0.05, e.scale);
        const from = focus - ((focus - s.view.start) / length) * next;
        setView(clampView(from, from + next));
      } else if (s.y) {
        const range = s.y.max - s.y.min;
        const focus = s.y.max - ((s.focal.y - plot.y) / plot.h) * range;
        const next = range / Math.max(0.05, e.scale);
        const min = focus - ((focus - s.y.min) / range) * next;
        setYView({ min, max: min + next });
      }
    })
    .onEnd(() => {
      start.current = null;
    });

  const pan = Gesture.Pan()
    .runOnJS(true)
    .maxPointers(1)
    .activeOffsetX([-8, 8])
    .failOffsetY([-12, 12])
    .onStart(() => {
      start.current = { view, y: model?.yDomain, axis: "x", focal: { x: 0, y: 0 } };
    })
    .onUpdate(e => {
      const s = start.current;
      if (!s) return;
      if (zoomed) {
        const shift = (-e.translationX / plot.w) * (s.view.end - s.view.start);
        setView(clampView(s.view.start + shift, s.view.end + shift));
      } else {
        setSelected(timeAt(e.x)); // not zoomed: drag along the chart to read values
      }
    })
    .onEnd(() => {
      start.current = null;
    });

  const tap = Gesture.Tap()
    .runOnJS(true)
    .onEnd(e => {
      const t0 = timeAt(e.x);
      setSelected(selected !== undefined && Math.abs((selected - t0) / (view.end - view.start)) < 0.02 ? undefined : t0);
    });

  const doubleTap = Gesture.Tap()
    .runOnJS(true)
    .numberOfTaps(2)
    .onEnd(reset);

  const gesture = Gesture.Simultaneous(pinch, Gesture.Exclusive(pan, doubleTap, tap));

  return (
    <View onLayout={e => setWidth(e.nativeEvent.layout.width)} style={{ height, width: "100%" }}>
      {model && model.empty ? (
        <View style={[styles.empty, { height }]}>
          <Text style={{ color: colors.textMuted }}>{t("screens.measurements.chart.no_data_period")}</Text>
        </View>
      ) : null}
      {model && !model.empty ? (
        <GestureDetector gesture={gesture}>
          <View collapsable={false}>
            <Svg width={width} height={height}>
              <Defs>
                <ClipPath id={clipId}>
                  <Rect x={plot.x} y={plot.y} width={plot.w} height={plot.h} />
                </ClipPath>
              </Defs>
              <G clipPath={`url(#${clipId})`}>{model.prims.filter(p => "clip" in p && p.clip).map(renderPrim)}</G>
              {model.prims.filter(p => !("clip" in p && p.clip)).map(renderPrim)}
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
