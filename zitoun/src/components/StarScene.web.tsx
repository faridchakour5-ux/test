import React, { useEffect, useRef } from 'react';
import { View } from 'react-native';
import { Engine, createEngine } from '../scene/engine';
import type { StarSceneProps } from './StarScene';

let supported: boolean | null = null;
export function starSceneSupported(): boolean {
  if (supported === null) {
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
      supported = !!gl;
    } catch { supported = false; }
  }
  return supported;
}

function start(canvas: HTMLCanvasElement, area: HTMLElement, p: StarSceneProps, onLost: () => void) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
  if (!gl) throw new Error('WebGL2');
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  const engine = createEngine(gl, {
    ...(Math.min(window.innerWidth, window.innerHeight) < 600 ? { count: 30000, landCount: 30000 } : { count: 50000, landCount: 60000 }),
    still: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    scale,
    size: () => {
      const width = Math.round(canvas.clientWidth * scale); const height = Math.round(canvas.clientHeight * scale);
      if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
      return { width, height };
    },
    onError: onLost,
  }, p.kind, p.day, { shiftX: p.shiftX, shiftY: p.shiftY });

  let drag: { id: number; x: number; y: number; moved: number } | null = null;
  const down = (e: PointerEvent) => { if (!drag) drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 }; };
  const move = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x; const dy = e.clientY - drag.y;
    drag = { id: drag.id, x: e.clientX, y: e.clientY, moved: drag.moved + Math.abs(dx) + Math.abs(dy) };
    engine.turn(dx, dy, true);
  };
  const up = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const tap = e.type === 'pointerup' && drag.moved < 8; drag = null;
    engine.turn(0, 0, false);
    if (!tap || (e.target as Element | null)?.closest?.('[role="button"],[role="radio"],button')) return;
    const box = canvas.getBoundingClientRect();
    engine.splash((e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height);
  };
  const visibility = () => { if (document.hidden) engine.pause(); else engine.play(); };
  const lost = (e: Event) => { e.preventDefault(); onLost(); };
  const observer = new ResizeObserver(engine.redraw);
  area.addEventListener('pointerdown', down); window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  document.addEventListener('visibilitychange', visibility); canvas.addEventListener('webglcontextlost', lost);
  observer.observe(canvas);
  visibility();
  const destroy = () => {
    engine.stop(); observer.disconnect();
    area.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
    document.removeEventListener('visibilitychange', visibility); canvas.removeEventListener('webglcontextlost', lost);
    gl.getExtension('WEBGL_lose_context')?.loseContext(); // libère la mémoire graphique tout de suite
  };
  return { engine, destroy };
}

// Toile plein écran, purement décorative (ignorée par les lecteurs d'écran: tout est dit par les textes et boutons au-dessus).
export function StarScene(props: StarSceneProps) {
  const { kind, day, shiftX, shiftY, children, testID } = props;
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Engine | null>(null);
  const latest = useRef(props);
  useEffect(() => { latest.current = props; });
  useEffect(() => {
    const el = canvas.current;
    if (!el?.parentElement) return;
    try {
      const s = start(el, el.parentElement, latest.current, () => latest.current.onLost());
      engine.current = s.engine;
      return () => { engine.current = null; s.destroy(); };
    } catch { latest.current.onLost(); }
  }, []);
  useEffect(() => { engine.current?.show(kind); }, [kind]);
  useEffect(() => { engine.current?.daylight(day); }, [day]);
  useEffect(() => { engine.current?.layout({ shiftX, shiftY }); }, [shiftX, shiftY]);
  return (
    <View testID={testID} style={{ flex: 1, overflow: 'hidden', backgroundColor: day ? '#DCE9E4' : '#050B12' }}>
      <canvas ref={canvas} aria-hidden style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', pointerEvents: 'none' }} />
      {children}
    </View>
  );
}
