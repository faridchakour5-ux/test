import AsyncStorage from '@react-native-async-storage/async-storage';
import { requireOptionalNativeModule } from 'expo';
import type { ExpoWebGLRenderingContext, GLViewProps } from 'expo-gl';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, AppState, GestureResponderEvent, PixelRatio, View } from 'react-native';
import { ProductKind } from '../domain/catalog';
import { Engine, createEngine } from '../scene/engine';

export interface StarSceneProps { kind: ProductKind; day: boolean; shiftX: number; shiftY: number; onLost: () => void; testID?: string; children?: React.ReactNode }

// Android: la même scène que sur le site, dessinée par la carte graphique du téléphone (module expo-gl).
// Sécurité: chaque démarrage de la scène est noté, puis effacé après une centaine d'images réussies. Si l'application s'est
// fermée brutalement deux fois de suite pendant ce démarrage, la scène n'est plus lancée: l'accueil classique prend sa place.
export const ATTEMPTS_KEY = 'zitoun:scene-attempts';
const MAX_ATTEMPTS = 2;
const FRAMES_OK = 100;
let failed = false;
// Écran quitté ou application mise en arrière-plan normalement: ce n'était pas un plantage.
const forget = () => { void AsyncStorage.removeItem(ATTEMPTS_KEY).catch(() => {}); };

export const starSceneSupported = (): boolean => !failed && requireOptionalNativeModule('ExpoGL') !== null;

export function StarScene(props: StarSceneProps) {
  const { kind, day, shiftX, shiftY, children, testID } = props;
  const [ready, setReady] = useState<{ still: boolean; GLView: React.ComponentType<GLViewProps> } | null>(null);
  const engine = useRef<Engine | null>(null);
  const latest = useRef(props);
  const box = useRef({ width: 1, height: 1 });
  const drag = useRef<{ x: number; y: number; moved: number } | null>(null);
  useEffect(() => { latest.current = props; });
  const broken = useRef(false);
  const giveUp = useCallback(() => { failed = true; broken.current = true; latest.current.onLost(); }, []);

  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const [stored, still] = await Promise.all([AsyncStorage.getItem(ATTEMPTS_KEY), AccessibilityInfo.isReduceMotionEnabled()]);
        const attempts = Number(stored) || 0;
        if (attempts >= MAX_ATTEMPTS) { if (alive) giveUp(); return; }
        await AsyncStorage.setItem(ATTEMPTS_KEY, String(attempts + 1));
        // Chargé seulement maintenant: si le module graphique manque, l'erreur arrive ici et non à l'ouverture de l'application.
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const { GLView } = require('expo-gl') as typeof import('expo-gl');
        if (alive) setReady({ still, GLView });
        else await AsyncStorage.removeItem(ATTEMPTS_KEY);
      } catch { if (alive) giveUp(); }
    })();
    const app = AppState.addEventListener('change', (s) => { if (s === 'active') engine.current?.play(); else { engine.current?.pause(); forget(); } });
    return () => {
      alive = false; app.remove();
      engine.current?.stop(); engine.current = null;
      if (!broken.current) forget();
    };
  }, [giveUp]);

  const onContext = (gl: ExpoWebGLRenderingContext) => {
    let frames = 0;
    const p = latest.current;
    const still = ready?.still ?? false;
    try {
      engine.current = createEngine(gl, {
        count: 22000, landCount: 20000, still, scale: PixelRatio.get(),
        size: () => ({ width: gl.drawingBufferWidth, height: gl.drawingBufferHeight }),
        present: () => {
          gl.endFrameEXP();
          if (++frames === (still ? 1 : FRAMES_OK)) forget();
        },
        onError: giveUp,
      }, p.kind, p.day, { shiftX: p.shiftX, shiftY: p.shiftY });
      engine.current.play();
    } catch { giveUp(); }
  };

  useEffect(() => { engine.current?.show(kind); }, [kind]);
  useEffect(() => { engine.current?.daylight(day); }, [day]);
  useEffect(() => { engine.current?.layout({ shiftX, shiftY }); }, [shiftX, shiftY]);

  const touch = (e: GestureResponderEvent) => ({ x: e.nativeEvent.pageX, y: e.nativeEvent.pageY });
  const end = (tap: boolean) => {
    const d = drag.current; drag.current = null;
    engine.current?.turn(0, 0, false);
    if (tap && d && d.moved < 10) engine.current?.splash(d.x / box.current.width, d.y / box.current.height);
  };
  return (
    <View
      testID={testID}
      style={{ flex: 1, overflow: 'hidden', backgroundColor: day ? '#DCE9E4' : '#050B12' }}
      onLayout={(e) => { box.current = e.nativeEvent.layout; }}
      onTouchStart={(e) => { drag.current = { ...touch(e), moved: 0 }; }}
      onTouchMove={(e) => {
        const d = drag.current; if (!d) return;
        const { x, y } = touch(e); const dx = x - d.x; const dy = y - d.y;
        drag.current = { x, y, moved: d.moved + Math.abs(dx) + Math.abs(dy) };
        engine.current?.turn(dx, dy, true);
      }}
      onTouchEnd={() => end(true)}
      onTouchCancel={() => end(false)}
    >
      {ready ? (
        <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
          <ready.GLView style={{ flex: 1 }} onContextCreate={onContext} />
        </View>
      ) : null}
      {children}
    </View>
  );
}
