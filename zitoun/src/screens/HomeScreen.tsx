import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Button } from '../components/Button';
import { InstallButton } from '../components/InstallButton';
import { LangSwitch } from '../components/LangSwitch';
import { Lang } from '../i18n/strings';
import { Logo, MoonIcon, ProductsStillLife, ReceiptIcon, SlidersIcon, SunIcon } from '../components/Icons';
import { Screen } from '../components/Screen';
import { starSceneSupported } from '../components/StarScene';
import { ZText } from '../components/ZText';
import { isDemo } from '../config/shop';
import { FREE_DELIVERY_FROM } from '../domain/pricing';
import { formatMoney } from '../domain/money';
import { useLang } from '../i18n/LangContext';
import { rowDirection } from '../i18n/layout';
import { useTheme } from '../theme/ThemeProvider';
import { SceneHome } from './SceneHome';

interface Props { cartLiters: number; cartItems: number; unsent: boolean; onOrder: () => void; onResume: () => void; onOrders: () => void; onSettings: () => void; onLang: (l: Lang) => void; onNight: (night: boolean) => void }

// Accueil volontairement vide: une marque, une phrase, une seule action.
export function HomeScreen({ cartLiters, cartItems, unsent, onOrder, onResume, onOrders, onSettings, onLang, onNight }: Props) {
  const { colors } = useTheme();
  const { lang, t, tf } = useLang();
  const [scene, setScene] = useState(starSceneSupported); // scène animée si l'appareil le permet; sinon l'accueil classique
  const actions = <Actions onOrders={onOrders} onSettings={onSettings} onLang={onLang} onNight={onNight} />;
  const resume = <>
    {unsent ? <Button testID="unsent-order" variant="text" label={t('notSentHome')} onPress={onOrders} /> : null}
    {cartItems > 0 ? <Button testID="resume-order" variant="text" label={cartLiters > 0 ? `${t('yourOrder')} · ${tf('litersShort', { liters: cartLiters })}` : t('yourOrder')} onPress={onResume} /> : null}
  </>;
  if (scene) return <SceneHome actions={actions} resume={resume} onOrder={onOrder} onLost={() => setScene(false)} />;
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

// Langues, jour/nuit, commandes, réglages.
function Actions({ onOrders, onSettings, onLang, onNight }: Pick<Props, 'onOrders' | 'onSettings' | 'onLang' | 'onNight'>) {
  const { isDark } = useTheme();
  const { lang, t } = useLang();
  const iconButton = (label: string, onPress: () => void, icon: React.ReactNode, testID: string) => (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={8} style={{ width: 44, height: 48, alignItems: 'center', justifyContent: 'center' }}>{icon}</Pressable>
  );
  return (
    <View style={{ flexDirection: rowDirection(lang), alignItems: 'center', gap: 2 }}>
      <LangSwitch onChange={onLang} />
      {iconButton(t(isDark ? 'toDay' : 'toNight'), () => onNight(!isDark), isDark ? <SunIcon /> : <MoonIcon />, 'toggle-night')}
      {iconButton(t('myOrders'), onOrders, <ReceiptIcon />, 'open-orders')}
      {iconButton(t('settings'), onSettings, <SlidersIcon />, 'open-settings')}
    </View>
  );
}
