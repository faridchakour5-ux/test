import React from 'react';
import { Pressable, View } from 'react-native';
import { Screen } from '../components/Screen';
import { IntensityMeter } from '../components/IntensityMeter';
import { ZText } from '../components/ZText';
import { OILS, TREATS, oilsByIntensity } from '../domain/catalog';
import { formatMoney } from '../domain/money';
import { pick } from '../i18n/strings';
import { useLang } from '../i18n/LangContext';
import { rowDirection } from '../i18n/layout';
import { useTheme } from '../theme/ThemeProvider';

interface Props { onBack: () => void; onPick: (oilId: string) => void; onPickTreat: (treatId: string) => void }

export function OilsScreen({ onBack, onPick, onPickTreat }: Props) {
  const { colors, radius } = useTheme();
  const { lang, t, tf } = useLang();
  const card = { backgroundColor: colors.surface, borderRadius: radius, borderWidth: 1, borderColor: colors.border, padding: 20, gap: 12 } as const;
  return (
    <Screen testID="oils" onBack={onBack}>
      <ZText variant="title">{t('productsTitle')}</ZText>

      <View style={{ gap: 14 }}>
        <View style={{ gap: 4 }}>
          <ZText variant="label">{t('oilsSection')}</ZText>
          <ZText variant="small">{t('chooseOilSub')}</ZText>
        </View>
        {oilsByIntensity(OILS).map((oil) => (
          <Pressable
            key={oil.id}
            testID={`oil-${oil.id}`}
            accessibilityRole="button"
            accessibilityLabel={`${pick(oil.name, lang)}, ${tf('perLiter', { price: formatMoney(oil.pricePerLiter, lang) })}`}
            onPress={() => onPick(oil.id)}
            style={({ pressed }) => ({ ...card, opacity: pressed ? 0.9 : 1 })}
          >
            <IntensityMeter level={oil.intensity} />
            <ZText variant="heading">{pick(oil.name, lang)}</ZText>
            <View style={{ flexDirection: rowDirection(lang), justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 }}>
              <ZText variant="small" style={{ flex: 1 }}>{pick(oil.region, lang)}</ZText>
              <ZText variant="price">{tf('perLiter', { price: formatMoney(oil.pricePerLiter, lang) })}</ZText>
            </View>
          </Pressable>
        ))}
      </View>

      <View style={{ gap: 14 }}>
        <ZText variant="label">{t('treatsSection')}</ZText>
        {TREATS.map((x) => (
          <Pressable
            key={x.id}
            testID={`treat-${x.id}`}
            accessibilityRole="button"
            accessibilityLabel={`${pick(x.name, lang)}, ${tf('perKg', { price: formatMoney(x.pricePerKg, lang) })}`}
            onPress={() => onPickTreat(x.id)}
            style={({ pressed }) => ({ ...card, opacity: pressed ? 0.9 : 1 })}
          >
            <ZText variant="heading">{pick(x.name, lang)}</ZText>
            <View style={{ flexDirection: rowDirection(lang), justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 }}>
              <ZText variant="small" style={{ flex: 1 }}>{pick(x.region, lang)}</ZText>
              <ZText variant="price">{tf('perKg', { price: formatMoney(x.pricePerKg, lang) })}</ZText>
            </View>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}
