import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Button } from '../components/Button';
import { InstallButton } from '../components/InstallButton';
import { LangSwitch } from '../components/LangSwitch';
import { Lang } from '../i18n/strings';
import { Logo, ProductsStillLife, ReceiptIcon, SlidersIcon } from '../components/Icons';
import { Screen } from '../components/Screen';
import { starSceneSupported } from '../components/StarScene';
import { ZText } from '../components/ZText';
import { isDemo } from '../config/shop';
import { FREE_DELIVERY_FROM } from '../domain/pricing';
import { formatMoney } from '../domain/money';
import { useLang } from '../i18n/LangContext';
import { rowDirection } from '../i18n/layout';
import { useTheme } from '../theme/ThemeProvider';
import { NightHome } from './NightHome';

interface Props { cartLiters: number; cartItems: number; onOrder: () => void; onResume: () => void; onOrders: () => void; onSettings: () => void; onLang: (l: Lang) => void }

// Accueil volontairement vide: une marque, une phrase, une seule action.
export function HomeScreen({ cartLiters, cartItems, onOrder, onResume, onOrders, onSettings, onLang }: Props) {
  const { colors } = useTheme();
  const { lang, t, tf } = useLang();
  const [night, setNight] = useState(starSceneSupported); // site web avec carte graphique: scène animée; sinon l'accueil classique
  const actions = <Actions onOrders={onOrders} onSettings={onSettings} onLang={onLang} />;
  const resume = cartItems > 0 ? <Button testID="resume-order" variant="text" label={cartLiters > 0 ? `${t('yourOrder')} · ${tf('litersShort', { liters: cartLiters })}` : t('yourOrder')} onPress={onResume} /> : null;
  if (night) return <NightHome actions={actions} resume={resume} onOrder={onOrder} onLost={() => setNight(false)} />;
  return (
    <Screen
      testID="home"
      right={actions}
      footer={
        <>
          <Button testID="start-order" label={t('order')} onPress={onOrder} />
          {resume}
        </>
      }
    >
      <View style={{ flexDirection: rowDirection(lang), alignItems: 'center', gap: 10 }}>
        <Logo />
        <ZText variant="title">{t('appName')}</ZText>
        {isDemo() ? <View testID="demo-badge" style={{ borderRadius: 999, backgroundColor: colors.accent, paddingHorizontal: 10, paddingVertical: 2 }}><ZText variant="label" color={colors.onAccent}>{t('demoBadge')}</ZText></View> : null}
      </View>
      <View style={{ flex: 1, justifyContent: 'center', gap: 28, paddingVertical: 24 }}>
        <View style={{ alignItems: 'center', opacity: 0.95 }}><ProductsStillLife width={290} /></View>
        <View style={{ gap: 14 }}>
          <View style={{ width: 40, height: 3, borderRadius: 2, backgroundColor: colors.accent }} />
          <ZText variant="label">{t('tagline')}</ZText>
          <ZText variant="display">{t('homeSub')}</ZText>
        </View>
        <View style={{ gap: 4 }}>
          <ZText variant="small">{t('deliveryLine')}</ZText>
          <ZText variant="small">{tf('freeFrom', { amount: formatMoney(FREE_DELIVERY_FROM, lang) })}</ZText>
        </View>
        <InstallButton />
      </View>
    </Screen>
  );
}

// Langues, commandes, réglages. Composant à part: ses couleurs suivent le thème de l'endroit où il est posé (nuit ou crème).
function Actions({ onOrders, onSettings, onLang }: Pick<Props, 'onOrders' | 'onSettings' | 'onLang'>) {
  const { lang, t } = useLang();
  const iconButton = (label: string, onPress: () => void, icon: React.ReactNode, testID: string) => (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={8} style={{ width: 44, height: 48, alignItems: 'center', justifyContent: 'center' }}>{icon}</Pressable>
  );
  return (
    <View style={{ flexDirection: rowDirection(lang), alignItems: 'center', gap: 2 }}>
      <LangSwitch onChange={onLang} />
      {iconButton(t('myOrders'), onOrders, <ReceiptIcon />, 'open-orders')}
      {iconButton(t('settings'), onSettings, <SlidersIcon />, 'open-settings')}
    </View>
  );
}
