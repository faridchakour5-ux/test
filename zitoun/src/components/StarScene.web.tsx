import React, { useEffect, useRef } from 'react';
import { Scene, hasWebGL2, startScene } from '../web/stars/scene';
import type { StarSceneProps } from './StarScene';

let supported: boolean | null = null;
export const starSceneSupported = (): boolean => (supported ??= hasWebGL2());

// Toile plein écran, purement décorative (ignorée par les lecteurs d'écran: tout est dit par les textes et boutons au-dessus).
export function StarScene({ kind, shiftX, shiftY, onLost }: StarSceneProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<Scene | null>(null);
  const start = useRef({ kind, onLost });
  useEffect(() => { start.current = { kind, onLost }; });
  useEffect(() => {
    const el = canvas.current;
    if (!el?.parentElement) return;
    try { scene.current = startScene(el, el.parentElement, start.current.kind, () => start.current.onLost()); }
    catch { start.current.onLost(); }
    return () => { scene.current?.destroy(); scene.current = null; };
  }, []);
  useEffect(() => { scene.current?.show(kind); }, [kind]);
  useEffect(() => { scene.current?.layout({ shiftX, shiftY }); }, [shiftX, shiftY]);
  return <canvas ref={canvas} aria-hidden style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', pointerEvents: 'none' }} />;
}
