import { ProductKind } from '../../domain/catalog';
import { DUST_FRAGMENT, DUST_VERTEX, MAX_RIPPLES, SKY_FRAGMENT, SKY_VERTEX } from './shaders';
import { STRIDE, buildShape } from './shapes';

// Moteur de la scène d'accueil (WebGL2, sans bibliothèque). Il s'arrête quand la page est cachée, réduit la finesse
// si l'appareil peine, et reste sur une image fixe si la personne a demandé « moins d'animations ».
export interface Scene { show: (kind: ProductKind) => void; layout: (l: SceneLayout) => void; destroy: () => void }
export interface SceneLayout { shiftX: number; shiftY: number } // déplacement du sujet, en fraction de demi-écran

const GLOW: Record<ProductKind, readonly [number, number, number]> = { oil: [0.8, 0.8, 0.3], amlou: [1, 0.5, 0.25], honey: [1, 0.62, 0.15] };
const MORPH_SECONDS = 2.4;
const DISTANCE = 6.2;
const TARGET_Y = 1.35;

export function hasWebGL2(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch { return false; }
}

function program(gl: WebGL2RenderingContext, vertex: string, fragment: string): WebGLProgram {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const s = gl.createShader(type);
    if (!s) throw new Error('WebGL');
    gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'WebGL');
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'WebGL');
  return p;
}

// `area`: la zone où l'on glisse le doigt (la page entière, texte compris). `onLost`: la carte graphique a lâché → écran classique.
export function startScene(canvas: HTMLCanvasElement, area: HTMLElement, first: ProductKind, onLost: () => void): Scene {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
  if (!gl) throw new Error('WebGL2');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const count = Math.min(window.innerWidth, window.innerHeight) < 600 ? 34000 : 60000;

  const skyProgram = program(gl, SKY_VERTEX, SKY_FRAGMENT);
  const dustProgram = program(gl, DUST_VERTEX, DUST_FRAGMENT);
  const cache = new Map<WebGLProgram, Map<string, WebGLUniformLocation | null>>([[skyProgram, new Map()], [dustProgram, new Map()]]);
  const loc = (p: WebGLProgram, name: string) => { const m = cache.get(p)!; if (!m.has(name)) m.set(name, gl.getUniformLocation(p, name)); return m.get(name)!; };

  const skyArray = gl.createVertexArray();
  gl.bindVertexArray(skyArray);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(skyProgram, 'corner');
  gl.enableVertexAttribArray(corner); gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

  const buffers = new Map<ProductKind, WebGLBuffer | null>();
  const bufferOf = (kind: ProductKind) => {
    if (!buffers.has(kind)) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, buildShape(kind, count), gl.STATIC_DRAW); buffers.set(kind, b); }
    return buffers.get(kind)!;
  };
  const dustArray = gl.createVertexArray();
  gl.bindVertexArray(dustArray);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from({ length: count * 4 }, Math.random), gl.STATIC_DRAW);
  const seed = gl.getAttribLocation(dustProgram, 'seed');
  gl.enableVertexAttribArray(seed); gl.vertexAttribPointer(seed, 4, gl.FLOAT, false, 0, 0);
  const bind = (kind: ProductKind, side: 'A' | 'B') => {
    const b = bufferOf(kind);
    gl.bindVertexArray(dustArray); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    for (const [name, size, offset] of [['pos', 3, 0], ['nrm', 3, 3], ['col', 3, 6], ['looks', 2, 9]] as const) {
      const a = gl.getAttribLocation(dustProgram, name + side);
      gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, size, gl.FLOAT, false, STRIDE * 4, offset * 4);
    }
  };

  let from = first; let to = first; let morph = 1; let queued: ProductKind | null = null;
  bind(first, 'A'); bind(first, 'B');
  let place: SceneLayout = { shiftX: 0, shiftY: 0 };
  let yaw = 0; let pitch = 0; let yawGoal = 0; let pitchGoal = 0;
  let quality = Math.min(window.devicePixelRatio || 1, 2);
  let time = still ? 12 : 0; let last = 0; let frame = 0; let slow = 0; let dead = false;
  const ripples = new Float32Array(MAX_RIPPLES * 3).fill(-1); let ripple = 0;
  const camera = { eye: [0, 0, 0], view: new Float32Array(9), focal: 1, aspect: 1, sx: 0, sy: 0 };

  const aim = () => {
    const w = canvas.clientWidth || 1; const h = canvas.clientHeight || 1;
    camera.aspect = w / h; camera.focal = Math.min(2.75, camera.aspect * 3.55);
    camera.sx = place.shiftX; camera.sy = place.shiftY;
    const lift = -0.075 + pitch; const cy = Math.cos(yaw); const sy = Math.sin(yaw); const cp = Math.cos(lift); const sp = Math.sin(lift);
    camera.eye = [sy * cp * DISTANCE, Math.max(0.5, TARGET_Y + sp * DISTANCE), cy * cp * DISTANCE];
    camera.view.set([cy, 0, -sy, -sy * sp, cp, -cy * sp, sy * cp, sp, cy * cp]); // droite, haut, arrière (colonnes)
  };
  const common = (p: WebGLProgram) => {
    gl.useProgram(p);
    gl.uniform1f(loc(p, 'time'), time); gl.uniform1f(loc(p, 'aspect'), camera.aspect); gl.uniform1f(loc(p, 'focal'), camera.focal);
    gl.uniform2f(loc(p, 'shift'), camera.sx, camera.sy); gl.uniform3f(loc(p, 'eye'), camera.eye[0], camera.eye[1], camera.eye[2]);
    gl.uniformMatrix3fv(loc(p, 'view'), false, camera.view);
  };
  const draw = () => {
    const w = Math.max(1, Math.round(canvas.clientWidth * quality)); const h = Math.max(1, Math.round(canvas.clientHeight * quality));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    aim();
    gl.viewport(0, 0, w, h);
    gl.disable(gl.BLEND);
    common(skyProgram);
    const g = GLOW[from].map((x, i) => x + (GLOW[to][i] - x) * morph);
    gl.uniform3f(loc(skyProgram, 'glow'), g[0], g[1], g[2]);
    const m = [-0.12, 0.2, -1]; const l = Math.hypot(m[0], m[1], m[2]);
    gl.uniform3f(loc(skyProgram, 'moon'), m[0] / l, m[1] / l, m[2] / l);
    gl.uniform3fv(loc(skyProgram, 'ripples'), ripples);
    gl.bindVertexArray(skyArray); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    common(dustProgram);
    gl.uniform1f(loc(dustProgram, 'morph'), morph); gl.uniform1f(loc(dustProgram, 'turn'), Math.sin(time * 0.16) * 0.32);
    gl.uniform1f(loc(dustProgram, 'pixels'), h / 2); gl.uniform1f(loc(dustProgram, 'still'), still ? 0 : 1);
    gl.bindVertexArray(dustArray);
    for (const mirror of [1, 0]) { gl.uniform1f(loc(dustProgram, 'mirror'), mirror); gl.drawArrays(gl.POINTS, 0, count); }
  };
  const begin = (kind: ProductKind) => { from = to; to = kind; bind(from, 'A'); bind(to, 'B'); morph = still ? 1 : 0; };

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    const dt = last ? (now - last) / 1000 : 0.016; last = now;
    const step = Math.min(dt, 0.05);
    time += step;
    if (morph < 1) morph = Math.min(1, morph + step / MORPH_SECONDS);
    else if (queued) { const k = queued; queued = null; if (k !== to) begin(k); }
    yaw += (yawGoal - yaw) * Math.min(1, step * 5); pitch += (pitchGoal - pitch) * Math.min(1, step * 5);
    if (!drag) { yawGoal *= 1 - Math.min(1, step * 0.25); pitchGoal *= 1 - Math.min(1, step * 0.25); }
    // Appareil lent: image un peu moins fine plutôt que saccadée.
    slow = dt > 0.03 && dt < 0.5 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 24 && quality > 0.75) { quality = Math.max(0.75, quality * 0.8); slow = 0; }
    draw();
  };
  const play = () => { if (!still && !frame && !dead && !document.hidden) { last = 0; frame = requestAnimationFrame(tick); } };
  const pause = () => { cancelAnimationFrame(frame); frame = 0; };
  const redraw = () => { if (still && !dead) draw(); };

  let drag: { id: number; x: number; y: number; moved: number } | null = null;
  const splash = (x: number, y: number) => {
    const box = canvas.getBoundingClientRect();
    const nx = (((x - box.left) / box.width) * 2 - 1 - camera.sx) * camera.aspect; const ny = 1 - ((y - box.top) / box.height) * 2 - camera.sy;
    const v = camera.view; const d = [0, 1, 2].map((i) => v[i] * nx + v[i + 3] * ny - v[i + 6] * camera.focal);
    if (d[1] >= -0.02) return; // on a touché le ciel
    const t = -camera.eye[1] / d[1];
    ripples.set([camera.eye[0] + d[0] * t, camera.eye[2] + d[2] * t, time], ripple * 3); ripple = (ripple + 1) % MAX_RIPPLES;
  };
  const down = (e: PointerEvent) => { if (!drag) drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 }; };
  const move = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x; const dy = e.clientY - drag.y;
    drag = { ...drag, x: e.clientX, y: e.clientY, moved: drag.moved + Math.abs(dx) + Math.abs(dy) };
    yawGoal = Math.max(-1.1, Math.min(1.1, yawGoal - dx * 0.006)); pitchGoal = Math.max(-0.08, Math.min(0.42, pitchGoal + dy * 0.003));
    if (still) { yaw = yawGoal; pitch = pitchGoal; redraw(); }
  };
  const up = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const tap = e.type === 'pointerup' && drag.moved < 8; drag = null;
    if (tap && !still && !(e.target as Element | null)?.closest?.('[role="button"],[role="radio"],button')) splash(e.clientX, e.clientY);
  };
  const visibility = () => { if (document.hidden) pause(); else play(); };
  const lost = (e: Event) => { e.preventDefault(); destroy(); onLost(); };
  const observer = new ResizeObserver(redraw);

  function destroy() {
    if (dead) return;
    dead = true; pause(); observer.disconnect();
    area.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
    document.removeEventListener('visibilitychange', visibility); canvas.removeEventListener('webglcontextlost', lost);
    gl!.getExtension('WEBGL_lose_context')?.loseContext(); // libère la mémoire graphique tout de suite
  }
  area.addEventListener('pointerdown', down); window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  document.addEventListener('visibilitychange', visibility); canvas.addEventListener('webglcontextlost', lost);
  observer.observe(canvas);
  draw(); play();

  return {
    show: (kind) => { if (dead) return; if (morph < 1) queued = kind; else if (kind !== to) { begin(kind); redraw(); } },
    layout: (l) => { place = l; redraw(); },
    destroy,
  };
}
