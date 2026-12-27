import React, { useState } from 'react';
import { View } from 'react-native';
import { Button } from '../components/Button';
import { Chip } from '../components/Chip';
import { PhotoCard } from '../components/PhotoCard';
import { photoFor } from '../components/photos';
import { Screen, Divider } from '../components/Screen';
import { PhotoAndText } from '../components/layout';
import { Stepper } from '../components/Stepper';
import { ZText } from '../components/ZText';
import { JARS, getJar, getTreat, jarPrice } from '../domain/catalog';
import { formatMoney } from '../domain/money';
import { CartLine, MAX_COUNT_PER_LINE } from '../domain/order';
import { formatWeight } from '../domain/weight';
import { useLang } from '../i18n/LangContext';
import { rowDirection } from '../i18n/layout';
import { pick } from '../i18n/strings';

interface Props { treatId: string; onBack: () => void; onAdd: (line: CartLine) => void }

// Fiche d'un amlou ou d'un miel: vendu en pots, au prix du kilo.
export function TreatScreen({ treatId, onBack, onAdd }: Props) {
  const { lang, t, tf } = useLang();
  const treat = getTreat(treatId);
  const [jarId, setJarId] = useState('jar500');
  const [count, setCount] = useState(1);
  if (!treat) return <Screen onBack={onBack}><ZText>{t('productsTitle')}</ZText></Screen>;

  const jar = getJar(jarId) ?? JARS[0];
  const total = jarPrice(treat, jar) * count;
  return (
    <Screen
      testID="treat"
      wide
      onBack={onBack}
      footer={<Button testID="add-to-order" label={`${t('addToOrder')} · ${formatMoney(total, lang)}`} onPress={() => onAdd({ oilId: treat.id, packagingId: jar.id, count })} />}
    >
      <PhotoAndText photo={(height) => <PhotoCard photo={photoFor(treat.id, treat.kind)} height={height} />}>
      <View style={{ gap: 12 }}>
        <ZText variant="display">{pick(treat.name, lang)}</ZText>
        <ZText>{pick(treat.blurb, lang)}</ZText>
        <ZText variant="small">{pick(treat.region, lang)}</ZText>
        {treat.kind === 'honey' ? <ZText variant="small">{t('honeyWarning')}</ZText> : null}
      </View>
      <Divider />
      <View style={{ gap: 14 }}>
        <ZText variant="title">{t('howManyJars')}</ZText>
        <ZText variant="label">{t('packaging')}</ZText>
        <View style={{ flexDirection: rowDirection(lang), flexWrap: 'wrap', gap: 8 }}>
          {JARS.map((j) => <Chip key={j.id} testID={`pack-${j.id}`} label={t(j.label)} selected={j.id === jar.id} onPress={() => { setJarId(j.id); setCount(1); }} />)}
        </View>
      </View>
      <View style={{ gap: 14 }}>
        <ZText variant="label">{t('count')}</ZText>
        <Stepper value={count} max={MAX_COUNT_PER_LINE} onChange={setCount} />
        <ZText variant="heading" testID="weight-total">{tf('weightTotal', { weight: formatWeight(jar.grams * count, lang) })}</ZText>
        <ZText variant="small">{tf('perKg', { price: formatMoney(treat.pricePerKg, lang) })}</ZText>
      </View>
      </PhotoAndText>
    </Screen>
  );
}
