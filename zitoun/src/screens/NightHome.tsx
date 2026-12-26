import React, { useState } from 'react';
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { Logo, MorphIcon } from '../components/Icons';
import { InstallButton } from '../components/InstallButton';
import { StarScene } from '../components/StarScene';
import { ZText } from '../components/ZText';
import { isDemo } from '../config/shop';
import { ProductKind } from '../domain/catalog';
import { formatMoney } from '../domain/money';
import { FREE_DELIVERY_FROM } from '../domain/pricing';
import { useLang } from '../i18n/LangContext';
import { rowDirection, startAlign } from '../i18n/layout';
import { isRtl } from '../i18n/strings';
import { DarkTheme, useTheme } from '../theme/ThemeProvider';
import { CATEGORIES } from './OilsScreen';

interface Props { actions: React.ReactNode; resume: React.ReactNode; onOrder: () => void; onLost: () => void }

// Accueil du site web: une mer la nuit, la lune, et une poussière d'or qui dessine le produit choisi.
// Toujours sur fond sombre (c'est une scène de nuit), quel que soit le réglage; les autres écrans gardent leur fond.
export function NightHome(props: Props) {
  return <DarkTheme><Night {...props} /></DarkTheme>;
}

function Night({ actions, resume, onOrder, onLost }: Props) {
  const { colors, fontScale } = useTheme();
  const { lang, t, tf } = useLang();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [kind, setKind] = useState<ProductKind>('oil');
  const [scrolled, setScrolled] = useState(false); // gros caractères: le texte défile devant la scène, qu'on assombrit alors pour rester lisible
  const index = CATEGORIES.findIndex((c) => c.kind === kind);
  const current = CATEGORIES[index];
  // Écran large: texte d'un côté, produit de l'autre. Téléphone: produit en haut, texte en bas.
  const wide = width >= 820 && width > height;
  const side = isRtl(lang) ? -1 : 1;

  return (
    <View testID="home" style={{ flex: 1, backgroundColor: '#050B12', overflow: 'hidden' }}>
      <StarScene kind={kind} shiftX={wide ? 0.3 * side : 0} shiftY={wide ? 0 : height < 720 ? 0.22 : 0.2} onLost={onLost} />
      {scrolled ? <View testID="scene-dim" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, pointerEvents: 'none', backgroundColor: 'rgba(5,11,18,0.8)' }} /> : null}
      <ScrollView onScroll={(e) => setScrolled(e.nativeEvent.contentOffset.y > 40)} scrollEventThrottle={32} showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, justifyContent: 'space-between', gap: 24, paddingTop: insets.top + 12, paddingBottom: insets.bottom + (wide ? 44 : 18), paddingHorizontal: wide ? 48 : 22 }}>
        <View style={{ gap: 14 }}>
          <View style={{ flexDirection: rowDirection(lang), flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 8 }}>
            <View style={{ flexDirection: rowDirection(lang), alignItems: 'center', gap: 8 }}>
              <Logo size={30} />
              <ZText variant="title">{t('appName')}</ZText>
              {isDemo() ? <View testID="demo-badge" style={{ borderRadius: 999, borderWidth: 1, borderColor: colors.accent, paddingHorizontal: 8, paddingVertical: 1 }}><ZText variant="label" color={colors.accent}>{t('demoBadge')}</ZText></View> : null}
            </View>
            {actions}
          </View>
        </View>

        {/* vide volontaire: c'est la place du produit */}
        <View style={{ minHeight: wide ? 60 : Math.max(150, height * 0.3) }} />

        <View style={{ gap: 18, width: '100%', maxWidth: wide ? 430 : 520, alignSelf: wide ? startAlign(lang) : 'center' }}>
          <View style={{ flexDirection: rowDirection(lang), alignItems: 'center', gap: 14 }}>
            <View style={{ flex: 1, gap: 4 }} accessibilityLiveRegion="polite">
              <ZText testID="scene-title" variant="display" style={wide ? { fontSize: 58 * fontScale, lineHeight: 74 * fontScale } : undefined}>{t(current.title)}</ZText>
              <ZText color={colors.text}>{t(current.sub)}</ZText>
            </View>
            <Pressable testID="scene-next" accessibilityRole="button" accessibilityLabel={t('sceneNext')} onPress={() => setKind(CATEGORIES[(index + 1) % CATEGORIES.length].kind)}
              style={({ pressed }) => ({ width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: colors.accent, backgroundColor: 'rgba(5,11,18,0.55)', transform: [{ scale: pressed ? 0.94 : 1 }] })}>
              <MorphIcon color={colors.accent} />
            </Pressable>
          </View>
          <View accessibilityRole="radiogroup" style={{ flexDirection: rowDirection(lang), flexWrap: 'wrap', gap: 8 }}>
            {CATEGORIES.map((c) => {
              const on = c.kind === kind;
              return (
                <Pressable key={c.kind} testID={`scene-${c.kind}`} accessibilityRole="radio" accessibilityState={{ selected: on, checked: on }} accessibilityLabel={t(c.title)} onPress={() => setKind(c.kind)}
                  style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 15, borderRadius: 999, borderWidth: 1, borderColor: on ? colors.accent : 'rgba(242,240,223,0.35)', backgroundColor: 'rgba(5,11,18,0.55)' }}>
                  <ZText color={on ? colors.accent : colors.text} style={{ fontSize: Math.round(15 * fontScale) }}>{t(c.title)}</ZText>
                </Pressable>
              );
            })}
          </View>
          <View style={{ gap: 10 }}>
            <Button testID="start-order" label={t('order')} onPress={onOrder} />
            {resume}
            <InstallButton />
          </View>
          <View>
            <ZText variant="small" center={!wide}>{t('deliveryLine')}</ZText>
            <ZText variant="small" center={!wide}>{tf('freeFrom', { amount: formatMoney(FREE_DELIVERY_FROM, lang) })}</ZText>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
