import { buildLand, trees } from './land';
import { STRIDE } from './shapes';

const N = 5000;
describe('pays d\'origine de chaque produit', () => {
  for (const kind of ['oil', 'amlou', 'honey'] as const) {
    it(`${kind}: nombre exact de points valides, posés sur le sol, du plus loin au plus proche, toujours pareils`, () => {
      const a = buildLand(kind, N);
      expect(a.length).toBe(N * STRIDE);
      expect(a.every(Number.isFinite)).toBe(true);
      let last = Infinity; let wrong = 0;
      for (let i = 0; i < N; i++) { const d = Math.hypot(a[i * STRIDE], a[i * STRIDE + 2] - 6.2); if (d > last + 1e-3 || a[i * STRIDE + 1] < -0.2) wrong++; last = d; }
      expect(wrong).toBe(0);
      expect(buildLand(kind, N)).toEqual(a);
    });
    it(`${kind}: des arbres, jamais sur le produit`, () => {
      expect(trees(kind).length).toBeGreaterThan(10);
      expect(trees(kind).every((p) => Math.hypot(p.x, p.z) > 3)).toBe(true);
    });
  }
});
