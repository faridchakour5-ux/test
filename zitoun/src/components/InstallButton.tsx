import React, { useEffect, useState } from 'react';
import { Button } from './Button';
import { useLang } from '../i18n/LangContext';
import { getInstallPrompt, onInstallChange, promptInstall } from '../web/install';

// Visible seulement quand le navigateur propose d'installer l'application (version web).
export function InstallButton() {
  const { t } = useLang();
  const [available, setAvailable] = useState(() => getInstallPrompt() !== null);
  useEffect(() => {
    const refresh = () => setAvailable(getInstallPrompt() !== null);
    refresh(); // l'évènement a pu arriver entre le premier rendu et maintenant
    return onInstallChange(refresh);
  }, []);
  if (!available) return null;
  return <Button testID="install-app" variant="secondary" label={t('install')} onPress={() => { void promptInstall().then(() => setAvailable(getInstallPrompt() !== null)); }} />;
}
