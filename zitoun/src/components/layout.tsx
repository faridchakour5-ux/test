import React from 'react';
import { View, useWindowDimensions } from 'react-native';
import { useLang } from '../i18n/LangContext';
import { rowDirection } from '../i18n/layout';

// Téléphone, tablette, ordinateur: largeurs à partir desquelles la page change de forme.
export const TABLET = 700;
export const DESKTOP = 1000;
export const FORM_WIDTH = 640; // formulaires et textes: au-delà, les lignes deviennent pénibles à lire
export const PAGE_WIDTH = 1120; // listes de produits et fiches

// Cartes en 1 colonne (téléphone), 2 (tablette) ou 3 (ordinateur).
export function Grid({ children, gap = 16 }: { children: React.ReactNode; gap?: number }) {
  const { width } = useWindowDimensions();
  const { lang } = useLang();
  const items = React.Children.toArray(children);
  const columns = width >= DESKTOP ? 3 : width >= TABLET ? 2 : 1;
  if (columns === 1) return <View style={{ gap }}>{items}</View>;
  const rows = Array.from({ length: Math.ceil(items.length / columns) }, (_, r) => items.slice(r * columns, (r + 1) * columns));
  return (
    <View testID={`grid-${columns}`} style={{ gap }}>
      {rows.map((row, r) => (
        <View key={r} style={{ flexDirection: rowDirection(lang), gap }}>
          {Array.from({ length: columns }, (_, c) => <View key={c} style={{ flex: 1 }}>{row[c]}</View>)}
        </View>
      ))}
    </View>
  );
}

// Hauteur des cartes photo: plus hautes sur grand écran, pour que le titre reste sous le produit.
export function useCardHeight(phone: number): number {
  const { width, height } = useWindowDimensions();
  if (width < TABLET || height < 520) return phone;
  return width >= DESKTOP ? 380 : 330;
}

// Fiche produit: photo au-dessus du texte (téléphone, tablette debout) ou à côté (tablette couchée, ordinateur).
export function PhotoAndText({ photo, children }: { photo: (height: number) => React.ReactNode; children: React.ReactNode }) {
  const { width, height } = useWindowDimensions();
  const { lang } = useLang();
  if (width < TABLET || width < height) return <View style={{ gap: 24 }}>{photo(width >= TABLET ? 320 : 220)}{children}</View>;
  return (
    <View testID="side-by-side" style={{ flexDirection: rowDirection(lang), gap: width >= DESKTOP ? 48 : 28, alignItems: 'flex-start' }}>
      <View style={{ flex: 1 }}>{photo(Math.max(240, Math.min(560, height - 220)))}</View>
      <View style={{ flex: 1, gap: 24 }}>{children}</View>
    </View>
  );
}
