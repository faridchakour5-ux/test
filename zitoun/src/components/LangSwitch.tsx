import React from 'react';
import { Pressable, View } from 'react-native';
import { useLang } from '../i18n/LangContext';
import { rowDirection } from '../i18n/layout';
import { LANGS, LANG_NAMES, LANG_SHORT, Lang } from '../i18n/strings';
import { useTheme } from '../theme/ThemeProvider';
import { ZText } from './ZText';

// Choix de la langue dès l'accueil: quelqu'un qui ne lit que l'arabe ou l'anglais doit la trouver sans chercher dans les réglages.
// Le nom complet de chaque langue sert d'étiquette d'accessibilité.
export function LangSwitch({ onChange }: { onChange: (l: Lang) => void }) {
  const { colors } = useTheme();
  const { lang } = useLang();
  return (
    <View accessibilityRole="radiogroup" style={{ flexDirection: rowDirection(lang), alignItems: 'center' }}>
      {LANGS.map((l) => {
        const on = l === lang;
        return (
          <Pressable key={l} testID={`home-lang-${l}`} accessibilityRole="radio" accessibilityLabel={LANG_NAMES[l]} accessibilityState={{ selected: on, checked: on }} onPress={() => onChange(l)} hitSlop={4}
            style={{ minWidth: 40, minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}>
            <ZText center color={on ? colors.text : colors.textMuted} style={{ fontWeight: on ? '600' : '400', fontSize: 15 }}>{LANG_SHORT[l]}</ZText>
            <View style={{ height: 2, width: 14, borderRadius: 1, marginTop: 2, backgroundColor: on ? colors.accent : 'transparent' }} />
          </Pressable>
        );
      })}
    </View>
  );
}
