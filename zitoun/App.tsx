import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useRef, useState } from 'react';
import { Linking, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SELLER_LANG, isDemo, sellerWhatsapp } from './src/config/shop';
import { cartCount, cartLiters, buildOrderMessage, newOrderId, validateOrder, whatsappUrl } from './src/domain/order';
import { MAX_ORDER_LITERS, quote } from './src/domain/pricing';
import { orderDay } from './src/domain/delivery';
import { LangProvider, useLang } from './src/i18n/LangContext';
import { useBrowserBack } from './src/navigation/useBrowserBack';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { useHardwareBack } from './src/navigation/useHardwareBack';
import { CartScreen } from './src/screens/CartScreen';
import { DeliveryScreen } from './src/screens/DeliveryScreen';
import { DoneScreen } from './src/screens/DoneScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { OilScreen } from './src/screens/OilScreen';
import { TreatScreen } from './src/screens/TreatScreen';
import { CategoryScreen } from './src/screens/CategoryScreen';
import { ProductKind } from './src/domain/catalog';
import { OilsScreen } from './src/screens/OilsScreen';
import { OrdersScreen } from './src/screens/OrdersScreen';
import { ReviewScreen } from './src/screens/ReviewScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { useAppData } from './src/state/useAppData';
import { useFonts } from 'expo-font';
import { ThemeProvider, useTheme } from './src/theme/ThemeProvider';
import { SCRIPT_FONT_FILES } from './src/theme/fonts';

type Route =
  | { name: 'home' } | { name: 'oils' } | { name: 'oil'; oilId: string } | { name: 'treat'; treatId: string } | { name: 'category'; kind: ProductKind } | { name: 'cart' } | { name: 'delivery' } | { name: 'review' }
  | { name: 'done'; id: string; message: string; opened: boolean; demo: boolean } | { name: 'orders' } | { name: 'settings' };

// `clock` est injectable: les tests fixent « aujourd'hui » (les dates de livraison en dépendent).
export default function App(props: { clock?: () => Date }) {
  return <ErrorBoundary><Zitoun {...props} /></ErrorBoundary>;
}

function Zitoun({ clock = () => new Date() }: { clock?: () => Date }) {
  const app = useAppData();
  // Les polices sont dans l'application (aucun téléchargement); en attendant leur chargement, les titres restent à empattement.
  const [fontsLoaded, fontsError] = useFonts(SCRIPT_FONT_FILES);
  return (
    <SafeAreaProvider>
      <ThemeProvider paletteId={app.data.palette} textSize={app.data.textSize} appearance={app.data.appearance} scriptFonts={fontsLoaded && !fontsError}>
        <LangProvider lang={app.data.lang}>
          <Root app={app} clock={clock} />
        </LangProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

function Root({ app, clock }: { app: ReturnType<typeof useAppData>; clock: () => Date }) {
  const { colors, isDark } = useTheme();
  const { t, tf } = useLang();
  const { data } = app;
  const [stack, setStack] = useState<Route[]>([{ name: 'home' }]);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const sendingNow = useRef(false); // garde immédiate contre le double appui (l'état n'est à jour qu'au rendu suivant)
  const route = stack[stack.length - 1];
  const today = orderDay(clock()); // après l'heure limite, la commande compte pour le lendemain

  const push = useCallback((r: Route) => { setSendError(null); setStack((s) => [...s, r]); }, []);
  const pop = useCallback(() => { setSendError(null); setStack((s) => (s.length > 1 ? s.slice(0, -1) : s)); }, []);
  const home = useCallback(() => { setSendError(null); setStack([{ name: 'home' }]); }, []);
  // Retourne à l'écran « huiles » déjà ouvert plutôt que d'en empiler un second.
  const toOils = useCallback(() => setStack((s) => { const i = s.findIndex((r) => r.name === 'oils'); return i >= 0 ? s.slice(0, i + 1) : [...s, { name: 'oils' }]; }), []);

  useBrowserBack(stack.length, (depth) => { setSendError(null); setStack((s) => s.slice(0, depth)); });
  useHardwareBack(() => {
    if (route.name === 'done') { home(); return true; }
    if (stack.length > 1) { pop(); return true; }
    return false; // accueil: le système ferme l'application
  });

  // Rouvre WhatsApp avec un message déjà préparé.
  const reopen = (id: string, message: string) => {
    const seller = sellerWhatsapp();
    const show = (opened: boolean) => setStack([{ name: 'home' }, { name: 'done', id, message, opened, demo: false }]);
    if (!seller) { show(false); return; }
    Linking.openURL(whatsappUrl(seller, message)).then(() => show(true), () => show(false));
  };

  const send = async () => {
    if (sendingNow.current) return;
    const errors = validateOrder(data.cart, data.customer, orderDay(clock()));
    if (errors.length > 0) { setSendError(tf(errors[0], { liters: MAX_ORDER_LITERS })); return; }
    const demo = isDemo();
    const seller = sellerWhatsapp();
    if (!demo && !seller) { setSendError(t('eSeller')); return; }
    sendingNow.current = true;
    setSending(true);
    try {
      const q = quote(data.cart, data.customer.cityId);
      const now = clock();
      const id = newOrderId(now);
      const message = buildOrderMessage(q, data.customer, id, SELLER_LANG);
      // Notée AVANT d'ouvrir WhatsApp (le téléphone peut fermer Zitoun entre-temps), et « pas encore envoyée » tant que le client ne l'a pas dit.
      app.placeOrder({ id, createdAt: now.toISOString(), lines: data.cart, liters: q.liters, total: q.total, cityId: data.customer.cityId, cityOther: data.customer.cityOther, day: data.customer.day, sent: demo, message: demo ? '' : message });
      app.setCustomer({ ...data.customer, day: '', slot: '', note: '' }); // le reste (nom, téléphone, adresse) est gardé pour la prochaine fois
      setStack([{ name: 'home' }, { name: 'done', id, message, opened: true, demo }]);
      let opened = true;
      // Démonstration: on n'ouvre rien (pas de message à un vrai numéro par erreur), on montre seulement le message.
      if (demo || !seller) opened = false;
      else { try { await Linking.openURL(whatsappUrl(seller, message)); } catch { opened = false; } }
      if (!opened) setStack((s) => s.map((r) => (r.name === 'done' && r.id === id ? { ...r, opened } : r)));
    } finally {
      sendingNow.current = false;
      setSending(false);
    }
  };

  let screen: React.ReactNode;
  switch (route.name) {
    case 'oils':
      screen = <OilsScreen onBack={pop} onCategory={(kind) => push({ name: 'category', kind })} />;
      break;
    case 'category':
      screen = <CategoryScreen kind={route.kind} onBack={pop} onPickOil={(oilId) => push({ name: 'oil', oilId })} onPickTreat={(treatId) => push({ name: 'treat', treatId })} />;
      break;
    case 'oil':
      screen = <OilScreen oilId={route.oilId} cartLiters={cartLiters(data.cart)} onBack={pop} onAdd={(line) => { app.addToCart(line); setStack((s) => [...s.slice(0, -1), { name: 'cart' }]); }} />;
      break;
    case 'treat':
      screen = <TreatScreen treatId={route.treatId} onBack={pop} onAdd={(line) => { app.addToCart(line); setStack((s) => [...s.slice(0, -1), { name: 'cart' }]); }} />;
      break;
    case 'cart':
      screen = <CartScreen cart={data.cart} onBack={pop} onChangeCount={app.setLineCount} onRemove={app.removeLine} onAddAnother={toOils} onNext={() => push({ name: 'delivery' })} />;
      break;
    case 'delivery':
      screen = <DeliveryScreen customer={data.customer} cart={data.cart} today={today} onChange={app.setCustomer} onBack={pop} onNext={() => push({ name: 'review' })} />;
      break;
    case 'review':
      screen = <ReviewScreen cart={data.cart} customer={data.customer} error={sendError} sending={sending} onBack={pop} onSend={() => { void send(); }} />;
      break;
    case 'done':
      screen = <DoneScreen id={route.id} message={route.message} opened={route.opened} demo={route.demo} onReopen={() => reopen(route.id, route.message)} onSent={() => app.markSent(route.id)} onDone={home} />;
      break;
    case 'orders':
      screen = <OrdersScreen orders={data.orders} today={today} onSend={(o) => reopen(o.id, o.message)} onSent={app.markSent} onBack={pop} onReorder={(o) => { app.reorder(o.lines); push({ name: 'cart' }); }} />;
      break;
    case 'settings':
      screen = <SettingsScreen palette={data.palette} textSize={data.textSize} appearance={data.appearance} onBack={pop} onLang={app.setLang} onPalette={app.setPalette} onTextSize={app.setTextSize} onAppearance={app.setAppearance} onErase={app.eraseAll} />;
      break;
    default:
      screen = <HomeScreen cartLiters={cartLiters(data.cart)} cartItems={cartCount(data.cart)} unsent={data.orders.some((o) => !o.sent)} onOrder={() => push({ name: 'oils' })} onResume={() => push({ name: 'cart' })} onOrders={() => push({ name: 'orders' })} onSettings={() => push({ name: 'settings' })} onLang={app.setLang} onNight={(night) => app.setAppearance(night ? 'dark' : 'light')} />;
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {app.ready ? screen : null}
    </View>
  );
}
