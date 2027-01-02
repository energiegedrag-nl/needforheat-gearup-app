import { Text, makeStyles, useTheme } from "@rneui/themed";
import { DateTime } from "luxon";
import { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, TouchableOpacity, View } from "react-native";

import Chart from "./Chart";

import useChartSeries from "@/hooks/charts/useChartSeries";
import useTranslation from "@/hooks/translation/useTranslation";
import { meterTotal, Reading } from "@/lib/charts/buckets";
import { ChartGroup, PropertyChart, groupOf, tariffOf } from "@/lib/charts/kinds";
import { ChartModel, State } from "@/lib/charts/layout";
import { Period } from "@/lib/charts/periods";
import { chartTheme } from "@/lib/charts/theme";
import { formatNumber, formatValue, splitPropertyName } from "@/lib/units/units";
import { useAppearance } from "@/providers/AppearanceProvider";
import { Property } from "@/types/api";

type ChartCardProps = {
  source: { name: string; type: "device" | "energy_query" };
  group: ChartGroup;
  /** The properties (with their ids) of a source; a chart that compares devices has members of several. */
  propertiesOf: (source: string) => Property[];
  period: Period;
  zone: string;
  /** A display name for a property, from the campaign or the device type's charts.json; else the translations. */
  nameOf?: (property: string) => string | undefined;
  /** A title for a combined chart from the device type's charts.json; else the translations. */
  titleOf?: (key: string) => string | undefined;
  /** Also show the period before, faded, to compare with (not for timelines). */
  withPrevious?: boolean;
};

/** A property's name without the unit the translations put between brackets: "Temperatuur (°C)" -> "Temperatuur". */
const withoutUnit = (name: string) => name.replace(/\s*\([^)]*\)\s*$/, "").trim();

/** The key of a series without the mark of the previous period: hiding a series hides its previous period too. */
const baseKey = (key: string) => key.replace(/^previous:/, "");

/**
 * One chart with its title, what it shows ("per day", "hourly mean"), the latest value or the total of the
 * period, and a legend when there is more than one series.
 */
export default function ChartCard({ source, group, propertiesOf, period, zone, nameOf, titleOf, withPrevious = false }: ChartCardProps) {
  const styles = useStyles();
  const { theme } = useTheme();
  const { scheme } = useAppearance();
  const { t, resolvedLanguage } = useTranslation();
  const locale = resolvedLanguage ?? "nl";
  const [bucket, setBucket] = useState<string>();
  const [quarters, setQuarters] = useState(false);
  const [statesInView, setStatesInView] = useState<State[]>([]);

  const propertyName = useCallback(
    (property: string) =>
      // Names from the campaign or charts.json are used as written: "(A_inf)" in "Kieren en naden (A_inf)" is no unit.
      nameOf?.(property) ?? withoutUnit(t(`hooks.property_translation.${property}`, { defaultValue: splitPropertyName(property).name })),
    [nameOf, t]
  );
  // Members of one meter are told apart by tariff ("Dal", "Normaal"); members of several meters by the meter and
  // tariff ("Verbruik dal"); other members by their own names. In a chart that compares devices, by device.
  const meters = new Set(group.members.map(m => m.group));
  const sources = new Set(group.members.map(m => m.source ?? source.name));
  const propertiesInGroup = new Set(group.members.map(m => m.property));
  const labelOf = useCallback(
    (member: PropertyChart) => {
      const property = member.property;
      const tariff = tariffOf(property);
      const tariffName = tariff ? String(t(`screens.measurements.chart.tariff.${tariff}`)) : "";
      let label: string;
      if (group.kind === "bars" && meters.size > 1) {
        const meter = String(t(`screens.measurements.chart.series.${groupOf(property)}`, { defaultValue: propertyName(property) }));
        label = tariff ? `${meter} ${tariffName.toLowerCase()}` : meter;
      } else {
        label = propertiesInGroup.size > 1 && tariff ? tariffName : propertyName(property);
      }
      if (sources.size > 1 && member.sourceLabel) return propertiesInGroup.size > 1 ? `${member.sourceLabel} · ${label}` : member.sourceLabel;
      return label;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [group.key, group.members.length, meters.size, sources.size, propertiesInGroup.size, propertyName, t]
  );
  // A title from charts.json or the translations, else the name of the one property, else the names of them all.
  const title =
    titleOf?.(group.key) ??
    t(`screens.measurements.chart.groups.${group.key}`, {
      defaultValue: [...propertiesInGroup].map(propertyName).join(" · "),
    });

  // The texts of a timeline: what the catalog says a code means, yes and no for a boolean; any other value (a
  // `__cat` label, text) is shown as it is.
  const { property: firstProperty, values } = group.members[0];
  const isBool = splitPropertyName(firstProperty).suffix === "bool";
  const states = useMemo(() => {
    if (values) {
      const language = locale.startsWith("nl") ? "nl-NL" : "en-US";
      return Object.fromEntries(Object.entries(values).map(([v, names]) => [v.toLowerCase(), names[language] ?? names["en-US"] ?? v]));
    }
    const [yes, no] = [String(t("common.yes")), String(t("common.no"))];
    return isBool ? { true: yes, false: no, "1": yes, "0": no } : undefined;
  }, [values, isBool, locale, t]);
  const stateOrder = useMemo(() => (values ? Object.keys(values) : undefined), [values]);

  const previousWord = String(t("screens.measurements.chart.previous_period"));
  const { series: fetched, isLoading, isError } = useChartSeries(
    source,
    group,
    propertiesOf,
    period,
    labelOf,
    zone,
    withPrevious && group.kind !== "timeline",
    previousWord
  );
  const onModel = useCallback((model: ChartModel) => {
    setBucket(model.empty ? undefined : model.bucket);
    setQuarters(!model.empty && !!model.quarters);
    setStatesInView(model.states ?? []);
  }, []);

  // Tap a name in the legend to hide or show its series, as in Home Assistant; at least one stays.
  const [hidden, setHidden] = useState<string[]>([]);
  const current = fetched.filter(s => !s.previous);
  const toggle = (key: string) =>
    setHidden(h => (h.includes(key) ? h.filter(k => k !== key) : h.length + 1 < current.length ? [...h, key] : h));
  const series = useMemo(() => fetched.map(s => (hidden.includes(baseKey(s.key)) ? { ...s, hidden: true } : s)), [fetched, hidden]);

  // On the right: the total of the period for a meter (net when a meter is drawn below the zero line), the
  // latest value for a single line.
  let headline: string | undefined;
  let headlineNote: string | undefined;
  let previousNote: string | undefined;
  const totals = useMemo(
    () => (group.kind === "bars" ? fetched.map(s => meterTotal(s.readings as Reading[], zone, period.start, period.end)) : []),
    [fetched, group.kind, period.start, period.end, zone]
  );
  const fmtAmount = (v: number) => `${formatNumber(v, Math.abs(v) < 10 ? 2 : 1, locale)} ${group.unit}`;
  if (group.kind === "bars") {
    const net = (prev: boolean) =>
      series.reduce((sum, s, i) => (s.hidden || !!s.previous !== prev ? sum : sum + (s.below ? -1 : 1) * (totals[i] ?? 0)), 0);
    if (totals.some((v, i) => v !== undefined && !series[i].previous)) {
      const anyBelow = series.some(s => s.below);
      headline = fmtAmount(net(false));
      headlineNote = String(t(anyBelow ? "screens.measurements.chart.net_period" : "screens.measurements.chart.total_period"));
    }
    if (totals.some((v, i) => v !== undefined && series[i].previous)) previousNote = `${previousWord}: ${fmtAmount(net(true))}`;
  } else if (current.length === 1) {
    const last = current[0].readings[current[0].readings.length - 1];
    if (last) {
      const member = group.members[0];
      headline =
        typeof last.value === "number"
          ? `${formatNumber(last.value, decimalsFor(last.value), locale)}${group.unit ? ` ${group.unit}` : ""}`
          : states?.[String(last.value).toLowerCase()] ?? formatValue(String(last.value), splitPropertyName(member.property).suffix, locale, { yes: t("common.yes"), no: t("common.no") });
      headlineNote = DateTime.fromMillis(last.time, { zone }).setLocale(locale).toFormat("ccc HH:mm");
    }
  }

  const colors = chartTheme(
    { text: theme.colors.text, textMuted: theme.colors.textMuted, border: theme.colors.border, surface: theme.colors.surface },
    scheme
  ).series;
  const height = group.kind === "timeline" ? 30 * Math.max(1, current.length) + 34 : 220;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text bold style={{ fontSize: 16 }}>
            {title}
          </Text>
          {bucket ? (
            <Text style={styles.muted}>
              {t(`screens.measurements.chart.bucket.${group.kind}.${bucket}`, { defaultValue: "" })}
              {quarters ? ` · ${t("screens.measurements.chart.zoom_for_quarters")}` : ""}
            </Text>
          ) : null}
        </View>
        {headline ? (
          <View style={{ alignItems: "flex-end" }}>
            <Text bold style={{ fontSize: 17 }}>
              {headline}
            </Text>
            <Text style={styles.muted}>{headlineNote}</Text>
            {previousNote ? <Text style={styles.muted}>{previousNote}</Text> : null}
          </View>
        ) : null}
      </View>
      {isLoading ? (
        <View style={{ height, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator color={theme.colors.tint} />
        </View>
      ) : isError ? (
        <View style={{ height, alignItems: "center", justifyContent: "center" }}>
          <Text style={styles.muted}>{t("screens.measurements.chart.error")}</Text>
        </View>
      ) : (
        <Chart
          kind={group.kind}
          unit={group.unit}
          step={group.members[0].step}
          bounds={group.members[0].bounds}
          series={series}
          period={period}
          zone={zone}
          height={height}
          states={states}
          stateOrder={stateOrder}
          onModel={onModel}
        />
      )}
      {group.kind === "timeline" && statesInView.length ? (
        // What the colours mean. The names of the devices or properties stand beside their bands.
        <View style={styles.legend}>
          {statesInView.map(s => (
            <View key={s.value} style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: s.color }]} />
              <Text style={styles.legendText}>{s.label}</Text>
            </View>
          ))}
        </View>
      ) : null}
      {group.kind !== "timeline" && (current.length > 1 || current.length < series.length) ? (
        <View style={styles.legend}>
          {series.map((s, i) => {
            // The previous period has one entry for all its series (below), not one each.
            if (s.previous) return null;
            // A meter's total in the legend; for a line its latest value.
            const total = totals[i];
            const color = colors[(s.color ?? i) % colors.length];
            const last = s.readings[s.readings.length - 1];
            const value =
              group.kind === "bars"
                ? total !== undefined
                  ? `${formatNumber(total, total < 10 ? 2 : 1, locale)} ${group.unit}`
                  : ""
                : group.kind === "line" && last && typeof last.value === "number"
                  ? `${formatNumber(last.value, decimalsFor(last.value), locale)}${group.unit ? ` ${group.unit}` : ""}`
                  : "";
            return (
              <TouchableOpacity
                key={s.key}
                style={[styles.legendItem, s.hidden && { opacity: 0.45 }]}
                onPress={() => toggle(s.key)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: !s.hidden }}
                hitSlop={6}
              >
                <View
                  style={[
                    styles.dot,
                    s.hidden ? { borderWidth: 2, borderColor: color } : { backgroundColor: color },
                  ]}
                />
                <Text style={[styles.legendText, s.hidden && { textDecorationLine: "line-through" }]}>{s.label}</Text>
                {value ? <Text style={styles.legendValue}>{value}</Text> : null}
              </TouchableOpacity>
            );
          })}
          {current.length < series.length ? (
            <View style={styles.legendItem}>
              <View style={[styles.dash, { borderColor: theme.colors.textMuted }]} />
              <Text style={styles.legendValue}>{previousWord}</Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

/** Enough decimals for a latest value: 21.4 °C, 0.82 V, 812 ppm. */
const decimalsFor = (v: number) => (Number.isInteger(v) || Math.abs(v) >= 100 ? 0 : Math.abs(v) >= 10 ? 1 : 2);

const useStyles = makeStyles(theme => ({
  card: {
    width: "100%",
    marginBottom: theme.spacing.lg,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 20,
    paddingVertical: theme.spacing.lg,
    paddingHorizontal: theme.spacing.md,
  },
  header: { flexDirection: "row", alignItems: "flex-start", marginBottom: theme.spacing.sm, paddingHorizontal: 4, gap: 8 },
  muted: { fontSize: 12, color: theme.colors.textMuted },
  legend: { flexDirection: "row", flexWrap: "wrap", gap: 14, marginTop: 4, paddingHorizontal: 4 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  dash: { width: 16, height: 0, borderTopWidth: 2, borderStyle: "dashed" },
  legendText: { fontSize: 12, color: theme.colors.text },
  legendValue: { fontSize: 12, color: theme.colors.textMuted },
}));
