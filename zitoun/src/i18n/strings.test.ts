import { ar } from './locales/ar';
import { en } from './locales/en';
import { fr } from './locales/fr';
import { deviceLang, isRtl, langFromLocale, pick, t, tf } from './strings';

const vars = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('textes', () => {
  for (const [name, locale] of [['arabe', ar], ['anglais', en]] as const) {
    it(`${name}: exactement les mêmes clés que le français, sans texte vide`, () => {
      expect(Object.keys(locale).sort()).toEqual(Object.keys(fr).sort());
      for (const [k, v] of Object.entries(locale)) expect(`${k}:${v.trim().length > 0}`).toBe(`${k}:true`);
    });
    it(`${name}: chaque texte garde les mêmes variables {x}`, () => {
      for (const k of Object.keys(fr) as (keyof typeof fr)[]) expect(`${k}:${vars(locale[k])}`).toBe(`${k}:${vars(fr[k])}`);
    });
  }
  it('l\'anglais est vraiment traduit (pas une copie du français)', () => {
    const same = (Object.keys(fr) as (keyof typeof fr)[]).filter((k) => en[k] === fr[k] && !/^\{|^Zitoun$|^Amlou$|^Total$|^Normal$|^Intense$|^Tajine$|06 12|L$/.test(fr[k]));
    expect(same).toEqual([]);
  });
  it('t: repli sur le français, tf remplace les variables', () => {
    expect(t('fr', 'order')).toBe('Commander');
    expect(t('ar', 'order')).toBe(ar.order);
    expect(t('xx' as never, 'order')).toBe('Commander');
    expect(tf('fr', 'freeFrom', { amount: '600 DH' })).toBe('Livraison offerte dès 600 DH');
    expect(tf('fr', 'freeFrom', {})).toBe('Livraison offerte dès ');
  });
  it('pick: texte vide = absent; repli fr, puis en, puis ar', () => {
    expect(pick({ fr: 'A', ar: 'B' }, 'en')).toBe('A');
    expect(pick({ fr: 'A', ar: 'B' }, 'ar')).toBe('B');
    expect(pick({ fr: 'A', ar: '' }, 'ar')).toBe('A');
    expect(pick({ ar: 'B' }, 'fr')).toBe('B');
    expect(pick({}, 'fr')).toBe('');
  });
  it('sens de lecture: seul l\'arabe est de droite à gauche', () => {
    expect(isRtl('ar')).toBe(true);
    expect(isRtl('fr')).toBe(false);
    expect(isRtl('en')).toBe(false);
  });
  it('langue du téléphone: arabe si arabe (ar, ar-MA, ar_MA), sinon français', () => {
    for (const l of ['ar', 'ar-MA', 'ar_MA', 'AR-ma', ' ar ']) expect(langFromLocale(l)).toBe('ar');
    for (const l of ['en', 'en-US', 'en_GB']) expect(langFromLocale(l)).toBe('en');
    for (const l of ['fr-FR', 'es-ES', 'zh', '', undefined, null]) expect(langFromLocale(l)).toBe('fr');
    expect(['fr', 'ar', 'en']).toContain(deviceLang());
  });
});
