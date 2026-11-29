import { PALETTE_DICTIONARY, PALETTE_IDS } from './palettes';
import { DEFAULT_APPEARANCE, buildTheme, resolveDark } from './ThemeProvider';

describe('buildTheme', () => {
  it('clair et sombre utilisent la bonne moitié de la palette', () => {
    expect(buildTheme(false, 'olivier').colors).toBe(PALETTE_DICTIONARY.olivier.light);
    expect(buildTheme(true, 'olivier').colors).toBe(PALETTE_DICTIONARY.olivier.dark);
  });
  it('palette inconnue: repli sur la palette par défaut (jamais d\'écran cassé)', () => {
    expect(buildTheme(false, 'inconnue' as never).colors).toBe(PALETTE_DICTIONARY.olivier.light);
  });
  it('la taille du texte agrandit aussi les zones tactiles', () => {
    const a = buildTheme(false, 'olivier', 'normal');
    const b = buildTheme(false, 'olivier', 'xlarge');
    expect(b.font(16)).toBeGreaterThan(a.font(16));
    expect(b.minTouch).toBeGreaterThan(a.minTouch);
    expect(a.minTouch).toBeGreaterThanOrEqual(48); // minimum d'accessibilité
  });
  it('taille inconnue: taille normale', () => {
    expect(buildTheme(false, 'olivier', 'enorme' as never).fontScale).toBe(1);
  });
});

describe('fond crème ou sombre', () => {
  it('par défaut: crème, même si le téléphone est en mode sombre', () => {
    expect(DEFAULT_APPEARANCE).toBe('light');
    expect(resolveDark(DEFAULT_APPEARANCE, 'dark')).toBe(false);
  });
  it('« Sombre » force le sombre; « Comme le téléphone » suit le téléphone', () => {
    expect(resolveDark('dark', 'light')).toBe(true);
    expect(resolveDark('system', 'dark')).toBe(true);
    expect(resolveDark('system', 'light')).toBe(false);
    expect(resolveDark('system', null)).toBe(false);
  });
  it('chaque palette claire a un fond chaud (crème / beige: plus de rouge que de bleu)', () => {
    for (const id of PALETTE_IDS) {
      const h = PALETTE_DICTIONARY[id].light.background;
      const r = parseInt(h.slice(1, 3), 16); const b = parseInt(h.slice(5, 7), 16);
      expect(`${id}:${r > b}`).toBe(`${id}:true`);
    }
  });
});
