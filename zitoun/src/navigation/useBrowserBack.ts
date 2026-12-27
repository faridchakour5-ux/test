import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

// Site: le bouton « retour » du navigateur (ou le geste du téléphone) remonte d'un écran au lieu de quitter Zitoun.
// `depth` = nombre d'écrans empilés. `goTo(n)` doit ne garder que les n premiers. Sans effet dans l'application Android.
export function useBrowserBack(depth: number, goTo: (depth: number) => void): void {
  const known = useRef(1); // profondeur notée dans l'historique du navigateur
  const latest = useRef(goTo);
  useEffect(() => { latest.current = goTo; });

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    window.history.replaceState({ depth: 1 }, '');
    const onPop = (e: PopStateEvent) => {
      const target = Number((e.state as { depth?: number } | null)?.depth) || 1;
      if (target === known.current) return; // notre propre retour (ci-dessous)
      if (target > known.current) { window.history.go(known.current - target); return; } // « suivant »: ces écrans n'existent plus
      known.current = target;
      latest.current(target);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'web' || depth === known.current) return;
    const before = known.current;
    known.current = depth;
    if (depth < before) window.history.go(depth - before);
    else for (let d = before + 1; d <= depth; d++) window.history.pushState({ depth: d }, '');
  }, [depth]);
}
