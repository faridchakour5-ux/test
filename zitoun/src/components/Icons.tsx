import React from 'react';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import { useTheme } from '../theme/ThemeProvider';

// Trait fin et arrondi, sans remplissage: style sobre. La couleur vient du thème (jamais codée en dur).
interface IconProps { size?: number; color?: string }

export function Logo({ size = 36 }: { size?: number }) {
  const { colors } = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Ellipse cx="16" cy="20" rx="8" ry="9" fill={colors.primary} />
      <Path d="M16 11 C16 5 20 2 27 2 C27 8 23 11 16 11 Z" fill={colors.accent} />
      <Ellipse cx="13" cy="17" rx="2" ry="3" fill={colors.onPrimary} opacity={0.22} />
    </Svg>
  );
}

const LEAF = 'M0 0 C7 -11 24 -11 34 0 C24 11 7 11 0 0 Z';
// Rameau d'olivier au trait: décor de l'accueil. Positions fixes (pas de hasard: rendu identique à chaque ouverture).
const LEAVES = [
  { x: 30, y: 112, a: -40, s: 0.9 }, { x: 52, y: 100, a: 25, s: 0.9 }, { x: 76, y: 86, a: -45, s: 1 }, { x: 100, y: 72, a: 20, s: 1 },
  { x: 124, y: 58, a: -50, s: 1 }, { x: 148, y: 44, a: 15, s: 0.95 }, { x: 170, y: 32, a: -35, s: 0.85 },
];
const OLIVES = [{ x: 64, y: 112, r: 7 }, { x: 112, y: 86, r: 7.5 }, { x: 158, y: 56, r: 6.5 }];

export function OliveBranch({ width = 240 }: { width?: number }) {
  const { colors } = useTheme();
  return (
    <Svg width={width} height={(width * 140) / 200} viewBox="0 0 200 140" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d="M8 126 C58 108 112 78 192 26" stroke={colors.primary} strokeWidth={1.6} fill="none" strokeLinecap="round" />
      {LEAVES.map((l, i) => (
        <G key={i} transform={`translate(${l.x} ${l.y}) rotate(${l.a}) scale(${l.s})`}>
          <Path d={LEAF} stroke={colors.primary} strokeWidth={1.4} fill={colors.primary} fillOpacity={0.1} strokeLinejoin="round" />
        </G>
      ))}
      {OLIVES.map((o, i) => (
        <G key={i}>
          <Path d={`M${o.x} ${o.y - 14} L${o.x} ${o.y - o.r}`} stroke={colors.primary} strokeWidth={1.2} />
          <Ellipse cx={o.x} cy={o.y} rx={o.r * 0.8} ry={o.r} fill={colors.accent} />
        </G>
      ))}
    </Svg>
  );
}

// Nature morte au trait pour l'accueil: un rameau d'olivier, un bol d'amlou (avec sa cuillère) et un pot de miel (avec sa louche).
// Même style que le rameau: trait fin aux couleurs du thème, remplissages très légers. Positions fixes.
const SMALL_LEAVES = [
  { x: 22, y: 78, a: -40, s: 0.62 }, { x: 38, y: 70, a: 25, s: 0.62 }, { x: 56, y: 60, a: -45, s: 0.7 }, { x: 74, y: 50, a: 20, s: 0.7 },
  { x: 92, y: 40, a: -48, s: 0.66 }, { x: 108, y: 32, a: 15, s: 0.6 },
];
const SMALL_OLIVES = [{ x: 48, y: 78, r: 5 }, { x: 86, y: 58, r: 5.5 }];
const AMLOU = '#8A5A35';
export function ProductsStillLife({ width = 280 }: { width?: number }) {
  const { colors } = useTheme();
  const line = { stroke: colors.primary, strokeWidth: 1.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <Svg width={width} height={(width * 160) / 260} viewBox="0 0 260 160" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {/* rameau */}
      <Path d="M8 88 C40 74 80 52 126 24" {...line} fill="none" />
      {SMALL_LEAVES.map((l, i) => (
        <G key={i} transform={`translate(${l.x} ${l.y}) rotate(${l.a}) scale(${l.s})`}>
          <Path d={LEAF} {...line} strokeWidth={1.4 / l.s} fill={colors.primary} fillOpacity={0.1} />
        </G>
      ))}
      {SMALL_OLIVES.map((o, i) => (
        <G key={i}>
          <Path d={`M${o.x} ${o.y - 10} L${o.x} ${o.y - o.r}`} stroke={colors.primary} strokeWidth={1.1} />
          <Ellipse cx={o.x} cy={o.y} rx={o.r * 0.8} ry={o.r} fill={colors.accent} />
        </G>
      ))}
      {/* sol */}
      <Path d="M14 148 L246 148" stroke={colors.primary} strokeOpacity={0.35} strokeWidth={1.2} strokeLinecap="round" />
      {/* bol d'amlou + cuillère */}
      <Path d="M58 116 L112 84" {...line} strokeWidth={2.4} />
      <Path d="M44 114 C48 138 66 147 84 147 C102 147 120 138 124 114 Z" {...line} fill={colors.primary} fillOpacity={0.08} />
      <Ellipse cx={84} cy={114} rx={40} ry={7} {...line} fill={AMLOU} fillOpacity={0.85} />
      <Path d="M58 113 C68 109 78 117 88 112 C98 108 106 115 112 112" stroke="#fff" strokeOpacity={0.35} strokeWidth={1.2} fill="none" />
      <Path d="M52 128 C70 134 98 134 116 128" stroke={colors.accent} strokeWidth={1.4} fill="none" />
      {/* amandes */}
      <Ellipse cx={30} cy={143} rx={3.2} ry={5.5} fill={AMLOU} fillOpacity={0.8} transform="rotate(-35 30 143)" />
      <Ellipse cx={138} cy={144} rx={3} ry={5.2} fill={AMLOU} fillOpacity={0.8} transform="rotate(50 138 144)" />
      {/* pot de miel + louche */}
      <Path d="M156 70 L210 70 C214 70 216 72 216 76 L216 140 C216 144 213 147 209 147 L157 147 C153 147 150 144 150 140 L150 76 C150 72 152 70 156 70 Z" {...line} fill={colors.accent} fillOpacity={0.35} />
      <Path d="M150 92 L216 92" stroke={colors.accent} strokeWidth={1.2} />
      <Path d="M152 58 L214 58 C216 58 218 60 218 62 L218 68 C218 70 216 72 214 72 L152 72 C150 72 148 70 148 68 L148 62 C148 60 150 58 152 58 Z" {...line} fill={colors.primary} fillOpacity={0.12} />
      <Path d="M160 106 L206 106 L206 128 L160 128 Z" {...line} strokeWidth={1.1} fill={colors.background} fillOpacity={0.85} />
      <Path d="M168 117 L198 117" stroke={colors.primary} strokeOpacity={0.6} strokeWidth={1.2} strokeLinecap="round" />
      <Path d="M236 54 L224 118" {...line} strokeWidth={2.2} />
      <Ellipse cx={222} cy={126} rx={6} ry={9} {...line} fill={colors.accent} fillOpacity={0.6} transform="rotate(10 222 126)" />
      <Path d="M216 122 L228 120 M216 127 L228 125 M217 132 L227 130" stroke={colors.primary} strokeWidth={1} />
      <Circle cx={224} cy={143} r={2.4} fill={colors.accent} />
    </Svg>
  );
}

export function ChevronIcon({ size = 22, color, flip }: IconProps & { flip?: boolean }) {
  const { colors } = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color ?? colors.text} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" style={flip ? { transform: [{ scaleX: -1 }] } : undefined}>
      <Path d="M15 5 L8 12 L15 19" />
    </Svg>
  );
}

export function ReceiptIcon({ size = 24, color }: IconProps) {
  const { colors } = useTheme();
  const c = color ?? colors.text;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M6 3 H18 V21 L15 19 L12 21 L9 19 L6 21 Z" />
      <Path d="M9 8 H15 M9 12 H15 M9 16 H12" />
    </Svg>
  );
}

export function SunIcon({ size = 24, color }: IconProps) {
  const { colors } = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color ?? colors.text} strokeWidth={1.6} strokeLinecap="round">
      <Circle cx="12" cy="12" r="4" />
      <Path d="M12 3 V5 M12 19 V21 M3 12 H5 M19 12 H21 M5.6 5.6 L7 7 M17 17 L18.4 18.4 M5.6 18.4 L7 17 M17 7 L18.4 5.6" />
    </Svg>
  );
}

export function MoonIcon({ size = 24, color }: IconProps) {
  const { colors } = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color ?? colors.text} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M20 14.2 A8.2 8.2 0 1 1 9.8 4 A6.6 6.6 0 0 0 20 14.2 Z" />
    </Svg>
  );
}

// Deux flèches en cercle: « transformer » (la scène passe au produit suivant).
export function MorphIcon({ size = 28, color }: IconProps) {
  const { colors } = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color ?? colors.text} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M4.5 11 A7.6 7.6 0 0 1 18 7.4 M18.4 3.6 V7.8 H14.2" />
      <Path d="M19.5 13 A7.6 7.6 0 0 1 6 16.6 M5.6 20.4 V16.2 H9.8" />
    </Svg>
  );
}

export function SlidersIcon({ size = 24, color }: IconProps) {
  const { colors } = useTheme();
  const c = color ?? colors.text;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.6} strokeLinecap="round">
      <Path d="M4 8 H20 M4 16 H20" />
      <Circle cx="9" cy="8" r="2.6" fill={colors.background} />
      <Circle cx="15" cy="16" r="2.6" fill={colors.background} />
    </Svg>
  );
}

export function CheckCircle({ size = 64 }: { size?: number }) {
  const { colors } = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" fill="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Circle cx="32" cy="32" r="29" stroke={colors.primary} strokeWidth={2} />
      <Path d="M20 33 L29 42 L45 24" stroke={colors.primary} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
