import { I18nManager } from 'react-native';
import { rowDirection, startAlign, textAlign } from './layout';

describe('sens de lecture', () => {
  const original = I18nManager.isRTL;
  afterEach(() => { (I18nManager as unknown as { isRTL: unknown }).isRTL = original; });
  const setSystem = (v: unknown) => { (I18nManager as unknown as { isRTL: unknown }).isRTL = v; };

  it('système de gauche à droite: français normal, arabe inversé à la main', () => {
    setSystem(false);
    expect([rowDirection('fr'), startAlign('fr'), textAlign('fr')]).toEqual(['row', 'flex-start', 'auto']);
    expect([rowDirection('ar'), startAlign('ar'), textAlign('ar')]).toEqual(['row-reverse', 'flex-end', 'right']);
  });
  it('système déjà de droite à gauche (après redémarrage): AUCUNE inversion à la main (pas de double inversion)', () => {
    setSystem(true);
    expect([rowDirection('ar'), startAlign('ar'), textAlign('ar')]).toEqual(['row', 'flex-start', 'auto']);
    expect(rowDirection('fr')).toBe('row-reverse'); // français alors que le système est inversé: on rétablit
  });
  it('web: isRTL n\'existe pas (undefined) = traité comme « faux »', () => {
    setSystem(undefined);
    expect(rowDirection('fr')).toBe('row');
    expect(rowDirection('ar')).toBe('row-reverse');
  });
});
