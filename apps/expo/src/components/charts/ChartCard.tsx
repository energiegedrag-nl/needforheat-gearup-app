import { Text, makeStyles, useTheme } from "@rneui/themed";
import { DateTime } from "luxon";
import { useCallback, useState } from "react";
import { ActivityIndicator, View } from "react-native";

import Chart from "./Chart";

import useChartSeries from "@/hooks/charts/useChartSeries";
import useTranslation from "@/hooks/translation/useTranslation";
import { meterTotal, Reading } from "@/lib/charts/buckets";
import { ChartGroup, tariffOf } from "@/lib/charts/kinds";
import { ChartModel } from "@/lib/charts/layout";
import { Period } from "@/lib/charts/periods";
import { chartTheme } from "@/lib/charts/theme";
import { formatNumber, formatValue, splitPropertyName } from "@/lib/units/units";
import { useAppearance } from "@/providers/AppearanceProvider";
import { Property } from "@/types/api";

type ChartCardProps = {
  source: { name: string; type: "device" | "energy_query" };
  group: ChartGroup;
  properties: Property[];
  period: Period;
  zone: string;
};

/** A property's name without the unit the translations put between brackets: "Temperatuur (°C)" -> "Temperatuur". */
const withoutUnit = (name: string) => name.replace(/\s*\([^)]*\)\s*$/, "").trim();

/**
 * One chart with its title, what it shows ("per day", "hourly mean"), the latest value or the total of the
 * period, and a legend when there is more than one series.
 */
export default function ChartCard({ source, group, properties, period, zone }: ChartCardProps) {
  const styles = useStyles();
  const { theme } = useTheme();
  const { scheme } = useAppearance();
  const { t, resolvedLanguage } = useTranslation();
  const locale = resolvedLanguage ?? "nl";
  const [bucket, setBucket] = useState<string>();

  const propertyName = useCallback(
    (property: string) => withoutUnit(t(`hooks.property_translation.${property}`, { defaultValue: splitPropertyName(property).name })),
    [t]
  );
  const labelOf = useCallback(
    (property: string) => {
      const tariff = tariffOf(property);
      return group.members.length > 1 && tariff ? t(`screens.measurements.chart.tariff.${tariff}`) : propertyName(property);
    },
    [group.members.length, propertyName, t]
  );
  const title = t(`screens.measurements.chart.groups.${group.key}`, { defaultValue: propertyName(group.members[0].property) });

  const { series, isLoading, isError } = useChartSeries(source, group, properties, period, labelOf);
  const onModel = useCallback((model: ChartModel) => setBucket(model.empty ? undefined : model.bucket), []);

  // On the right: the total of the period for a meter, the latest value for the rest.
  let headline: string | undefined;
  let headlineNote: string | undefined;
  if (group.kind === "bars") {
    const totals = series.map(s => meterTotal(s.readings as Reading[], zone, period.start, period.end));
    if (totals.some(v => v !== undefined)) {
      const total = totals.reduce<number>((sum, v) => sum + (v ?? 0), 0);
      headline = `${formatNumber(total, total < 10 ? 2 : 1, locale)} ${group.unit}`;
      headlineNote = String(t("screens.measurements.chart.total_period"));
    }
  } else if (series.length === 1) {
    const last = series[0].readings[series[0].readings.length - 1];
    if (last) {
      const member = group.members[0];
      headline =
        typeof last.value === "number"
          ? `${formatNumber(last.value, decimalsFor(last.value), locale)}${group.unit ? ` ${group.unit}` : ""}`
          : formatValue(String(last.value), splitPropertyName(member.property).suffix, locale, { yes: t("common.yes"), no: t("common.no") });
      headlineNote = DateTime.fromMillis(last.time, { zone }).setLocale(locale).toFormat("ccc HH:mm");
    }
  }

  const colors = chartTheme(
    { text: theme.colors.text, textMuted: theme.colors.textMuted, border: theme.colors.border, surface: theme.colors.surface },
    scheme
  ).series;
  const height = group.kind === "timeline" ? 30 * Math.max(1, series.length) + 34 : 220;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text bold style={{ fontSize: 16 }}>
            {title}
          </Text>
          {bucket ? (
            <Text style={styles.muted}>{t(`screens.measurements.chart.bucket.${group.kind}.${bucket}`, { defaultValue: "" })}</Text>
          ) : null}
        </View>
        {headline ? (
          <View style={{ alignItems: "flex-end" }}>
            <Text bold style={{ fontSize: 17 }}>
              {headline}
            </Text>
            <Text style={styles.muted}>{headlineNote}</Text>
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
          onModel={onModel}
        />
      )}
      {series.length > 1 ? (
        <View style={styles.legend}>
          {series.map((s, i) => (
            <View key={s.key} style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: colors[i % colors.length] }]} />
              <Text style={styles.legendText}>{s.label}</Text>
            </View>
          ))}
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
  legendText: { fontSize: 12, color: theme.colors.text },
}));
