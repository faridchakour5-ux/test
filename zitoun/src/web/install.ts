import { Platform } from 'react-native';

// Installation de la version web (PWA). Le navigateur (Chrome, Edge, Samsung Internet) propose l'installation par un évènement
// « beforeinstallprompt », capté dès le chargement de la page (public/index.html) et gardé dans `__zitounInstall`.
// Sur Android (application native) et sur iPhone/Safari (qui n'a pas cet évènement), rien n'est proposé.
export interface InstallPrompt { prompt: () => Promise<void>; userChoice?: Promise<{ outcome: string }> }
interface Holder { __zitounInstall?: InstallPrompt | null; addEventListener?: (n: string, cb: () => void) => void; removeEventListener?: (n: string, cb: () => void) => void }

const holder = (): Holder => globalThis as unknown as Holder;

export function getInstallPrompt(): InstallPrompt | null {
  if (Platform.OS !== 'web') return null;
  return holder().__zitounInstall ?? null;
}

// Appelle `cb` quand la possibilité d'installer apparaît ou disparaît. Renvoie la fonction qui arrête l'écoute.
export function onInstallChange(cb: () => void): () => void {
  const h = holder();
  if (Platform.OS !== 'web' || !h.addEventListener) return () => {};
  h.addEventListener('zitoun-install-ready', cb);
  return () => h.removeEventListener?.('zitoun-install-ready', cb);
}

// Ouvre la fenêtre d'installation du navigateur. L'évènement ne sert qu'une fois: il est oublié ensuite.
export async function promptInstall(): Promise<boolean> {
  const p = getInstallPrompt();
  if (!p) return false;
  try {
    await p.prompt();
    const choice = await p.userChoice;
    return choice?.outcome === 'accepted';
  } catch {
    return false;
  } finally {
    holder().__zitounInstall = null;
  }
}
