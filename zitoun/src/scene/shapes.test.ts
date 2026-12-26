import { STRIDE, buildShape } from './shapes';

const N = 6000;
describe('formes de la scène d\'accueil', () => {
  for (const kind of ['oil', 'amlou', 'honey'] as const) {
    it(`${kind}: nombre exact de points, valeurs valides, forme contenue dans le cadre`, () => {
      const a = buildShape(kind, N);
      expect(a.length).toBe(N * STRIDE);
      expect(a.every(Number.isFinite)).toBe(true);
      let outside = 0;
      for (let i = 0; i < N; i++) {
        const [x, y, z] = [a[i * STRIDE], a[i * STRIDE + 1], a[i * STRIDE + 2]];
        if (Math.abs(x) > 2.2 || y < -0.6 || y > 3.2 || Math.abs(z) > 1.6) outside++;
      }
      expect(outside).toBe(0);
    });
    it(`${kind}: toujours la même forme`, () => { expect(buildShape(kind, 500)).toEqual(buildShape(kind, 500)); });
  }
});
