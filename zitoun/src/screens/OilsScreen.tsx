import React from 'react';
import { View } from 'react-native';
import { PhotoCard } from '../components/PhotoCard';
import { CATEGORY_PHOTOS } from '../components/photos';
import { Screen } from '../components/Screen';
import { ZText } from '../components/ZText';
import { ProductKind } from '../domain/catalog';
import { useLang } from '../i18n/LangContext';
import { StringKey } from '../i18n/strings';

// Les catégories: une grande photo cliquable chacune.
export const CATEGORIES: { kind: ProductKind; title: StringKey; sub: StringKey }[] = [
  { kind: 'oil', title: 'oilsSection', sub: 'chooseOilSub' },
  { kind: 'amlou', title: 'amlouSection', sub: 'amlouSub' },
  { kind: 'honey', title: 'honeySection', sub: 'honeySub' },
];

export function OilsScreen({ onBack, onCategory }: { onBack: () => void; onCategory: (kind: ProductKind) => void }) {
  const { t } = useLang();
  return (
    <Screen testID="oils" onBack={onBack}>
      <ZText variant="title">{t('productsTitle')}</ZText>
      <View style={{ gap: 16 }}>
        {CATEGORIES.map((c) => (
          <PhotoCard key={c.kind} testID={`cat-${c.kind}`} photo={CATEGORY_PHOTOS[c.kind]} title={t(c.title)} subtitle={t(c.sub)} height={250} onPress={() => onCategory(c.kind)} />
        ))}
      </View>
    </Screen>
  );
}
