import { Lang, pick, t, tf } from '../i18n/strings';
import { SHOP_NAME } from '../config/shop';
import { INTENSITY_LABEL, resolveLine } from './catalog';
import { OTHER_CITY, SLOTS, Slot, formatDay, getCity, isDeliverable } from './delivery';
import { formatMoney } from './money';
import { formatLocalPhone, normalizePhone } from './phone';
import { MAX_ORDER_LITERS, Quote, quote } from './pricing';
import { formatWeight } from './weight';

// `oilId` = identifiant du produit (une huile, un amlou ou un miel): le nom est gardé tel quel pour ne pas casser les sauvegardes.
export interface CartLine { oilId: string; packagingId: string; count: number }
export const MAX_COUNT_PER_LINE = 50;

const sameLine = (a: CartLine, b: CartLine) => a.oilId === b.oilId && a.packagingId === b.packagingId;
const litersOf = (l: CartLine) => (resolveLine(l.oilId, l.packagingId)?.liters ?? 0) * l.count;
// Combien de conditionnements de plus tiennent encore: limité par les litres d'huile (0 litre pour l'amlou et le miel: seul le plafond par ligne s'applique).
const roomFor = (cart: CartLine[], liters: number, skip = 0) => (liters > 0 ? Math.floor((MAX_ORDER_LITERS - (cartLiters(cart) - skip)) / liters) : MAX_COUNT_PER_LINE);
export const cartLiters = (cart: CartLine[]): number => cart.reduce((s, l) => s + litersOf(l), 0);
export const cartCount = (cart: CartLine[]): number => cart.reduce((s, l) => s + l.count, 0);

// Ajoute une ligne (fusionne avec la même huile + même conditionnement). Ne dépasse jamais MAX_ORDER_LITERS: la ligne est
// réduite au nombre qui rentre encore (peut valoir 0: rien n'est ajouté).
export function addLine(cart: CartLine[], line: CartLine): CartLine[] {
  const r = resolveLine(line.oilId, line.packagingId);
  const count = Math.floor(Number(line.count));
  if (!r || !Number.isFinite(count) || count < 1) return cart;
  const existing = cart.find((l) => sameLine(l, line));
  const room = roomFor(cart, r.liters);
  const add = Math.min(count, room, MAX_COUNT_PER_LINE - (existing?.count ?? 0));
  if (add < 1) return cart;
  return existing
    ? cart.map((l) => (l === existing ? { ...l, count: l.count + add } : l))
    : [...cart, { oilId: line.oilId, packagingId: line.packagingId, count: add }];
}

// Change le nombre d'une ligne (0 ou moins = la retirer); plafonné comme addLine.
export function setLineCount(cart: CartLine[], index: number, count: number): CartLine[] {
  const line = cart[index];
  if (!line) return cart;
  const wanted = Math.floor(Number(count));
  if (!Number.isFinite(wanted) || wanted < 1) return cart.filter((_, i) => i !== index);
  const r = resolveLine(line.oilId, line.packagingId);
  if (!r) return cart.filter((_, i) => i !== index);
  const max = Math.min(MAX_COUNT_PER_LINE, roomFor(cart, r.liters, litersOf(line)));
  return cart.map((l, i) => (i === index ? { ...l, count: Math.max(1, Math.min(wanted, max)) } : l));
}

export const removeLine = (cart: CartLine[], index: number): CartLine[] => cart.filter((_, i) => i !== index);

export interface Customer { name: string; phone: string; cityId: string; cityOther: string; address: string; day: string; slot: Slot | ''; note: string }
export const EMPTY_CUSTOMER: Customer = { name: '', phone: '', cityId: '', cityOther: '', address: '', day: '', slot: '', note: '' };

export type OrderError = 'eEmpty' | 'eTooMany' | 'eName' | 'ePhone' | 'eCity' | 'eAddress' | 'eDate' | 'eSlot';

// Nom de la ville à afficher: celle de la liste, ou celle que le client a écrite (« Autre ville »).
export function cityLabel(c: Pick<Customer, 'cityId' | 'cityOther'>, lang: Lang): string {
  const city = getCity(c.cityId);
  return (c.cityId === OTHER_CITY && cleanText(c.cityOther)) || (city ? pick(city.name, lang) : c.cityId);
}

// Vérifie la commande; renvoie les erreurs dans l'ordre d'affichage (liste vide = commande valide).
export function validateOrder(cart: CartLine[], c: Customer, today: string): OrderError[] {
  const errors: OrderError[] = [];
  const q = quote(cart);
  if (q.lines.length === 0) errors.push('eEmpty');
  else if (q.liters > MAX_ORDER_LITERS) errors.push('eTooMany');
  const name = c.name.trim();
  if (name.length < 2 || name.length > 60) errors.push('eName');
  if (!normalizePhone(c.phone)) errors.push('ePhone');
  if (!getCity(c.cityId) || (c.cityId === OTHER_CITY && cleanText(c.cityOther).length < 2)) errors.push('eCity');
  const address = c.address.trim();
  if (address.length < 6 || address.length > 200) errors.push('eAddress');
  if (!isDeliverable(c.day, today, c.cityId)) errors.push('eDate');
  if (!SLOTS.includes(c.slot as Slot)) errors.push('eSlot');
  return errors;
}

// Numéro de commande lisible au téléphone: ZT-251123-A3F9 (date + 4 caractères sans ambiguïté).
const ID_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sans I, L, O, 0, 1
export function newOrderId(now: Date = new Date(), rand: () => number = Math.random): string {
  const yy = String(now.getFullYear()).slice(2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  let suffix = '';
  for (let i = 0; i < 4; i++) suffix += ID_CHARS[Math.min(ID_CHARS.length - 1, Math.floor(rand() * ID_CHARS.length))];
  return `ZT-${yy}${mm}${dd}-${suffix}`;
}

const SLOT_KEY = { morning: 'slotMorning', afternoon: 'slotAfternoon', evening: 'slotEvening' } as const;

// Texte saisi par le client, nettoyé avant d'entrer dans le message: caractères de contrôle et marques de sens d'écriture
// (U+202A-U+202E, U+2066-U+2069, qui peuvent maquiller un texte) retirés; un champ d'une ligne ne peut pas inventer de
// nouvelles lignes (« Total : 1 DH » glissé dans l'adresse ne ressemble pas à une ligne du récapitulatif).
const INVISIBLE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;
export const cleanText = (s: string, multiline = false): string => {
  const t = String(s ?? '').replace(INVISIBLE, '');
  return (multiline ? t.replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n') : t.replace(/\s+/g, ' ')).trim();
};

// Message envoyé au vendeur (dans la langue du vendeur). Ne contient que ce que le client a saisi pour sa livraison.
export function buildOrderMessage(q: Quote, c: Customer, id: string, lang: Lang): string {
  const phone = normalizePhone(c.phone);
  const money = (n: number) => formatMoney(n, lang);
  const day = formatDay(c.day, lang).full;
  const slot = c.slot ? t(lang, SLOT_KEY[c.slot]) : '';
  const out: string[] = [
    `${SHOP_NAME} — ${tf(lang, 'orderNumber', { id })}`,
    '',
    `${t(lang, 'name')} : ${cleanText(c.name)}`,
    `${t(lang, 'phone')} : ${phone ? formatLocalPhone(phone) : cleanText(c.phone)}`,
    `${t(lang, 'city')} : ${cityLabel(c, lang)}`,
    `${t(lang, 'address')} : ${cleanText(c.address)}`,
    `${t(lang, 'whenQ')} : ${day}${slot ? ` · ${slot}` : ''}`,
    '',
    `${t(lang, 'yourOrder')} :`,
  ];
  for (const l of q.lines) {
    const quantity = l.kind === 'oil' ? tf(lang, 'litersShort', { liters: l.liters }) : formatWeight(l.grams, lang);
    const detail = l.intensity ? ` (${t(lang, INTENSITY_LABEL[l.intensity])})` : '';
    out.push(`• ${pick(l.name, lang)}${detail} — ${l.count} × ${t(lang, l.packLabel)} = ${quantity} — ${money(l.total)}`);
  }
  out.push('', `${t(lang, 'subtotal')} : ${money(q.subtotal)}`);
  if (q.pct > 0) out.push(`${tf(lang, 'volumeDiscount', { pct: q.pct })} : −${money(q.discount)}`);
  out.push(`${t(lang, 'deliveryFee')} : ${q.deliveryFee === 0 ? t(lang, 'freeLabel') : q.deliveryFee === null ? t(lang, 'feeToConfirm') : money(q.deliveryFee)}`);
  out.push(`${t(lang, q.deliveryFee === null ? 'totalNoDelivery' : 'total')} (${t(lang, 'payOnDelivery')}) : ${money(q.total)}`);
  const note = cleanText(c.note, true).slice(0, 300);
  if (note) out.push('', `${t(lang, 'note')} :`, note);
  return out.join('\n');
}

// Un emoji coupé en deux (texte tronqué) ferait échouer encodeURIComponent: les moitiés seules sont retirées, les emojis entiers gardés.
const wholeCharacters = (s: string): string => s.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]/g, (m) => (m.length === 2 ? m : ''));
export const whatsappUrl = (number: string, message: string): string => `https://wa.me/${number}?text=${encodeURIComponent(wholeCharacters(message))}`;

