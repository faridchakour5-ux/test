import { ar } from './locales/ar';
import { en } from './locales/en';
import { fr, StringKey } from './locales/fr';

// Langues de l'interface. D'autres (anglais, espagnol…) pourront s'ajouter: il suffit d'un fichier de plus dans locales/.
export type Lang = 'fr' | 'ar' | 'en';
export type { StringKey };
export const LANGS: Lang[] = ['fr', 'ar', 'en'];
// Nom de chaque langue écrit dans sa propre langue: on la reconnaît même si on ne comprend pas l'interface.
export const LANG_NAMES: Record<Lang, string> = { fr: 'Français', ar: 'العربية', en: 'English' };
// Abréviation affichée sur l'accueil (le nom complet sert d'étiquette d'accessibilité).
export const LANG_SHORT: Record<Lang, string> = { fr: 'FR', ar: 'عربي', en: 'EN' };

const STRINGS: Record<Lang, Record<StringKey, string>> = { fr, ar, en };
export const RTL_LANGS: Lang[] = ['ar'];
export const isRtl = (lang: Lang) => RTL_LANGS.includes(lang);

// Repli sûr sur le français si un texte venait à manquer.
export const t = (lang: Lang, key: StringKey): string => STRINGS[lang]?.[key] || fr[key] || key;

// Texte avec variables: « {amount} » est remplacé par la valeur fournie.
export function tf(lang: Lang, key: StringKey, vars: Record<string, string | number>): string {
  return t(lang, key).replace(/\{(\w+)\}/g, (_m, name: string) => String(vars[name] ?? ''));
}

// Contenu multilingue (noms d'huiles, villes…) avec repli sûr (anglais absent → français); un texte vide compte comme absent.
export function pick(obj: Partial<Record<Lang, string>>, lang: Lang): string {
  return obj[lang] || obj.fr || obj.en || obj.ar || '';
}

// Langue au premier lancement: celle du téléphone si elle est proposée (arabe, anglais), sinon le français
// (ensuite le choix sauvegardé prime).
export function langFromLocale(locale: string | undefined | null): Lang {
  const code = typeof locale === 'string' ? locale.trim().toLowerCase().split(/[-_]/)[0] : '';
  return code === 'ar' || code === 'en' ? code : 'fr';
}
export function deviceLang(): Lang {
  try { return langFromLocale(Intl.DateTimeFormat().resolvedOptions().locale); } catch { return 'fr'; }
}
