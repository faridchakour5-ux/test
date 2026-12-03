import { Lang, StringKey } from '../i18n/strings';

// ⚠️ EXEMPLES À REMPLACER: noms, régions, acidités, années de récolte et PRIX (en dirhams le litre, ou le kilo pour l'amlou et le miel) sont fictifs.
// Modifier cette liste suffit à changer le catalogue de l'application.
export type Intensity = 1 | 2 | 3 | 4 | 5;
export type UseId = 'salad' | 'cooking' | 'tajine' | 'grill' | 'bread' | 'care';
export type Bilingual = Record<Lang, string>;

export interface Oil {
  id: string;
  name: Bilingual;
  region: Bilingual;
  variety: Bilingual;
  intensity: Intensity;
  acidity: number; // acidité libre en % (huile vierge extra: 0,8 % au plus)
  harvest: number; // année de récolte
  pricePerLiter: number; // dirhams, entier
  uses: UseId[];
}

export const OILS: Oil[] = [
  { id: 'saiss-doux', name: { fr: 'Doux du Saïss', ar: 'حلو سايس', en: 'Saïss Mild' }, region: { fr: 'Fès-Meknès', ar: 'فاس-مكناس', en: 'Fez-Meknes' }, variety: { fr: 'Picholine marocaine', ar: 'البيشولين المغربية', en: 'Moroccan Picholine' }, intensity: 1, acidity: 0.3, harvest: 2025, pricePerLiter: 98, uses: ['salad', 'bread'] },
  { id: 'tadla-fruite', name: { fr: 'Fruité de Tadla', ar: 'فاكهي تادلة', en: 'Tadla Fruity' }, region: { fr: 'Béni Mellal-Khénifra', ar: 'بني ملال-خنيفرة', en: 'Beni Mellal-Khenifra' }, variety: { fr: 'Picholine marocaine', ar: 'البيشولين المغربية', en: 'Moroccan Picholine' }, intensity: 2, acidity: 0.4, harvest: 2025, pricePerLiter: 92, uses: ['salad', 'cooking', 'bread'] },
  { id: 'haouz-equilibre', name: { fr: 'Équilibré du Haouz', ar: 'متوازن الحوز', en: 'Haouz Balanced' }, region: { fr: 'Marrakech-Safi', ar: 'مراكش-آسفي', en: 'Marrakesh-Safi' }, variety: { fr: 'Haouzia', ar: 'الحوزية', en: 'Haouzia' }, intensity: 3, acidity: 0.45, harvest: 2025, pricePerLiter: 90, uses: ['cooking', 'tajine', 'salad'] },
  { id: 'rif-intense', name: { fr: 'Intense du Rif', ar: 'قوي الريف', en: 'Rif Intense' }, region: { fr: 'Tanger-Tétouan-Al Hoceïma', ar: 'طنجة-تطوان-الحسيمة', en: 'Tangier-Tetouan-Al Hoceima' }, variety: { fr: 'Picholine marocaine', ar: 'البيشولين المغربية', en: 'Moroccan Picholine' }, intensity: 4, acidity: 0.5, harvest: 2025, pricePerLiter: 105, uses: ['tajine', 'grill', 'bread'] },
  { id: 'atlas-puissant', name: { fr: 'Puissant de l\'Atlas', ar: 'قوي الأطلس', en: 'Atlas Bold' }, region: { fr: 'Haut Atlas', ar: 'الأطلس الكبير', en: 'High Atlas' }, variety: { fr: 'Menara', ar: 'المنارة', en: 'Menara' }, intensity: 5, acidity: 0.35, harvest: 2025, pricePerLiter: 120, uses: ['grill', 'bread', 'care'] },
];

export const INTENSITIES: Intensity[] = [1, 2, 3, 4, 5];
export const INTENSITY_LABEL: Record<Intensity, StringKey> = { 1: 'i1', 2: 'i2', 3: 'i3', 4: 'i4', 5: 'i5' };
export const INTENSITY_DESC: Record<Intensity, StringKey> = { 1: 'd1', 2: 'd2', 3: 'd3', 4: 'd4', 5: 'd5' };
export const USE_LABEL: Record<UseId, StringKey> = { salad: 'uSalad', cooking: 'uCooking', tajine: 'uTajine', grill: 'uGrill', bread: 'uBread', care: 'uCare' };

export const getOil = (id: string): Oil | undefined => OILS.find((o) => o.id === id);
// Du plus doux au plus intense (puis par nom): l'ordre d'affichage.
export const oilsByIntensity = (oils: Oil[] = OILS): Oil[] => [...oils].sort((a, b) => a.intensity - b.intensity || a.id.localeCompare(b.id));

// Conditionnements: `extraPerLiter` = supplément par litre (la bouteille en verre coûte plus cher que le bidon), en dirhams.
export interface Packaging { id: string; liters: number; extraPerLiter: number; label: StringKey }
export const PACKAGINGS: Packaging[] = [
  { id: 'bottle1', liters: 1, extraPerLiter: 8, label: 'bottle1' },
  { id: 'can2', liters: 2, extraPerLiter: 3, label: 'can2' },
  { id: 'can5', liters: 5, extraPerLiter: 0, label: 'can5' },
  { id: 'can10', liters: 10, extraPerLiter: 0, label: 'can10' },
  { id: 'can20', liters: 20, extraPerLiter: 0, label: 'can20' },
];
export const getPackaging = (id: string): Packaging | undefined => PACKAGINGS.find((p) => p.id === id);

// ── Amlou et miel ──────────────────────────────────────────────────────────────────────────────────────────────────────
// Vendus en pots (250 g, 500 g, 1 kg), au prix du kilo. Ils ne comptent PAS dans les litres: pas de remise volume pour eux,
// mais leur montant compte pour la livraison offerte.
export type TreatKind = 'amlou' | 'honey';
export interface Treat { id: string; kind: TreatKind; name: Bilingual; region: Bilingual; blurb: Bilingual; pricePerKg: number }

export const TREATS: Treat[] = [
  { id: 'amlou-argan', kind: 'amlou', name: { fr: 'Amlou à l\'argan', ar: 'أملو بالأركان', en: 'Argan Amlou' }, region: { fr: 'Souss', ar: 'سوس', en: 'Souss' }, blurb: { fr: 'Argan grillé, amandes et miel. À tartiner sur du pain chaud.', ar: 'أركان محمص ولوز وعسل. للدهن على الخبز الساخن.', en: 'Roasted argan, almonds and honey. Spread it on warm bread.' }, pricePerKg: 190 },
  { id: 'miel-thym', kind: 'honey', name: { fr: 'Miel de thym', ar: 'عسل الزعتر', en: 'Thyme Honey' }, region: { fr: 'Haut Atlas', ar: 'الأطلس الكبير', en: 'High Atlas' }, blurb: { fr: 'Miel ambré et parfumé, au goût de montagne.', ar: 'عسل عنبري عطري بنكهة الجبل.', en: 'Amber, fragrant honey with a mountain taste.' }, pricePerKg: 220 },
  { id: 'miel-oranger', kind: 'honey', name: { fr: 'Miel de fleurs d\'oranger', ar: 'عسل زهر البرتقال', en: 'Orange Blossom Honey' }, region: { fr: 'Oriental', ar: 'الجهة الشرقية', en: 'Oriental' }, blurb: { fr: 'Miel clair et doux, avec un léger parfum de fleurs.', ar: 'عسل فاتح وحلو بعطر الزهور الخفيف.', en: 'Light, sweet honey with a gentle floral scent.' }, pricePerKg: 160 },
];
export const getTreat = (id: string): Treat | undefined => TREATS.find((x) => x.id === id);

export interface Jar { id: string; grams: number; label: StringKey }
export const JARS: Jar[] = [
  { id: 'jar250', grams: 250, label: 'jar250' },
  { id: 'jar500', grams: 500, label: 'jar500' },
  { id: 'jar1000', grams: 1000, label: 'jar1000' },
];
export const getJar = (id: string): Jar | undefined => JARS.find((j) => j.id === id);
// Prix d'un pot, en dirhams entiers.
export const jarPrice = (treat: Treat, jar: Jar): number => Math.round((treat.pricePerKg * jar.grams) / 1000);

// Une ligne de commande (`oilId` = identifiant du produit: une huile, un amlou ou un miel) vue de la même façon pour tout le monde.
// Renvoie undefined si le produit ou son conditionnement n'existe plus (catalogue modifié, sauvegarde ancienne).
export type ProductKind = 'oil' | TreatKind;
export interface ResolvedLine {
  kind: ProductKind;
  name: Bilingual;
  packLabel: StringKey;
  liters: number; // par conditionnement (0 pour l'amlou et le miel)
  grams: number; // par conditionnement (0 pour l'huile)
  unitPrice: number; // prix d'un conditionnement
  intensity?: Intensity;
}
export function resolveLine(productId: string, packagingId: string): ResolvedLine | undefined {
  const oil = getOil(productId);
  const pack = getPackaging(packagingId);
  if (oil && pack) return { kind: 'oil', name: oil.name, packLabel: pack.label, liters: pack.liters, grams: 0, unitPrice: (oil.pricePerLiter + pack.extraPerLiter) * pack.liters, intensity: oil.intensity };
  const treat = getTreat(productId);
  const jar = getJar(packagingId);
  if (treat && jar) return { kind: treat.kind, name: treat.name, packLabel: jar.label, liters: 0, grams: jar.grams, unitPrice: jarPrice(treat, jar) };
  return undefined;
}
