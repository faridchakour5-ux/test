import React from 'react';
import { View } from 'react-native';
import { Button } from '../components/Button';
import { SellerContact } from '../components/SellerContact';
import { Screen, Divider } from '../components/Screen';
import { ZText } from '../components/ZText';
import { resolveLine } from '../domain/catalog';
import { formatDay, isDeliverable, toDay } from '../domain/delivery';
import { cityLabel } from '../domain/order';
import { formatMoney } from '../domain/money';
import { useLang } from '../i18n/LangContext';
import { pick } from '../i18n/strings';
import { PlacedOrder } from '../state/data';
import { rowDirection } from '../i18n/layout';

interface Props { orders: PlacedOrder[]; today: string; onSend: (order: PlacedOrder) => void; onSent: (id: string) => void; onBack: () => void; onReorder: (order: PlacedOrder) => void }

export function OrdersScreen({ orders, today, onSend, onSent, onBack, onReorder }: Props) {
  const { lang, t, tf } = useLang();
  return (
    <Screen testID="orders" onBack={onBack}>
      <ZText variant="title">{t('ordersTitle')}</ZText>
      {orders.length === 0 ? <ZText muted>{t('noOrders')}</ZText> : null}
      <View style={{ gap: 20 }}>
        {orders.map((o) => {
          const late = !o.sent && !isDeliverable(o.day, today, o.cityId);
          return (
            <View key={o.id} testID={`order-${o.id}`} style={{ gap: 8 }}>
              <View style={{ flexDirection: rowDirection(lang), justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
                <ZText variant="label">{o.id}</ZText>
                <ZText variant="small">{formatDay(toDay(new Date(o.createdAt)), lang).full}</ZText>
              </View>
              {o.sent ? null : <ZText style={{ fontWeight: '600' }}>{t('notSent')}</ZText>}
              {o.lines.map((l) => {
                const r = resolveLine(l.oilId, l.packagingId);
                return r ? <View key={`${l.oilId}-${l.packagingId}`}><ZText variant="heading">{pick(r.name, lang)}</ZText><ZText variant="small">{l.count} × {t(r.packLabel)}</ZText></View> : null;
              })}
              <ZText variant="small">{o.liters > 0 ? `${tf('litersShort', { liters: o.liters })} · ` : ''}{formatMoney(o.total, lang)}</ZText>
              {o.day ? <ZText variant="small">{tf('deliveryOn', { date: formatDay(o.day, lang).full, city: cityLabel(o, lang) })}</ZText> : null}
              {late ? <ZText variant="small">{t('tooLate')}</ZText> : null}
              {!o.sent && !late ? <Button testID={`send-${o.id}`} label={t('sendWhatsapp')} onPress={() => onSend(o)} /> : null}
              {o.sent ? null : <Button testID={`sent-${o.id}`} variant="text" label={t('doneYes')} onPress={() => onSent(o.id)} />}
              <Button testID={`reorder-${o.id}`} variant="secondary" label={t('reorder')} onPress={() => onReorder(o)} />
              <Divider />
            </View>
          );
        })}
      </View>
      <SellerContact />
    </Screen>
  );
}
