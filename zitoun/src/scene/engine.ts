import { ProductKind } from '../domain/catalog';
import { COPY_FRAGMENT, DUST_FRAGMENT, DUST_VERTEX, LAND_FRAGMENT, LAND_VERTEX, MAX_RIPPLES, SKY_FRAGMENT, SKY_VERTEX } from './shaders';
import { buildLand } from './land';
import { STRIDE, buildShape } from './shapes';

// Moteur de la scène d'accueil, commun au site (WebGL2) et à Android (OpenGL ES 3 par expo-gl). Aucune bibliothèque 3D.
// Il ne connaît ni la page ni le téléphone: `host` lui donne la taille et le rythme, `StarScene(.web).tsx` lui transmet les gestes.
// Il réduit la finesse si l'appareil peine, et dessine une image fixe si la personne a demandé « moins d'animations ».
export interface SceneLayout { shiftX: number; shiftY: number } // déplacement du sujet, en fraction de demi-écran
export interface Host {
  count: number; // nombre de grains du produit
  landCount: number; // nombre de grains du paysage
  still: boolean;
  scale: number; // pixels réels par point d'écran
  size: () => { width: number; height: number }; // en pixels réels
  present?: () => void; // Android: montrer l'image terminée
  onError: () => void;
}
export interface Engine {
  show: (kind: ProductKind) => void;
  layout: (l: SceneLayout) => void;
  daylight: (day: boolean) => void;
  turn: (dx: number, dy: number, held: boolean) => void;
  splash: (x: number, y: number) => void; // 0..1 depuis le coin haut gauche
  redraw: () => void;
  play: () => void;
  pause: () => void;
  stop: () => void;
}

const GLOW: Record<ProductKind, readonly [number, number, number]> = { oil: [0.8, 0.8, 0.3], amlou: [1, 0.5, 0.25], honey: [1, 0.62, 0.15] };
const KINDS: ProductKind[] = ['oil', 'amlou', 'honey'];
const MORPH_SECONDS = 2.4;
const DAWN_SECONDS = 1.6;
const DISTANCE = 6.2;
const TARGET_Y = 1.35;
const LIGHT = [-0.12, 0.2, -1].map((x) => x / Math.hypot(-0.12, 0.2, -1)); // direction de la lune et du soleil

function program(gl: WebGL2RenderingContext, vertex: string, fragment: string): WebGLProgram {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const s = gl.createShader(type);
    if (!s) throw new Error('WebGL');
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'WebGL');
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'WebGL');
  return p;
}

// Moins de grains (téléphone, appareil lent) = des grains un peu plus gros: la forme reste aussi nette que sur le site.
const FULL_SHAPE = 30000;
export const grainScale = (shown: number): number => Math.min(1.5, Math.max(1, Math.sqrt(FULL_SHAPE / shown)));

export function createEngine(gl: WebGL2RenderingContext, host: Host, first: ProductKind, startDay: boolean, place: SceneLayout): Engine {
  const { count, landCount, still } = host;
  const skyProgram = program(gl, SKY_VERTEX, SKY_FRAGMENT);
  const copyProgram = program(gl, SKY_VERTEX, COPY_FRAGMENT);
  const dustProgram = program(gl, DUST_VERTEX, DUST_FRAGMENT);
  const landProgram = program(gl, LAND_VERTEX, LAND_FRAGMENT);
  const cache = new Map<WebGLProgram, Map<string, WebGLUniformLocation | null>>([[skyProgram, new Map()], [copyProgram, new Map()], [dustProgram, new Map()], [landProgram, new Map()]]);
  const loc = (p: WebGLProgram, name: string) => { const m = cache.get(p)!; if (!m.has(name)) m.set(name, gl.getUniformLocation(p, name)); return m.get(name)!; };

  const triangle = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, triangle);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const fullScreen = (p: WebGLProgram) => {
    const array = gl.createVertexArray(); const corner = gl.getAttribLocation(p, 'corner');
    gl.bindVertexArray(array); gl.bindBuffer(gl.ARRAY_BUFFER, triangle);
    gl.enableVertexAttribArray(corner); gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    return array;
  };
  const skyArray = fullScreen(skyProgram); const copyArray = fullScreen(copyProgram);

  const picture = gl.createTexture(); const frameBuffer = gl.createFramebuffer(); let pictureW = 0; let pictureH = 0;
  const sizePicture = (w: number, h: number) => {
    if (w === pictureW && h === pictureH) return;
    pictureW = w; pictureH = h;
    gl.bindTexture(gl.TEXTURE_2D, picture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frameBuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, picture, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('framebuffer');
  };

  const buffers = new Map<ProductKind, WebGLBuffer | null>();
  const bufferOf = (kind: ProductKind) => {
    if (!buffers.has(kind)) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, buildShape(kind, count), gl.STATIC_DRAW); buffers.set(kind, b); }
    return buffers.get(kind)!;
  };
  const lands = new Map<ProductKind, WebGLVertexArrayObject | null>();
  const landOf = (kind: ProductKind) => {
    if (!lands.has(kind)) {
      const array = gl.createVertexArray(); gl.bindVertexArray(array);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, buildLand(kind, landCount), gl.STATIC_DRAW);
      for (const [name, size, offset] of [['pos', 3, 0], ['nrm', 3, 3], ['col', 3, 6], ['looks', 2, 9]] as const) {
        const a = gl.getAttribLocation(landProgram, name);
        gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, size, gl.FLOAT, false, STRIDE * 4, offset * 4);
      }
      lands.set(kind, array);
    }
    return lands.get(kind)!;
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
  let day = startDay ? 1 : 0; let dayGoal = day;
  let yaw = 0; let pitch = 0; let yawGoal = 0; let pitchGoal = 0; let held = false;
  let skyScale = Math.min(1, 1.25 / host.scale); let shown = count; let landShown = landCount; let grown = still ? 1 : 0; const coarsest = Math.min(0.5, 0.65 / host.scale);
  let time = still ? 12 : 0; let last = 0; let frame = 0; let slow = 0; let warm = 0; let dead = false;
  const ripples = new Float32Array(MAX_RIPPLES * 3).fill(-1); let ripple = 0;
  const camera = { eye: [0, 0, 0], view: new Float32Array(9), focal: 1, aspect: 1 };

  const aim = (w: number, h: number) => {
    camera.aspect = w / h; camera.focal = Math.min(2.75, camera.aspect * 3.55);
    const lift = -0.075 + pitch; const cy = Math.cos(yaw); const sy = Math.sin(yaw); const cp = Math.cos(lift); const sp = Math.sin(lift);
    camera.eye = [sy * cp * DISTANCE, Math.max(0.5, TARGET_Y + sp * DISTANCE), cy * cp * DISTANCE];
    camera.view.set([cy, 0, -sy, -sy * sp, cp, -cy * sp, sy * cp, sp, cy * cp]); // droite, haut, arrière (colonnes)
  };
  const common = (p: WebGLProgram) => {
    gl.useProgram(p);
    gl.uniform1f(loc(p, 'time'), time); gl.uniform1f(loc(p, 'aspect'), camera.aspect); gl.uniform1f(loc(p, 'focal'), camera.focal);
    gl.uniform1f(loc(p, 'day'), day * day * (3 - 2 * day));
    gl.uniform2f(loc(p, 'shift'), place.shiftX, place.shiftY); gl.uniform3f(loc(p, 'eye'), camera.eye[0], camera.eye[1], camera.eye[2]);
    gl.uniformMatrix3fv(loc(p, 'view'), false, camera.view);
  };
  const paint = () => {
    const { width: w, height: h } = host.size();
    if (w < 2 || h < 2) return;
    aim(w, h);
    const sw = Math.max(2, Math.round(w * skyScale)); const sh = Math.max(2, Math.round(h * skyScale));
    gl.disable(gl.BLEND);
    sizePicture(sw, sh);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frameBuffer); gl.viewport(0, 0, sw, sh);
    common(skyProgram);
    const g = GLOW[from].map((x, i) => x + (GLOW[to][i] - x) * morph);
    gl.uniform3f(loc(skyProgram, 'glow'), g[0], g[1], g[2]);
    gl.uniform3f(loc(skyProgram, 'moon'), LIGHT[0], LIGHT[1], LIGHT[2]);
    gl.uniform3fv(loc(skyProgram, 'ripples'), ripples);
    const m = morph * morph * (3 - 2 * morph); const part = KINDS.map((k) => (k === from ? 1 - m : 0) + (k === to ? m : 0));
    gl.uniform3f(loc(skyProgram, 'land'), part[0], part[1], part[2]);
    gl.bindVertexArray(skyArray); gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
    gl.useProgram(copyProgram); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, picture); gl.uniform1i(loc(copyProgram, 'picture'), 0);
    gl.bindVertexArray(copyArray); gl.drawArrays(gl.TRIANGLES, 0, 3);

    // Le paysage: l'ancien rentre dans le sol pendant la première moitié de la transformation, le nouveau pousse ensuite.
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const scenery = landOf(morph < 0.4 ? from : to);
    common(landProgram);
    gl.uniform1f(loc(landProgram, 'pixels'), h / 2); gl.uniform1f(loc(landProgram, 'still'), still ? 0 : 1);
    gl.uniform1f(loc(landProgram, 'grow'), Math.min(grown, morph < 0.4 ? 1 - morph / 0.4 : (morph - 0.4) / 0.6));
    gl.bindVertexArray(scenery); gl.drawArrays(gl.POINTS, landCount - landShown, landShown);

    // La nuit, les grains ajoutent de la lumière (alpha 0); le jour, ils couvrent le fond comme de l'encre.
    common(dustProgram);
    gl.uniform1f(loc(dustProgram, 'morph'), morph); gl.uniform1f(loc(dustProgram, 'turn'), Math.sin(time * 0.16) * 0.32);
    gl.uniform1f(loc(dustProgram, 'pixels'), (h / 2) * grainScale(shown)); gl.uniform1f(loc(dustProgram, 'still'), still ? 0 : 1);
    gl.bindVertexArray(dustArray);
    gl.drawArrays(gl.POINTS, 0, shown);
    host.present?.();
  };
  const pause = () => { if (frame) cancelAnimationFrame(frame); frame = 0; };
  const stop = () => { dead = true; pause(); };
  // Une erreur de la carte graphique ne doit jamais fermer l'application: on revient à l'accueil classique.
  const safely = (work: () => void) => { if (dead) return; try { work(); } catch { stop(); host.onError(); } };
  const begin = (kind: ProductKind) => { from = to; to = kind; bind(from, 'A'); bind(to, 'B'); morph = still ? 1 : 0; };

  const step = (now: number) => {
    const dt = last ? (now - last) / 1000 : 0.016; last = now;
    const s = Math.min(dt, 0.05);
    time += s;
    if (morph < 1) morph = Math.min(1, morph + s / MORPH_SECONDS);
    else if (queued) { const k = queued; queued = null; if (k !== to) begin(k); }
    else if (time > warm + 1.2 && buffers.size < KINDS.length) { warm = time; const k = KINDS.find((x) => !buffers.has(x))!; bufferOf(k); landOf(k); last = 0; } // prépare les autres formes à l'avance
    grown = Math.min(1, grown + s / 1.4);
    if (day !== dayGoal) day = dayGoal > day ? Math.min(1, day + s / DAWN_SECONDS) : Math.max(0, day - s / DAWN_SECONDS);
    yaw += (yawGoal - yaw) * Math.min(1, s * 5); pitch += (pitchGoal - pitch) * Math.min(1, s * 5);
    if (!held) { yawGoal *= 1 - Math.min(1, s * 0.25); pitchGoal *= 1 - Math.min(1, s * 0.25); }
    // Appareil lent: d'abord un fond moins fin, puis moins de grains, plutôt qu'une image saccadée.
    slow = dt > 0.03 && dt < 0.5 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 24) { slow = 0; if (skyScale > coarsest) skyScale = Math.max(coarsest, skyScale * 0.75); else { shown = Math.max(Math.round(count * 0.6), Math.round(shown * 0.85)); landShown = Math.max(Math.round(landCount * 0.45), Math.round(landShown * 0.8)); } }
    paint();
  };
  const tick = (now: number) => { frame = requestAnimationFrame(tick); safely(() => step(now)); };
  const redraw = () => { if (still) safely(paint); };

  return {
    show: (kind) => safely(() => { if (morph < 1) queued = kind; else if (kind !== to) { begin(kind); redraw(); } else queued = null; }),
    layout: (l) => { place = l; redraw(); },
    daylight: (on) => { dayGoal = on ? 1 : 0; if (still) { day = dayGoal; redraw(); } },
    turn: (dx, dy, holding) => {
      held = holding;
      yawGoal = Math.max(-1.1, Math.min(1.1, yawGoal - dx * 0.006)); pitchGoal = Math.max(-0.08, Math.min(0.42, pitchGoal + dy * 0.003));
      if (still) { yaw = yawGoal; pitch = pitchGoal; redraw(); }
    },
    splash: (x, y) => {
      if (still) return;
      const nx = (x * 2 - 1 - place.shiftX) * camera.aspect; const ny = 1 - y * 2 - place.shiftY;
      const v = camera.view; const d = [0, 1, 2].map((i) => v[i] * nx + v[i + 3] * ny - v[i + 6] * camera.focal);
      if (d[1] >= -0.02) return; // on a touché le ciel
      const t = -camera.eye[1] / d[1];
      ripples.set([camera.eye[0] + d[0] * t, camera.eye[2] + d[2] * t, time], ripple * 3); ripple = (ripple + 1) % MAX_RIPPLES;
    },
    redraw,
    play: () => { if (still) redraw(); else if (!frame && !dead) { last = 0; frame = requestAnimationFrame(tick); } },
    pause,
    stop,
  };
}
