import { ChartTheme } from "./layout";

/**
 * Series colours in a fixed order: the brand blue, then orange, aqua and yellow. Each mode has its own steps,
 * checked for colour blindness and contrast against its surface (dataviz validate_palette, 12-12-2026: light
 * on #FFFFFF, worst adjacent CVD ΔE 11.8; dark on #131C33, worst 11.1, all ≥ 3:1). Light orange, aqua and
 * yellow are below 3:1, so every series also has a name in the legend and the tooltip.
 */
export const SERIES = {
  light: ["#1D4FE0", "#F47230", "#00B894", "#F2A600"],
  dark: ["#4F7DFF", "#E76624", "#00A888", "#D28E05"],
};

type Colors = { text: string; textMuted: string; border: string; surface: string; surfaceAlt?: string };

/** The chart colours for a mode, from the app's theme colours (brand.json). */
export function chartTheme(colors: Colors, mode: "light" | "dark"): ChartTheme {
  return {
    text: colors.text,
    textMuted: colors.textMuted,
    grid: colors.border,
    surface: colors.surface,
    series: SERIES[mode],
    tooltipBackground: colors.surface,
    tooltipBorder: colors.border,
  };
}
