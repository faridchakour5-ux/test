import { Lang } from '../i18n/strings';

// Nombre à virgule: « 0,3 » en français, « 0.3 » en anglais, « 0٫3 » en arabe.
export const formatDecimal = (n: number, lang: Lang): string => String(n).replace('.', lang === 'ar' ? '٫' : lang === 'en' ? '.' : ',');

// Poids lisible: 750 g, 1,5 kg (virgule en français, point en anglais, virgule arabe en arabe).
export function formatWeight(grams: number, lang: Lang): string {
  const g = Math.max(0, Math.round(Number.isFinite(grams) ? grams : 0));
  const unit = lang === 'ar' ? { g: 'غ', kg: 'كغ' } : { g: 'g', kg: 'kg' };
  if (g < 1000) return `${g} ${unit.g}`;
  const kg = formatDecimal(Math.round(g / 10) / 100, lang);
  return `${kg} ${unit.kg}`;
}
