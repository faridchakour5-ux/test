import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { DEFAULT_PALETTE, PALETTE_DICTIONARY, PaletteId } from './palettes';
import { Palette } from './tokens';

// Confort de lecture: taille du texte et des zones tactiles.
export type TextSize = 'normal' | 'large' | 'xlarge';
export const TEXT_SIZES: TextSize[] = ['normal', 'large', 'xlarge'];

// Fond: crème (par défaut, même si le téléphone est en mode sombre), sombre, ou comme le téléphone.
export type Appearance = 'light' | 'dark' | 'system';
export const APPEARANCES: Appearance[] = ['light', 'dark', 'system'];
export const DEFAULT_APPEARANCE: Appearance = 'light';
export const resolveDark = (appearance: Appearance, systemScheme: string | null | undefined): boolean =>
  appearance === 'dark' || (appearance === 'system' && systemScheme === 'dark');
const SCALE: Record<TextSize, { fontScale: number; minTouch: number }> = {
  normal: { fontScale: 1, minTouch: 52 },
  large: { fontScale: 1.18, minTouch: 58 },
  xlarge: { fontScale: 1.36, minTouch: 66 },
};

export interface Theme {
  colors: Palette;
  isDark: boolean;
  fontScale: number;
  minTouch: number;
  radius: number;
  font: (size: number) => number;
  paletteId: PaletteId;
  textSize: TextSize;
  scriptFonts: boolean; // les polices manuscrites sont chargées (sinon: police à empattement en attendant)
}

export function buildTheme(isDark: boolean, paletteId: PaletteId = DEFAULT_PALETTE, textSize: TextSize = 'normal', scriptFonts = false): Theme {
  const entry = PALETTE_DICTIONARY[paletteId] ?? PALETTE_DICTIONARY[DEFAULT_PALETTE];
  const s = SCALE[textSize] ?? SCALE.normal;
  return { colors: isDark ? entry.dark : entry.light, isDark, fontScale: s.fontScale, minTouch: s.minTouch, radius: 20, font: (size) => Math.round(size * s.fontScale), paletteId, textSize, scriptFonts };
}

const ThemeContext = createContext<Theme>(buildTheme(false));

export function ThemeProvider({ paletteId = DEFAULT_PALETTE, textSize = 'normal', appearance = DEFAULT_APPEARANCE, scriptFonts = false, children }: { paletteId?: PaletteId; textSize?: TextSize; appearance?: Appearance; scriptFonts?: boolean; children: React.ReactNode }) {
  const isDark = resolveDark(appearance, useColorScheme());
  const theme = useMemo(() => buildTheme(isDark, paletteId, textSize, scriptFonts), [isDark, paletteId, textSize, scriptFonts]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

// Même palette et même taille de texte, mais toujours sur fond sombre (scène de nuit de l'accueil web).
export function DarkTheme({ children }: { children: React.ReactNode }) {
  const { paletteId, textSize, scriptFonts } = useTheme();
  const theme = useMemo(() => buildTheme(true, paletteId, textSize, scriptFonts), [paletteId, textSize, scriptFonts]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
