import React, { useState } from 'react';
import { Share, View } from 'react-native';
import { Button } from '../components/Button';
import { CheckCircle } from '../components/Icons';
import { Screen } from '../components/Screen';
import { ZText } from '../components/ZText';
import { useLang } from '../i18n/LangContext';
import { useTheme } from '../theme/ThemeProvider';

interface Props { id: string; message: string; opened: boolean; demo?: boolean; onReopen: () => void; onSent: () => void; onDone: () => void }

// WhatsApp est ouvert, mais seul le client sait s'il a appuyé sur « Envoyer »: on le lui demande avant de dire merci.
export function DoneScreen({ id, message, opened, demo, onReopen, onSent, onDone }: Props) {
  const { colors, radius } = useTheme();
  const { t, tf } = useLang();
  const [sent, setSent] = useState(false);
  const finished = demo || sent;
  return (
    <Screen testID="done" footer={finished ? <Button testID="done-button" label={t('done')} onPress={onDone} /> : <>
      <Button testID="done-sent" label={t('doneYes')} onPress={() => { onSent(); setSent(true); }} />
      <Button testID="done-reopen" variant="secondary" label={t('doneReopen')} onPress={onReopen} />
      <Button testID="done-later" variant="text" label={t('doneLater')} onPress={onDone} />
    </>}>
      <View style={{ flex: 1, justifyContent: 'center', gap: 20, alignItems: 'center', paddingTop: 40 }}>
        {finished ? <CheckCircle /> : null}
        <ZText variant="title" center>{t(finished ? 'doneThanksTitle' : 'doneTitle')}</ZText>
        <ZText center accessibilityLiveRegion="polite">{t(demo ? 'doneDemo' : sent ? 'doneThanks' : opened ? 'doneAsk' : 'doneNoWhatsapp')}</ZText>
        <ZText variant="label" center>{tf('orderNumber', { id })}</ZText>
        {demo || (!opened && !sent) ? (
          <View style={{ gap: 12, alignSelf: 'stretch' }}>
            <View style={{ borderWidth: 1, borderColor: colors.border, borderRadius: radius, backgroundColor: colors.surface, padding: 16 }}>
              <ZText variant="small" color={colors.text} selectable>{message}</ZText>
            </View>
            {demo ? null : <Button testID="share-message" variant="secondary" label={t('share')} onPress={() => { void Share.share({ message }).catch(() => {}); }} />}
          </View>
        ) : null}
      </View>
    </Screen>
  );
}
