import React from 'react';
import { View } from 'react-native';
import { PhotoCard } from '../components/PhotoCard';
import { photoFor } from '../components/photos';
import { Screen } from '../components/Screen';
import { Grid, useCardHeight } from '../components/layout';
import { ZText } from '../components/ZText';
import { INTENSITY_LABEL, OILS, ProductKind, TREATS, oilsByIntensity } from '../domain/catalog';
import { formatMoney } from '../domain/money';
import { useLang } from '../i18n/LangContext';
import { pick } from '../i18n/strings';
import { CATEGORIES } from './OilsScreen';

interface Props { kind: ProductKind; onBack: () => void; onPickOil: (id: string) => void; onPickTreat: (id: string) => void }

// Les produits d'une catégorie, chacun avec sa photo.
export function CategoryScreen({ kind, onBack, onPickOil, onPickTreat }: Props) {
  const { lang, t, tf } = useLang();
  const height = useCardHeight(210);
  const cat = CATEGORIES.find((c) => c.kind === kind) ?? CATEGORIES[0];
  const items = kind === 'oil'
    ? oilsByIntensity(OILS).map((o) => ({ id: o.id, testID: `oil-${o.id}`, title: pick(o.name, lang), sub: `${t(INTENSITY_LABEL[o.intensity])} · ${tf('fromPerLiter', { price: formatMoney(o.pricePerLiter, lang) })}`, onPress: () => onPickOil(o.id) }))
    : TREATS.filter((x) => x.kind === kind).map((x) => ({ id: x.id, testID: `treat-${x.id}`, title: pick(x.name, lang), sub: `${pick(x.region, lang)} · ${tf('perKg', { price: formatMoney(x.pricePerKg, lang) })}`, onPress: () => onPickTreat(x.id) }));
  return (
    <Screen testID={`category-${kind}`} onBack={onBack} wide>
      <View style={{ gap: 6 }}>
        <ZText variant="title">{t(cat.title)}</ZText>
        <ZText variant="small">{t(cat.sub)}</ZText>
      </View>
      <Grid>
        {items.map((it) => (
          <PhotoCard key={it.id} testID={it.testID} photo={photoFor(it.id, kind)} title={it.title} subtitle={it.sub} height={height} accessibilityLabel={`${it.title}, ${it.sub}`} onPress={it.onPress} />
        ))}
      </Grid>
    </Screen>
  );
}
