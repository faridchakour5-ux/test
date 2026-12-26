import { ProductKind } from '../domain/catalog';
import { STRIDE, V3, random } from './shapes';

// Le pays d'origine de chaque produit, autour de lui: oliveraie (huile), arganeraie (amlou), champ de fleurs et ruches (miel).
// Même format de points que les formes; rangés du plus loin au plus proche pour que les arbres se cachent correctement.
// Le sol est à y = 0, le produit au centre, le regard vient de z positif.
export const GROVE = { x: 4.4, z: 4.6 }; // pas des rangées d'oliviers (le sol dessine l'ombre de chaque arbre au même endroit)
const EYE: V3 = [0, 0.9, 6.2];
const TAU = Math.PI * 2;

interface Place { x: number; z: number; size: number; seed: number }
interface Look { height: number; wide: number; flat: number; clumps: number; trunks: number; bark: V3; leaves: readonly V3[] }
const OLIVE_TREE: Look = { height: 1.75, wide: 1.0, flat: 0.8, clumps: 9, trunks: 2, bark: [0.45, 0.37, 0.28], leaves: [[0.44, 0.53, 0.28], [0.6, 0.67, 0.44], [0.33, 0.43, 0.22], [0.5, 0.58, 0.33]] };
const ARGAN_TREE: Look = { height: 1.7, wide: 1.55, flat: 0.48, clumps: 11, trunks: 4, bark: [0.46, 0.34, 0.24], leaves: [[0.4, 0.46, 0.19], [0.53, 0.55, 0.26], [0.29, 0.36, 0.15], [0.62, 0.57, 0.25]] };
const ALMOND_TREE: Look = { height: 1.6, wide: 0.85, flat: 0.9, clumps: 8, trunks: 2, bark: [0.38, 0.29, 0.25], leaves: [[0.97, 0.8, 0.82], [1, 0.9, 0.88], [0.9, 0.66, 0.72], [0.55, 0.62, 0.34]] };
const PETALS: readonly V3[] = [[0.62, 0.46, 0.8], [0.74, 0.58, 0.88], [0.98, 0.78, 0.25], [0.97, 0.95, 0.88], [0.92, 0.42, 0.34], [0.62, 0.46, 0.8]];

const away = (x: number, z: number) => Math.hypot(x - EYE[0], z - EYE[2]);
// Place libre: ni sur le produit, ni sur le chemin du regard quand on fait tourner la scène.
const free = (x: number, z: number) => { const r = Math.hypot(x, z); const angle = Math.abs(Math.atan2(x, -z)); return r > 3.6 && r < 44 && angle < 1.95 && (angle < 1.3 || r > 10.5); };

export function trees(kind: ProductKind): Place[] {
  const rnd = random(kind.length * 31 + 5); const out: Place[] = [];
  if (kind === 'oil') {
    for (let i = -10; i < 10; i++) for (let j = -2; j < 10; j++) {
      const x = (i + 0.5) * GROVE.x; const z = -(j + 1) * GROVE.z;
      if (free(x, z)) out.push({ x, z, size: 0.9 + rnd() * 0.25, seed: rnd() * 1e6 });
    }
  } else {
    const [count, near] = kind === 'amlou' ? [64, 5.5] : [22, 11];
    out.push(...(kind === 'amlou' ? [{ x: -2.9, z: -5.2, size: 1.05, seed: 11 }, { x: 3.7, z: -8, size: 1.1, seed: 23 }] : [{ x: 3.4, z: -9, size: 1, seed: 7 }]));
    for (let tries = 0; out.length < count && tries < 4000; tries++) {
      const a = (rnd() * 2 - 1) * 1.95; const r = near + Math.pow(rnd(), 0.7) * (42 - near); const x = Math.sin(a) * r; const z = -Math.cos(a) * r;
      if (free(x, z) && out.every((p) => Math.hypot(p.x - x, p.z - z) > 3.4)) out.push({ x, z, size: 0.8 + rnd() * 0.4, seed: rnd() * 1e6 });
    }
  }
  return out;
}

export function buildLand(kind: ProductKind, count: number): Float32Array {
  const rnd = random(kind.length * 104729 + 3);
  const points: { far: number; v: number[] }[] = [];
  const put = (p: V3, n: V3, c: V3, size: number, sway: number) => { const k = 0.86 + rnd() * 0.28; points.push({ far: away(p[0], p[2]), v: [p[0], p[1], p[2], n[0], n[1], n[2], c[0] * k, c[1] * k, c[2] * k, size, sway] }); };

  const tree = (at: Place, look: Look, n: number) => {
    const r = random(Math.round(at.seed)); const s = at.size; const grain = Math.min(9, 3.1 * Math.sqrt(1300 / Math.max(40, n)));
    const trunk = Math.round(n * 0.14); const tops: V3[] = [];
    for (let k = 0; k < look.trunks; k++) { const a = r() * TAU; const q = look.wide * 0.42 * (0.4 + r() * 0.6); tops.push([Math.cos(a) * q, look.height * 0.72, Math.sin(a) * q]); }
    for (let i = 0; i < trunk; i++) {
      const top = tops[i % tops.length]; const t = rnd(); const w = 0.13 * (1 - t * 0.6) + 0.12 * Math.pow(1 - t, 6); const a = rnd() * TAU; const bend = 0.07 * Math.sin(t * 5 + at.seed);
      put([at.x + s * (top[0] * t * t + bend + w * Math.cos(a)), s * top[1] * t, at.z + s * (top[2] * t * t + w * Math.sin(a))], [Math.cos(a), 0.1, Math.sin(a)], look.bark, grain * 0.8, 0);
    }
    const clumps = Array.from({ length: look.clumps }, (_, k) => { const a = (k / look.clumps) * TAU * 1.62 + r(); const q = look.wide * 0.62 * Math.sqrt((k + 0.3) / look.clumps); return { x: Math.cos(a) * q, y: look.height * (0.98 + 0.34 * (1 - q / look.wide)) + (r() - 0.5) * 0.25, z: Math.sin(a) * q, w: look.wide * (0.42 + r() * 0.16) }; });
    for (let i = trunk; i < n; i++) {
      const c = clumps[i % clumps.length]; const y = 2 * rnd() - 1; const a = rnd() * TAU; const q = Math.sqrt(1 - y * y); const d = c.w * (0.72 + 0.34 * rnd());
      const leaf = look.leaves[Math.floor(rnd() * look.leaves.length)];
      put([at.x + s * (c.x + d * q * Math.cos(a)), s * (c.y + d * y * look.flat), at.z + s * (c.z + d * q * Math.sin(a))], [q * Math.cos(a), y, q * Math.sin(a)], leaf, grain, 1);
    }
  };

  const places = trees(kind); const look = kind === 'oil' ? OLIVE_TREE : kind === 'amlou' ? ARGAN_TREE : ALMOND_TREE;
  const forTrees = Math.round(count * (kind === 'honey' ? 0.3 : 0.92));
  const weights = places.map((p) => Math.pow(away(p.x, p.z), -1.6)); const total = weights.reduce((a, b) => a + b, 0);
  let acc = 0; let done = 0;
  places.forEach((p, i) => { acc += weights[i]; const end = Math.round((acc / total) * forTrees); tree(p, look, end - done); done = end; });

  if (kind === 'honey') { // des ruches en bois, toit clair
    const each = Math.round(count * 0.035);
    for (const [hx, hz, w] of [[-2.35, -3.4, 0.36], [-3.4, -4.8, 0.36], [2.75, -4.2, 0.36], [4.3, -5.2, 0.36]] as const) for (let i = 0; i < each; i++) {
      const roof = rnd() < 0.28; const side = Math.floor(rnd() * 3); const u = rnd() * 2 - 1; const y = 0.18 + rnd() * 0.78; const e = roof ? w * 1.18 : w;
      const line = !roof && Math.abs(((y - 0.18) % 0.26) - 0.13) > 0.115; // joints entre les étages
      const flat: readonly [V3, V3][] = roof
        ? [[[u * e, 1.04, (rnd() * 2 - 1) * e], [0, 1, 0]], [[u * e, 0.96 + rnd() * 0.08, e], [0, 0.3, 1]], [[Math.sign(u) * e, 0.96 + rnd() * 0.08, (rnd() * 2 - 1) * e], [Math.sign(u), 0.3, 0]]]
        : [[[u * e, y, e], [0, 0, 1]], [[-e, y, u * e], [-1, 0, 0]], [[e, y, u * e], [1, 0, 0]]];
      const [p, n] = flat[side];
      put([hx + p[0], p[1], hz + p[2]], n, roof ? [0.93, 0.9, 0.82] : line ? [0.48, 0.32, 0.16] : [0.9, 0.68, 0.34], 2.1, 0);
    }
  }
  // herbes et fleurs, plus serrées près de nous
  while (points.length < count) {
    const r = (kind === 'honey' ? 2 : 1.3) + Math.pow(rnd(), 1.7) * (kind === 'honey' ? 26 : 16); const a = rnd() * TAU; const x = Math.sin(a) * r; const z = -Math.cos(a) * r;
    if (away(x, z) < 2.4 || z > 4.5) continue;
    const tall = (kind === 'honey' ? 0.14 + rnd() * 0.3 : 0.05 + rnd() * 0.14); const near = Math.sqrt(away(x, z) / 7);
    if (kind === 'honey') {
      const patch = Math.sin(x * 0.7 + 1.3 * Math.sin(z * 0.5)) + rnd() * 1.4 - 0.7;
      put([x, tall, z], [0, 1, 0], patch > 0 ? PETALS[Math.floor(rnd() * 2)] : PETALS[2 + Math.floor(rnd() * 4)], 2.5 * near, 1);
      for (let k = 1; k < 3 && points.length < count; k++) put([x, (tall * k) / 3, z], [0, 1, 0], [0.42, 0.58, 0.26], 1.7 * near, k / 3);
    } else put([x, tall, z], [0, 1, 0], kind === 'oil' ? [0.58, 0.64, 0.32] : [0.78, 0.66, 0.36], 1.9 * near, 0.6);
  }
  points.length = count;
  points.sort((a, b) => b.far - a.far);
  const out = new Float32Array(count * STRIDE);
  points.forEach((p, i) => out.set(p.v, i * STRIDE));
  return out;
}
