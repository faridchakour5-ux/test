import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Image, ImageSourcePropType, Pressable, View } from 'react-native';
import { useLang } from '../i18n/LangContext';
import { startAlign } from '../i18n/layout';
import { useTheme } from '../theme/ThemeProvider';
import { ZText } from './ZText';

const WHITE = '#FFFFFF';
// Dégradé sombre en bas de la photo: le texte blanc reste lisible quelle que soit l'image.
const SHADE = ['rgba(20,14,6,0)', 'rgba(20,14,6,0.35)', 'rgba(20,14,6,0.82)'] as const;

interface Props {
  photo: ImageSourcePropType;
  title?: string;
  subtitle?: string;
  height?: number;
  onPress?: () => void;
  testID?: string;
  accessibilityLabel?: string;
}

// Grande carte photo, coins arrondis, titre en blanc sur un dégradé sombre, petit trait aux couleurs de la marque.
export function PhotoCard({ photo, title, subtitle, height = 240, onPress, testID, accessibilityLabel }: Props) {
  const { colors, radius, fontScale } = useTheme();
  const { lang } = useLang();
  const h = Math.round(height * Math.min(fontScale, 1.2));
  const body = (
    <View style={{ height: h, borderRadius: radius + 4, overflow: 'hidden', backgroundColor: colors.surfaceAlt }}>
      <Image source={photo} resizeMode="cover" accessibilityIgnoresInvertColors style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' }} />
      {title ? (
        <>
          <LinearGradient pointerEvents="none" colors={SHADE} locations={[0, 0.45, 1]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '75%' }} />
          <View style={{ position: 'absolute', left: 22, right: 22, bottom: 20, gap: 6 }}>
            <ZText variant="title" color={WHITE}>{title}</ZText>
            {subtitle ? <ZText variant="body" color={WHITE} style={{ fontStyle: 'italic', opacity: 0.95 }}>{subtitle}</ZText> : null}
            <View style={{ flexDirection: 'row', alignSelf: startAlign(lang), marginTop: 6, width: 72, height: 4, borderRadius: 2, overflow: 'hidden' }}>
              <View style={{ flex: 1, backgroundColor: colors.accent }} />
              <View style={{ flex: 1, backgroundColor: '#B7C98E' }} />
              <View style={{ flex: 1, backgroundColor: colors.accent }} />
            </View>
          </View>
        </>
      ) : null}
    </View>
  );
  if (!onPress) return <View testID={testID}>{body}</View>;
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? title} onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.92 : 1, transform: [{ scale: pressed ? 0.99 : 1 }] })}>
      {body}
    </Pressable>
  );
}
