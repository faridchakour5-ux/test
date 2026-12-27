import { cleanup, renderHook } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { useBrowserBack } from './useBrowserBack';

// Faux historique de navigateur: liste de profondeurs et position.
const realOS = Platform.OS;
const realWindow = { history: (globalThis as any).window?.history, add: (globalThis as any).window?.addEventListener, remove: (globalThis as any).window?.removeEventListener };
let entries: { depth: number }[]; let at: number; let onPop: (e: { state: unknown }) => void;
const go = (n: number) => { at += n; onPop({ state: entries[at] }); };

beforeEach(() => {
  entries = [{ depth: 0 }]; at = 0;
  (Platform as { OS: string }).OS = 'web';
  Object.assign((globalThis as any).window, {
    history: { replaceState: (s: { depth: number }) => { entries[at] = s; }, pushState: (s: { depth: number }) => { entries = [...entries.slice(0, at + 1), s]; at++; }, go },
    addEventListener: (_: string, h: typeof onPop) => { onPop = h; }, removeEventListener: () => {},
  });
});
afterEach(() => {
  cleanup();
  (Platform as { OS: string }).OS = realOS;
  Object.assign((globalThis as any).window, { history: realWindow.history, addEventListener: realWindow.add, removeEventListener: realWindow.remove });
});

it('retour du navigateur: remonte d\'un écran; retour dans la page: recule l\'historique; « suivant » ne rouvre rien', async () => {
  const goTo = jest.fn();
  const { rerender } = await renderHook(({ d }: { d: number }) => useBrowserBack(d, goTo), { initialProps: { d: 1 } });
  await rerender({ d: 2 }); await rerender({ d: 3 });
  expect(entries.map((e) => e.depth)).toEqual([1, 2, 3]);
  go(-1);
  expect(goTo.mock.calls).toEqual([[2]]);
  await rerender({ d: 2 });
  await rerender({ d: 1 }); // flèche « retour » de la page
  expect(at).toBe(0);
  go(1); // « suivant »
  expect(at).toBe(0);
  expect(goTo).toHaveBeenCalledTimes(1);
});
