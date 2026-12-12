import { Text, makeStyles, useTheme } from "@rneui/themed";
import { TouchableOpacity, View } from "react-native";
import Icon from "react-native-vector-icons/Ionicons";

import useTranslation from "@/hooks/translation/useTranslation";
import { PERIOD_UNITS, Period, PeriodUnit, isCurrent, periodAt, periodLabel, shiftPeriod } from "@/lib/charts/periods";

type PeriodBarProps = {
  period: Period;
  zone: string;
  onChange: (period: Period) => void;
};

/**
 * The time window of the charts, as in Home Assistant's energy dashboard: a button per length, arrows to step
 * back and forth, and a way back to now.
 */
export default function PeriodBar({ period, zone, onChange }: PeriodBarProps) {
  const styles = useStyles();
  const { theme } = useTheme();
  const { t, resolvedLanguage } = useTranslation();
  const now = Date.now();
  const current = isCurrent(period, now);
  const label = periodLabel(period, resolvedLanguage ?? "nl", zone);

  const choose = (unit: PeriodUnit) => {
    // Keep the moment in view: the new period holds the end of the old one (or now).
    const at = Math.min(now, period.end - 1);
    onChange(periodAt(unit, at, zone));
  };

  return (
    <View style={styles.container}>
      <View style={styles.segments} accessibilityRole="tablist">
        {PERIOD_UNITS.map(unit => {
          const on = unit === period.unit;
          return (
            <TouchableOpacity
              key={unit}
              style={[styles.segment, on && styles.segmentOn]}
              onPress={() => choose(unit)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
            >
              <Text style={[styles.segmentText, on && styles.segmentTextOn]}>{t(`screens.measurements.period.units.${unit}`)}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <View style={styles.nav}>
        <TouchableOpacity
          onPress={() => onChange(shiftPeriod(period, -1, zone))}
          style={styles.arrow}
          accessibilityLabel={String(t("screens.measurements.period.previous"))}
          hitSlop={8}
        >
          <Icon name="chevron-back" size={22} color={theme.colors.tint} />
        </TouchableOpacity>
        <View style={styles.label}>
          <Text bold style={{ fontSize: 15 }}>
            {current ? t(`screens.measurements.period.current.${period.unit}`) : label}
          </Text>
          {current ? <Text style={styles.sub}>{label}</Text> : null}
        </View>
        {current ? (
          <View style={styles.arrow} />
        ) : (
          <TouchableOpacity
            onPress={() => onChange(shiftPeriod(period, 1, zone))}
            style={styles.arrow}
            accessibilityLabel={String(t("screens.measurements.period.next"))}
            hitSlop={8}
          >
            <Icon name="chevron-forward" size={22} color={theme.colors.tint} />
          </TouchableOpacity>
        )}
      </View>
      {!current ? (
        <TouchableOpacity onPress={() => onChange(periodAt(period.unit, now, zone))} style={styles.nowButton}>
          <Icon name="play-skip-forward" size={13} color={theme.colors.tint} />
          <Text style={styles.nowText}>{t("screens.measurements.period.to_now")}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles(theme => ({
  container: { width: "100%", marginBottom: theme.spacing.md },
  segments: {
    flexDirection: "row",
    backgroundColor: theme.colors.surfaceAlt,
    borderRadius: 12,
    padding: 3,
  },
  segment: { flex: 1, alignItems: "center", paddingVertical: 7, borderRadius: 9 },
  segmentOn: { backgroundColor: theme.colors.primary },
  segmentText: { fontSize: 13, color: theme.colors.text },
  segmentTextOn: { color: theme.colors.onPrimary, fontFamily: "RobotoBold" },
  nav: { flexDirection: "row", alignItems: "center", marginTop: theme.spacing.md },
  arrow: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  label: { flex: 1, alignItems: "center" },
  sub: { fontSize: 12, color: theme.colors.textMuted },
  nowButton: { flexDirection: "row", alignSelf: "center", alignItems: "center", gap: 4, paddingVertical: 4 },
  nowText: { fontSize: 13, color: theme.colors.tint },
}));
