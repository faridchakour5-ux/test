import { ProductKind } from '../domain/catalog';

// Les trois formes de la scène d'accueil, dessinées en « poussière d'étoiles »: chaque forme est une liste de points.
// Tout est calculé ici (aucune image, aucun modèle 3D à télécharger) et toujours de la même façon (hasard à graine fixe).
// Un point = 11 nombres: position (3), normale (3, nulle pour un trait), couleur (3), taille, brillance.
export const STRIDE = 11;
export type V3 = readonly [number, number, number];
type Curve = (t: number) => V3;
type Profile = readonly (readonly [number, number])[]; // (rayon, hauteur) du bas vers le haut

const TAU = Math.PI * 2;
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

const GOLD: V3 = [1, 0.74, 0.3];
const PALE: V3 = [1, 0.93, 0.74];
const LEAF: V3 = [0.56, 0.86, 0.36];
const LEAF_DEEP: V3 = [0.25, 0.66, 0.4];
const OLIVE: V3 = [0.78, 0.92, 0.36];
const GLASS: V3 = [0.62, 0.9, 0.66];
const CLAY: V3 = [1, 0.6, 0.38];
const AMLOU: V3 = [0.95, 0.5, 0.2];
const ALMOND: V3 = [1, 0.78, 0.54];
const TILE: V3 = [0.35, 0.78, 0.86];
const AMBER: V3 = [1, 0.62, 0.12];
const WAX: V3 = [1, 0.82, 0.38];

export function random(seed: number): () => number {
  let a = seed;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

interface Part { weight: number; draw: (n: number) => void }

class Sketch {
  readonly parts: Part[] = [];
  readonly out: number[] = [];
  constructor(readonly rnd: () => number) {}
  put(p: V3, n: V3, c: V3, size: number, glow: number) { this.out.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], size, glow); }

  // Trait lumineux: points régulièrement espacés le long d'une courbe.
  line(f: Curve, weight: number, c: V3, size = 1, glow = 1) {
    this.parts.push({ weight, draw: (n) => { for (let i = 0; i < n; i++) this.put(f((i + 0.5) / n), [0, 0, 0], c, size, glow); } });
  }
  // Surface de révolution (bouteille, bol, pot): plus lumineuse sur les bords, comme du verre.
  revolve(profile: Profile, weight: number, c: V3, center: V3, size = 0.8, glow = 1) {
    const len = profile.slice(1).map((p, i) => { const q = profile[i]; return Math.hypot(p[0] - q[0], p[1] - q[1]) * (0.08 + (p[0] + q[0]) / 2); });
    const total = len.reduce((a, b) => a + b, 0);
    this.parts.push({ weight, draw: (n) => {
      for (let i = 0; i < n; i++) {
        let s = this.rnd() * total; let k = 0;
        while (k < len.length - 1 && s > len[k]) { s -= len[k]; k++; }
        const [r0, y0] = profile[k]; const [r1, y1] = profile[k + 1];
        const u = Math.min(1, s / len[k]); const a = this.rnd() * TAU; const r = r0 + (r1 - r0) * u;
        const nn = norm([(y1 - y0) * Math.cos(a), r0 - r1, (y1 - y0) * Math.sin(a)]);
        this.put(add(center, [r * Math.cos(a), y0 + (y1 - y0) * u, r * Math.sin(a)]), nn, c, size, glow);
      }
    } });
  }
  ring(r: number, y: number, weight: number, c: V3, center: V3, size = 0.9, glow = 1) {
    this.line((t) => add(center, [r * Math.cos(t * TAU), y, r * Math.sin(t * TAU)]), weight, c, size, glow);
  }
  disc(r: number, y: number, weight: number, c: V3, center: V3, height: (r: number, a: number) => number = () => 0) {
    this.parts.push({ weight, draw: (n) => { for (let i = 0; i < n; i++) { const a = this.rnd() * TAU; const q = r * Math.sqrt(this.rnd()); this.put(add(center, [q * Math.cos(a), y + height(q / r, a), q * Math.sin(a)]), [0, 0, 0], c, 0.8, 0.55); } } });
  }
  // Ellipsoïde orienté (olive, amande, abeille). `point`: bout pointu.
  ellipsoid(center: V3, axis: V3, long: number, wide: number, weight: number, c: V3, point = 0, glow = 1) {
    const w = norm(axis); const u = norm(cross(w, Math.abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])); const v = cross(w, u);
    this.parts.push({ weight, draw: (n) => {
      for (let i = 0; i < n; i++) {
        const z = 2 * this.rnd() - 1; const a = this.rnd() * TAU; const q = Math.sqrt(1 - z * z); const taper = 1 - point * Math.max(0, z);
        const side = add(mul(u, Math.cos(a) * q), mul(v, Math.sin(a) * q));
        this.put(add(center, add(mul(w, z * long), mul(side, wide * taper))), norm(add(mul(w, z / long), mul(side, 1 / wide))), c, 0.8, glow);
      }
    } });
  }
  dust(center: V3, spread: V3, weight: number, c: V3) {
    const g = () => (this.rnd() + this.rnd() + this.rnd() - 1.5) / 1.5;
    this.parts.push({ weight, draw: (n) => { for (let i = 0; i < n; i++) this.put(add(center, [g() * spread[0], g() * spread[1], g() * spread[2]]), [0, 0, 0], c, 0.7 + this.rnd() * 0.9, 0.12 + this.rnd() * 0.4); } });
  }
  // Répartit exactement `count` points entre les parties, selon leur poids.
  build(count: number): Float32Array {
    const total = this.parts.reduce((a, p) => a + p.weight, 0);
    let done = 0; let acc = 0;
    for (const p of this.parts) { acc += p.weight; const end = Math.round((acc / total) * count); p.draw(end - done); done = end; }
    return Float32Array.from(this.out);
  }
}

const smooth = (points: readonly V3[]): Curve => (t) => { // courbe Catmull-Rom passant par tous les points
  const x = Math.min(0.99999, Math.max(0, t)) * (points.length - 1); const i = Math.floor(x); const u = x - i;
  const p = (k: number) => points[Math.min(points.length - 1, Math.max(0, k))];
  const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
  const f = (j: 0 | 1 | 2) => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u * u * u);
  return [f(0), f(1), f(2)];
};
const radiusAt = (profile: Profile, y: number): number => {
  for (let i = 1; i < profile.length; i++) { const [r0, y0] = profile[i - 1]; const [r1, y1] = profile[i]; if (y >= y0 && y <= y1 && y1 > y0) return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0); }
  return profile[profile.length - 1][0];
};

function leaf(s: Sketch, base: V3, dir: V3, len: number, roll: number, c: V3) {
  const d = norm(dir); const flat = norm(cross(d, [Math.sin(roll), 0.25, Math.cos(roll)])); const up = cross(flat, d);
  const at = (t: number, side: number): V3 => add(add(base, mul(d, t * len)), add(mul(flat, side * len * 0.17 * Math.sin(Math.PI * Math.pow(t, 0.85))), mul(up, len * 0.12 * Math.sin(Math.PI * t))));
  s.line((t) => at(t < 0.5 ? t * 2 : 2 - t * 2, t < 0.5 ? 1 : -1), len * 5, c, 0.95, 1);
  s.line((t) => at(t, 0), len * 1.6, PALE, 0.7, 0.55);
  // nervures fines
  s.line((t) => { const k = t * 16; const i = Math.floor(k); const q = Math.min(1, (i + 1) / 17 + (k - i) * 0.07); return at(q, (i % 2 ? 1 : -1) * (k - i) * 0.95); }, len * 5, c, 0.6, 0.35);
}

function oil(s: Sketch) {
  const o: V3 = [0.28, 0, 0];
  const bottle: Profile = [[0, 0], [0.4, 0], [0.46, 0.06], [0.46, 1.2], [0.43, 1.36], [0.33, 1.52], [0.2, 1.65], [0.14, 1.78], [0.13, 2.12], [0.18, 2.14], [0.18, 2.24], [0.13, 2.24]];
  s.revolve(bottle, 26, GLASS, o, 1, 1.35);
  const outline = smooth(bottle.slice(3, 9).map(([r, y]) => [r, y, 0] as const));
  for (let k = 0; k < 14; k++) s.line((t) => { const [r, y] = outline(t); const a = (k / 14) * TAU; return add(o, [r * Math.cos(a), y, r * Math.sin(a)]); }, 0.7, GLASS, 0.8, 0.7);
  const inside: Profile = [[0, 0.06], [0.4, 0.06], [0.41, 0.1], [0.41, 1.12]];
  s.revolve(inside, 9, GOLD, o, 0.9, 1.1);
  s.disc(0.41, 1.12, 2, GOLD, o); s.ring(0.41, 1.12, 1.6, PALE, o, 1, 1);
  for (const y of [0.04, 1.2]) s.ring(0.462, y, 1.8, GLASS, o, 1, 1);
  s.ring(0.18, 2.14, 0.9, GLASS, o, 1, 1); s.ring(0.18, 2.24, 0.9, GLASS, o, 1, 1);
  s.revolve([[0, 2.24], [0.1, 2.24], [0.12, 2.44], [0, 2.46]], 0.8, CLAY, o);
  // étiquette: un petit soleil gravé sur le verre
  s.line((t) => { const a = t * TAU; const r = 0.17 + 0.05 * Math.sign(Math.sin(a * 8)); const x = r * Math.cos(a); const y = 0.66 + r * Math.sin(a); return add(o, [x, y, Math.sqrt(0.47 * 0.47 - x * x)]); }, 1.4, PALE, 0.8, 0.8);

  // rameau: il passe derrière la bouteille puis retombe devant
  const stem = smooth([[-1.5, 0.75, 0.35], [-1.0, 1.2, 0.42], [-0.45, 1.52, 0.2], [0.1, 1.78, -0.4], [0.72, 2.0, -0.42], [1.16, 1.85, 0.05], [1.45, 1.42, 0.4]]);
  s.line(stem, 3, [0.8, 0.72, 0.4], 1.15, 1);
  for (let i = 0; i < 19; i++) {
    const t = 0.02 + (i / 18) * 0.96; const p = stem(t); const d = norm(sub(stem(t + 0.02), stem(t - 0.02))); const side = i % 2 ? 1 : -1;
    leaf(s, p, add(mul(d, 0.75), [side * 0.18, side * 0.72, Math.sin(i * 2.4) * 0.45]), 0.42 + 0.1 * Math.sin(i * 1.7), i * 1.3, i % 3 ? LEAF : LEAF_DEEP);
  }
  leaf(s, stem(1), [0.35, -0.8, 0.2], 0.46, 0.4, LEAF);
  for (const [t, dx, dy, z] of [[0.1, 0.02, -0.3, 0.1], [0.2, 0.05, -0.34, 0.12], [0.27, 0.1, -0.24, 0.24], [0.36, -0.02, -0.33, 0.12], [0.86, 0.05, -0.34, 0.14], [0.94, -0.08, -0.32, 0.18]] as const) {
    const p = stem(t); const c = add(p, [dx, dy, z]);
    s.line((u) => add(p, add(mul(sub(c, p), u), [0.03 * Math.sin(u * Math.PI), 0, 0])), 0.3, LEAF, 0.7, 0.7);
    s.ellipsoid(c, [dx, 1, 0.1], 0.135, 0.1, 2.3, OLIVE, 0, 1.35);
  }
  s.dust([0, 1.2, 0], [2.1, 1.6, 1.4], 4, GOLD);
}

function amlou(s: Sketch) {
  const o: V3 = [0, 0.12, 0];
  const bowl: Profile = [[0, 0], [0.4, 0], [0.42, 0.08], [0.34, 0.14], [0.62, 0.28], [0.86, 0.5], [1.0, 0.76], [1.06, 1.0]];
  s.revolve(bowl, 11, CLAY, o, 0.85, 1.05);
  s.ring(1.06, 1.0, 3, PALE, o, 1.1, 1.1); s.ring(1.0, 0.99, 1.6, CLAY, o, 0.8, 0.7); s.ring(0.42, 0.04, 0.8, CLAY, o);
  // frise de zellige: deux zigzags croisés entre deux filets
  const band = (t: number, y: number): V3 => { const r = radiusAt(bowl, y) + 0.012; return add(o, [r * Math.cos(t * TAU), y, r * Math.sin(t * TAU)]); };
  for (const y of [0.52, 0.86]) s.line((t) => band(t, y), 1.8, TILE, 0.8, 0.8);
  for (const shift of [0, 0.5]) s.line((t) => { const k = (t * 22 + shift) % 1; return band(t, 0.54 + 0.3 * (k < 0.5 ? k * 2 : 2 - k * 2)); }, 4, TILE, 0.85, 0.9);
  // la crème d'amlou et son tourbillon
  const cream = (r: number, a: number) => 0.13 * (1 - r) + 0.022 * Math.sin(a * 2 + r * 16);
  s.disc(0.99, 0.9, 6, AMLOU, o, cream);
  s.line((t) => { const a = t * TAU * 4.5; const r = 0.96 * t; return add(o, [r * Math.cos(a), 0.93 + cream(t, a), r * Math.sin(a)]); }, 5, [1, 0.7, 0.36], 0.95, 0.95);
  // cuillère en bois et filet d'amlou
  const tip: V3 = [0.1, 2.0, 0.1]; const dir = norm([0.9, 0.48, -0.15]);
  s.ellipsoid(add(tip, mul(dir, 0.12)), dir, 0.27, 0.13, 3, CLAY, 0.1, 1.2);
  s.line((t) => add(tip, mul(dir, 0.36 + t * 1.15)), 2, CLAY, 1.3, 1); s.line((t) => add(tip, add(mul(dir, 0.36 + t * 1.15), [0, 0.045, 0])), 1.6, PALE, 0.8, 0.7);
  for (let k = 0; k < 3; k++) s.line((t) => { const a = t * 9 + k * 2.1; const r = 0.035 * (1 - t) + 0.02 + 0.09 * Math.pow(t, 6); return [0.02 + r * Math.cos(a), 1.93 - t * 0.82, 0.12 + r * Math.sin(a)]; }, 1.5, AMLOU, 1, 1.1);
  // amandes en apesanteur
  const nuts: readonly (readonly [V3, V3, number])[] = [[[-1.2, 1.55, 0.2], [0.5, 1, 0.2], 0.23], [[-0.72, 2.05, -0.2], [-0.8, 0.8, 0.1], 0.2], [[-1.34, 0.72, 0.5], [1, 0.35, 0], 0.21], [[1.32, 1.45, 0.25], [-0.4, 1, 0.3], 0.22], [[1.38, 0.55, 0.4], [0.9, -0.5, 0], 0.2], [[-0.5, 1.5, 0.75], [0.2, 1, 0], 0.17]];
  for (const [c, axis, len] of nuts) {
    s.ellipsoid(c, axis, len, len * 0.58, 1.9, ALMOND, 0.55, 1.2);
    const w = norm(axis); const u = norm(cross(w, [0, 0, 1])); const v = cross(w, u);
    for (let k = 0; k < 6; k++) s.line((t) => { const z = Math.cos(t * Math.PI); const q = Math.sin(t * Math.PI) * len * 0.59 * (1 - 0.55 * Math.max(0, z)); const a = (k / 6) * TAU; return add(c, add(mul(w, z * len), add(mul(u, q * Math.cos(a)), mul(v, q * Math.sin(a))))); }, 0.35, ALMOND, 0.7, 0.8);
  }
  s.dust([0, 1.2, 0], [2.1, 1.6, 1.4], 6, CLAY);
}

function honey(s: Sketch) {
  const o: V3 = [-0.12, 0, 0];
  const jar: Profile = [[0, 0], [0.62, 0], [0.72, 0.1], [0.74, 0.55], [0.72, 1.0], [0.6, 1.18], [0.56, 1.22], [0.56, 1.32], [0.62, 1.34], [0.62, 1.44], [0.57, 1.45]];
  s.revolve(jar, 9, WAX, o, 0.8, 0.85);
  s.revolve([[0, 0.05], [0.6, 0.05], [0.67, 0.12], [0.69, 0.55], [0.67, 0.96]], 8, AMBER, o, 0.95, 1.1);
  s.disc(0.66, 0.97, 3, AMBER, o); s.ring(0.66, 0.97, 1.6, PALE, o, 1, 1);
  for (const [r, y] of [[0.62, 1.34], [0.62, 1.44], [0.63, 0.01]] as const) s.ring(r, y, 1.3, PALE, o, 0.95, 0.9);
  // alvéoles gravées sur le verre
  const wall = (a: number, y: number): V3 => { const r = radiusAt(jar, y) + 0.01; return add(o, [r * Math.cos(a), y, r * Math.sin(a)]); };
  const cols = 14; const step = TAU / cols; const h = 0.105;
  for (let row = 0; row < 4; row++) for (let i = 0; i < cols; i++) {
    const a0 = (i + (row % 2) / 2) * step; const y0 = 0.24 + row * h * 1.95;
    s.line((t) => { const k = t * 6; const j = Math.floor(k); const e = (m: number) => { const q = (m / 6) * TAU + Math.PI / 6; return [Math.cos(q) * step * 0.56, Math.sin(q) * h * 1.28] as const; }; const [x1, y1] = e(j); const [x2, y2] = e(j + 1); const u = k - j; return wall(a0 + x1 + (x2 - x1) * u, y0 + y1 + (y2 - y1) * u); }, 0.24, WAX, 0.75, 0.75);
  }
  // cuillère à miel: disques empilés sur un manche incliné
  const dir = norm([0.62, 0.8, 0.05]); const head: V3 = [0.02, 1.98, 0.05]; const u = norm(cross(dir, [0, 0, 1])); const v = cross(dir, u);
  for (let k = 0; k < 8; k++) { const z = k / 7 - 0.5; const r = 0.2 * Math.sqrt(1 - z * z * 2.2); s.line((t) => add(head, add(mul(dir, z * 0.46), add(mul(u, r * Math.cos(t * TAU)), mul(v, r * Math.sin(t * TAU))))), 0.9, k % 2 ? AMBER : WAX, 1, 1.05); }
  s.ellipsoid(head, dir, 0.24, 0.17, 1.6, AMBER, 0, 1.1);
  for (const w of [-0.025, 0.025]) s.line((t) => add(head, add(mul(dir, 0.24 + t * 0.95), mul(u, w))), 1.4, CLAY, 1, 0.9);
  for (let k = 0; k < 3; k++) s.line((t) => { const a = t * 8 + k * 2.1; const r = 0.04 * (1 - t) + 0.014 + 0.1 * Math.pow(t, 8); return [-0.12 + r * Math.cos(a), 1.78 - t * 0.8, 0.04 + r * Math.sin(a)]; }, 1.4, AMBER, 1.05, 1.2);
  // rayon de miel qui flotte
  const cells: readonly (readonly [number, number])[] = [[0, 0], [1, 0], [0.5, 0.87], [1.5, 0.87], [-0.5, 0.87], [0, 1.74], [1, 1.74]];
  for (const [cx, cy] of cells) for (const k of [1, 0.72]) s.line((t) => { const m = t * 6; const j = Math.floor(m); const e = (q: number) => { const a = (q / 6) * TAU + Math.PI / 6; return [Math.cos(a), Math.sin(a)] as const; }; const [x1, y1] = e(j); const [x2, y2] = e(j + 1); const f = m - j; const size = 0.135 * k; return [-1.5 + cx * 0.235 + (x1 + (x2 - x1) * f) * size, 0.62 + cy * 0.235 + (y1 + (y2 - y1) * f) * size, 0.3 + (cx + cy) * 0.05]; }, k === 1 ? 0.5 : 0.3, k === 1 ? WAX : AMBER, 0.85, k === 1 ? 1 : 0.6);
  // abeille
  const b: V3 = [-1.02, 1.85, 0.25]; const fwd = norm([0.9, 0.12, 0.2]);
  s.ellipsoid(add(b, mul(fwd, -0.14)), mul(fwd, -1), 0.19, 0.115, 1.8, AMBER, 0.45, 1.3); s.ellipsoid(add(b, mul(fwd, 0.1)), fwd, 0.1, 0.095, 0.9, WAX, 0, 1.2); s.ellipsoid(add(b, mul(fwd, 0.25)), fwd, 0.065, 0.065, 0.6, PALE, 0, 1.2);
  const bu = norm(cross(fwd, [0, 0, 1])); const bv = cross(fwd, bu);
  for (const z of [-0.04, -0.13, -0.22]) s.line((t) => add(b, add(mul(fwd, z), add(mul(bu, 0.118 * (1 + z) * Math.cos(t * TAU)), mul(bv, 0.118 * (1 + z) * Math.sin(t * TAU))))), 0.4, PALE, 0.8, 1);
  for (const side of [1, -1]) s.line((t) => add(b, add(mul(fwd, 0.28 + t * 0.13), [0, 0.03 + 0.12 * Math.sin(t * 1.5), side * t * 0.07])), 0.12, WAX, 0.7, 0.9); // antennes
  for (const [dx, len, wide] of [[-0.3, 0.42, 0.13], [-0.75, 0.33, 0.1]] as const) for (const side of [1, -1]) { const d = norm([dx, 0.95, side * 0.35]); const f = norm(cross(d, [0, 0, 1])); s.line((t) => add(add(b, [0.03, 0.08, 0]), add(mul(d, (len * (1 - Math.cos(t * TAU))) / 2), mul(f, wide * Math.sin(t * TAU)))), 0.6, GLASS, 0.7, 0.8); }
  s.line((t) => [-1.32 - t * 0.35 - 0.12 * Math.sin(t * 9), 1.8 - t * 0.5 + 0.16 * Math.sin(t * 7), 0.2], 0.25, WAX, 0.7, 0.5);
  s.dust([0, 1.2, 0], [2.1, 1.6, 1.4], 6, AMBER);
}

const DRAW: Record<ProductKind, (s: Sketch) => void> = { oil, amlou, honey };

// Points d'une forme, toujours `count` exactement (nécessaire pour passer d'une forme à l'autre), mélangés pour que
// chaque grain parte d'un endroit quelconque et arrive ailleurs pendant la transformation.
export function buildShape(kind: ProductKind, count: number): Float32Array {
  const rnd = random(kind.length * 7919 + 13);
  const sketch = new Sketch(rnd);
  DRAW[kind](sketch);
  const a = sketch.build(count);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    for (let k = 0; k < STRIDE; k++) { const x = a[i * STRIDE + k]; a[i * STRIDE + k] = a[j * STRIDE + k]; a[j * STRIDE + k] = x; }
  }
  return a;
}
