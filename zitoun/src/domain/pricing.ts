import { CartLine } from './order';
import { Bilingual, Intensity, ProductKind, resolveLine } from './catalog';
import { StringKey } from '../i18n/strings';
import { getCity } from './delivery';

// Remises selon le TOTAL de litres de la commande (pas par ligne): plus on commande, moins le litre coûte.
export const VOLUME_TIERS: { liters: number; pct: number }[] = [{ liters: 10, pct: 5 }, { liters: 20, pct: 8 }, { liters: 50, pct: 9 }];
// Un palier ne doit jamais rendre une quantité plus chère que la suivante (vérifié par domain.test.ts).
// Livraison offerte au-delà de ce montant (après remise), en dirhams.
export const FREE_DELIVERY_FROM = 800;
export const MAX_ORDER_LITERS = 200; // au-delà, on invite à contacter le vendeur

export const discountPct = (liters: number): number => VOLUME_TIERS.reduce((pct, t) => (liters >= t.liters ? t.pct : pct), 0);
// Prochain palier (pour inciter doucement à commander un peu plus), ou null.
export const nextTier = (liters: number) => VOLUME_TIERS.find((t) => liters < t.liters) ?? null;

export interface QuoteLine { id: string; packagingId: string; kind: ProductKind; name: Bilingual; packLabel: StringKey; intensity?: Intensity; count: number; liters: number; grams: number; total: number }
export interface Quote {
  lines: QuoteLine[];
  liters: number; // litres d'huile (l'amlou et le miel n'en comptent pas)
  grams: number; // poids total d'amlou et de miel
  subtotal: number;
  pct: number;
  discount: number;
  afterDiscount: number;
  deliveryFee: number | null; // null: ville pas encore choisie, ou frais à confirmer par le vendeur (« Autre ville »)
  freeDelivery: boolean;
  total: number; // à payer à la livraison
  remainingForFree: number; // dirhams qui manquent pour la livraison offerte (0 si déjà offerte)
}

// Calcule tout en dirhams entiers. Une ligne dont le produit ou le conditionnement n'existe plus (catalogue modifié) est ignorée.
// La remise volume ne porte que sur l'huile (selon les litres d'huile); la livraison offerte tient compte de tout.
export function quote(cart: CartLine[], cityId?: string | null): Quote {
  const lines: QuoteLine[] = [];
  for (const l of cart) {
    const r = resolveLine(l.oilId, l.packagingId);
    const count = Math.floor(Number(l.count));
    if (!r || !Number.isFinite(count) || count < 1) continue;
    lines.push({ id: l.oilId, packagingId: l.packagingId, kind: r.kind, name: r.name, packLabel: r.packLabel, intensity: r.intensity, count, liters: r.liters * count, grams: r.grams * count, total: r.unitPrice * count });
  }
  const liters = lines.reduce((s, l) => s + l.liters, 0);
  const grams = lines.reduce((s, l) => s + l.grams, 0);
  const subtotal = lines.reduce((s, l) => s + l.total, 0);
  const oilSubtotal = lines.filter((l) => l.kind === 'oil').reduce((s, l) => s + l.total, 0);
  const pct = discountPct(liters);
  const discount = Math.round((oilSubtotal * pct) / 100);
  const afterDiscount = subtotal - discount;
  const city = cityId ? getCity(cityId) : undefined;
  const freeDelivery = lines.length > 0 && afterDiscount >= FREE_DELIVERY_FROM && city?.fee !== null; // « Autre ville »: rien n'est promis
  const deliveryFee = city ? (freeDelivery ? 0 : city.fee) : null;
  const total = afterDiscount + (deliveryFee ?? 0);
  const remainingForFree = freeDelivery || lines.length === 0 || city?.fee === null ? 0 : FREE_DELIVERY_FROM - afterDiscount;
  return { lines, liters, grams, subtotal, pct, discount, afterDiscount, deliveryFee, freeDelivery, total, remainingForFree };
}
