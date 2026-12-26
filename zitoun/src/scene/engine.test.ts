import { grainScale } from './engine';

describe('taille des grains', () => {
  it('forme complète: taille normale; moins de grains: plus gros, sans dépasser la limite', () => {
    expect(grainScale(50000)).toBe(1);
    expect(grainScale(30000)).toBe(1);
    expect(grainScale(22000)).toBeGreaterThan(1.1);
    expect(grainScale(13200)).toBeGreaterThan(grainScale(22000));
    expect(grainScale(1000)).toBe(1.5);
  });
});
