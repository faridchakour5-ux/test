import React, { useState } from 'react';
import { Linking, View } from 'react-native';
import { SELLER_LANG, isDemo, sellerWhatsapp } from '../config/shop';
import { whatsappUrl } from '../domain/order';
import { useLang } from '../i18n/LangContext';
import { t as text } from '../i18n/strings';
import { Button } from './Button';
import { ZText } from './ZText';

// « Une question ? »: ouvre WhatsApp avec le vendeur. En démonstration, rien ne s'ouvre; sans numéro, le bouton n'existe pas.
export function SellerContact() {
  const { t } = useLang();
  const [info, setInfo] = useState<'contactDemo' | 'contactFail' | null>(null);
  const demo = isDemo();
  const seller = sellerWhatsapp();
  if (!demo && !seller) return null;
  const open = () => {
    if (demo || !seller) { setInfo('contactDemo'); return; }
    setInfo(null);
    Linking.openURL(whatsappUrl(seller, text(SELLER_LANG, 'contactMessage'))).catch(() => setInfo('contactFail'));
  };
  return (
    <View style={{ gap: 4 }}>
      <Button testID="contact-seller" variant="text" label={t('contact')} onPress={open} />
      {info ? <ZText variant="small" center accessibilityLiveRegion="polite">{t(info)}</ZText> : null}
    </View>
  );
}
