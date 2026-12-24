import Svg, { Path } from "react-native-svg";

type WifiStrengthIconProps = {
  /** 1 (weak) to 4 (strong) */
  level: number;
  size: number;
  color: string;
};

const RADIUS = 16;

/** A quarter circle with its point at the bottom centre of the 24 x 24 box. */
function sector(radius: number) {
  const d = radius * Math.SQRT1_2;
  return `M12 20.5 L${12 - d} ${20.5 - d} A${radius} ${radius} 0 0 1 ${12 + d} ${20.5 - d} Z`;
}

/** Drawn here, because the only icon font with these icons (MaterialCommunityIcons) takes 1.3 MB. */
export default function WifiStrengthIcon({ level, size, color }: WifiStrengthIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={sector(RADIUS)} fill={color} fillOpacity={0.3} />
      <Path d={sector((RADIUS * level) / 4)} fill={color} />
    </Svg>
  );
}
