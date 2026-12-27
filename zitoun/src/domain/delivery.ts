import { Bilingual } from './catalog';
import { Lang } from '../i18n/strings';

// ⚠️ EXEMPLES À ADAPTER: villes desservies, frais de livraison (dirhams) et délai minimal (jours) sont fictifs.
// `fee: null` = frais à confirmer par le vendeur.
export interface City { id: string; name: Bilingual; fee: number | null; leadDays: number }
// « Autre ville »: le client écrit le nom de sa ville, le vendeur confirme les frais et la date sur WhatsApp.
export const OTHER_CITY = 'other';
export const CITIES: City[] = [
  { id: 'casablanca', name: { fr: 'Casablanca', ar: 'الدار البيضاء', en: 'Casablanca' }, fee: 25, leadDays: 1 },
  { id: 'mohammedia', name: { fr: 'Mohammedia', ar: 'المحمدية', en: 'Mohammedia' }, fee: 30, leadDays: 1 },
  { id: 'rabat', name: { fr: 'Rabat', ar: 'الرباط', en: 'Rabat' }, fee: 30, leadDays: 2 },
  { id: 'sale', name: { fr: 'Salé', ar: 'سلا', en: 'Sale' }, fee: 30, leadDays: 2 },
  { id: 'kenitra', name: { fr: 'Kénitra', ar: 'القنيطرة', en: 'Kenitra' }, fee: 40, leadDays: 2 },
  { id: 'marrakech', name: { fr: 'Marrakech', ar: 'مراكش', en: 'Marrakesh' }, fee: 40, leadDays: 2 },
  { id: 'fes', name: { fr: 'Fès', ar: 'فاس', en: 'Fez' }, fee: 40, leadDays: 2 },
  { id: 'meknes', name: { fr: 'Meknès', ar: 'مكناس', en: 'Meknes' }, fee: 40, leadDays: 2 },
  { id: 'tanger', name: { fr: 'Tanger', ar: 'طنجة', en: 'Tangier' }, fee: 50, leadDays: 3 },
  { id: 'agadir', name: { fr: 'Agadir', ar: 'أكادير', en: 'Agadir' }, fee: 50, leadDays: 3 },
  { id: 'oujda', name: { fr: 'Oujda', ar: 'وجدة', en: 'Oujda' }, fee: 60, leadDays: 3 },
  { id: OTHER_CITY, name: { fr: 'Autre ville', ar: 'مدينة أخرى', en: 'Another city' }, fee: null, leadDays: 3 },
];
export const getCity = (id: string): City | undefined => CITIES.find((c) => c.id === id);

export type Slot = 'morning' | 'afternoon' | 'evening';
export const SLOTS: Slot[] = ['morning', 'afternoon', 'evening'];
export const MAX_DAYS_AHEAD = 45;
export const DAY_CHIPS = 14; // nombre de jours proposés d'un coup à l'écran

// Jours au format AAAA-MM-JJ (heure locale), sans fuseau: une date de livraison est un jour du calendrier, pas un instant.
const pad = (n: number) => String(n).padStart(2, '0');
export const toDay = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export function parseDay(day: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12); // midi: à l'abri des changements d'heure
  return toDay(d) === day ? d : null; // refuse 2026-02-31
}
export function addDays(day: string, n: number): string {
  const d = parseDay(day);
  if (!d) return day;
  d.setDate(d.getDate() + n);
  return toDay(d);
}

// ⚠️ EXEMPLES À ADAPTER: heure limite de commande et jours sans livraison.
// Après cette heure, la commande compte comme passée le lendemain (le vendeur a le temps de la préparer).
export const CUTOFF_HOUR = 16;
export const CLOSED_WEEKDAYS: number[] = [0]; // 0 = dimanche … 6 = samedi
// Jours fériés à date fixe au Maroc (MM-JJ).
export const CLOSED_YEARLY: string[] = ['01-01', '01-11', '01-14', '05-01', '07-30', '08-14', '08-20', '08-21', '10-31', '11-06', '11-18'];
// Fêtes religieuses et congés du vendeur: leur date change chaque année, à ajouter ici (AAAA-MM-JJ).
export const CLOSED_DAYS: string[] = [];

export const orderDay = (now: Date): string => (now.getHours() >= CUTOFF_HOUR ? addDays(toDay(now), 1) : toDay(now));
export function isClosed(day: string): boolean {
  const d = parseDay(day);
  return !d || CLOSED_WEEKDAYS.includes(d.getDay()) || CLOSED_YEARLY.includes(day.slice(5)) || CLOSED_DAYS.includes(day);
}

// Premier jour de livraison possible depuis `today` pour cette ville (ville inconnue: délai le plus long, par prudence).
export function earliestDay(today: string, cityId?: string | null): string {
  const lead = (cityId && getCity(cityId)?.leadDays) || Math.max(...CITIES.map((c) => c.leadDays));
  let day = addDays(today, lead);
  for (let i = 0; i < MAX_DAYS_AHEAD && isClosed(day); i++) day = addDays(day, 1);
  return day;
}
export const latestDay = (today: string): string => addDays(today, MAX_DAYS_AHEAD);
export const availableDays = (today: string, cityId?: string | null, count = DAY_CHIPS): string[] => {
  const days: string[] = [];
  for (let d = earliestDay(today, cityId); d <= latestDay(today) && days.length < count; d = addDays(d, 1)) if (!isClosed(d)) days.push(d);
  return days;
};
export const isDeliverable = (day: string, today: string, cityId?: string | null): boolean =>
  parseDay(day) !== null && !isClosed(day) && day >= earliestDay(today, cityId) && day <= latestDay(today);

const WEEKDAYS: Record<Lang, string[]> = {
  fr: ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'],
  ar: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
};
// Noms des mois usuels au Maroc en arabe (« نونبر », « دجنبر »…).
const MONTHS: Record<Lang, string[]> = {
  fr: ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'],
  ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'ماي', 'يونيو', 'يوليوز', 'غشت', 'شتنبر', 'أكتوبر', 'نونبر', 'دجنبر'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};
export function formatDay(day: string, lang: Lang): { weekday: string; dayOfMonth: string; month: string; full: string } {
  const d = parseDay(day);
  if (!d) return { weekday: '', dayOfMonth: '', month: '', full: day };
  const weekday = WEEKDAYS[lang][d.getDay()];
  const month = MONTHS[lang][d.getMonth()];
  return { weekday, dayOfMonth: String(d.getDate()), month, full: `${weekday} ${d.getDate()} ${month}` };
}
