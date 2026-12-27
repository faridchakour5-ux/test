import React, { useState } from 'react';
import { I18nManager, Platform, Pressable, View } from 'react-native';
import { Button } from '../components/Button';
import { SellerContact } from '../components/SellerContact';
import { SELLER_NAME } from '../config/shop';
import { Chip } from '../components/Chip';
import { Screen } from '../components/Screen';
import { ZText } from '../components/ZText';
import { LANGS, LANG_NAMES, Lang, isRtl } from '../i18n/strings';
import { useLang } from '../i18n/LangContext';
import { rowDirection } from '../i18n/layout';
import { PALETTE_DICTIONARY, PALETTE_IDS, PaletteId } from '../theme/palettes';
import { APPEARANCES, Appearance, TEXT_SIZES, TextSize, useTheme } from '../theme/ThemeProvider';

interface Props {
  palette: PaletteId; textSize: TextSize; appearance: Appearance;
  onBack: () => void; onLang: (l: Lang) => void; onPalette: (p: PaletteId) => void; onTextSize: (s: TextSize) => void; onAppearance: (a: Appearance) => void; onErase: () => void;
}

const SIZE_LABEL = { normal: 'sizeNormal', large: 'sizeLarge', xlarge: 'sizeXLarge' } as const;
const APPEARANCE_LABEL = { light: 'bgLight', dark: 'bgDark', system: 'bgSystem' } as const;

export function SettingsScreen({ palette, textSize, appearance, onBack, onLang, onPalette, onTextSize, onAppearance, onErase }: Props) {
  const { colors, isDark, radius } = useTheme();
  const { lang, t, tf } = useLang();
  const [erase, setErase] = useState<'no' | 'ask' | 'done'>('no');
  const row = { flexDirection: rowDirection(lang), flexWrap: 'wrap', gap: 8 } as const;
  return (
    <Screen testID="settings" onBack={onBack}>
      <ZText variant="title">{t('settings')}</ZText>

      <View style={{ gap: 12 }}>
        <ZText variant="label">{t('langTitle')}</ZText>
        <View style={row}>{LANGS.map((l) => <Chip key={l} testID={`lang-${l}`} label={LANG_NAMES[l]} selected={l === lang} onPress={() => onLang(l)} />)}</View>
        {/* le site n'en a pas besoin: il s'adapte tout de suite */}
        {Platform.OS !== 'web' && isRtl(lang) !== Boolean(I18nManager.isRTL) ? <ZText variant="small" accessibilityLiveRegion="polite">{t('restartRtl')}</ZText> : null}
      </View>

      <View style={{ gap: 12 }}>
        <ZText variant="label">{t('bgTitle')}</ZText>
        <View style={row}>{APPEARANCES.map((a) => <Chip key={a} testID={`bg-${a}`} label={t(APPEARANCE_LABEL[a])} selected={a === appearance} onPress={() => onAppearance(a)} />)}</View>
      </View>

      <View style={{ gap: 12 }}>
        <ZText variant="label">{t('colors')}</ZText>
        <View style={{ gap: 10 }}>
          {PALETTE_IDS.map((id) => {
            const entry = PALETTE_DICTIONARY[id];
            const p = isDark ? entry.dark : entry.light;
            const selected = id === palette;
            return (
              <Pressable
                key={id}
                testID={`palette-${id}`}
                accessibilityRole="radio"
                accessibilityLabel={`${entry.name[lang]}. ${entry.mood[lang]}`}
                accessibilityState={{ selected, checked: selected }}
                onPress={() => onPalette(id)}
                style={{ flexDirection: rowDirection(lang), alignItems: 'center', gap: 14, padding: 14, borderRadius: radius, borderWidth: selected ? 2 : 1, borderColor: selected ? colors.primary : colors.border, backgroundColor: colors.surface }}
              >
                <View style={{ flexDirection: rowDirection(lang) }}>
                  {[p.background, p.primary, p.accent].map((c, i) => <View key={i} style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: c, borderWidth: 1, borderColor: colors.border, marginStart: i ? -8 : 0 }} />)}
                </View>
                <View style={{ flex: 1 }}>
                  <ZText style={{ fontWeight: selected ? '600' : '400' }}>{entry.name[lang]}</ZText>
                  <ZText variant="small">{entry.mood[lang]}</ZText>
                </View>
                {selected ? <ZText color={colors.primary} style={{ fontWeight: '600' }}>✓</ZText> : null}
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={{ gap: 12 }}>
        <ZText variant="label">{t('textSizeTitle')}</ZText>
        <View style={row}>{TEXT_SIZES.map((s) => <Chip key={s} testID={`size-${s}`} label={t(SIZE_LABEL[s])} selected={s === textSize} onPress={() => onTextSize(s)} />)}</View>
      </View>

      <View style={{ gap: 6 }}>
        <ZText variant="label">{t('termsTitle')}</ZText>
        {SELLER_NAME ? <ZText variant="small">{tf('soldBy', { name: SELLER_NAME })}</ZText> : null}
        <ZText variant="small">{t('termsBody')}</ZText>
        <SellerContact />
      </View>

      <View style={{ gap: 10 }}>
        <ZText variant="label">{t('privacyTitle')}</ZText>
        <ZText variant="small">{t('privacyBody')}</ZText>
        {erase === 'no' ? <Button testID="erase" variant="secondary" label={t('erase')} onPress={() => setErase('ask')} /> : null}
        {erase === 'ask' ? <>
          <ZText accessibilityLiveRegion="polite">{t('eraseAsk')}</ZText>
          <Button testID="erase-yes" label={t('eraseYes')} onPress={() => { onErase(); setErase('done'); }} />
          <Button testID="erase-no" variant="text" label={t('cancel')} onPress={() => setErase('no')} />
        </> : null}
        {erase === 'done' ? <ZText testID="erased" accessibilityLiveRegion="polite">{t('erased')}</ZText> : null}
      </View>
    </Screen>
  );
}
