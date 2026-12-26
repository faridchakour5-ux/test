import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';
import { ATTEMPTS_KEY, StarScene } from './StarScene';
import { Host } from '../scene/engine';

const mockEngine = { show: jest.fn(), layout: jest.fn(), daylight: jest.fn(), turn: jest.fn(), splash: jest.fn(), redraw: jest.fn(), play: jest.fn(), pause: jest.fn(), stop: jest.fn() };
let mockHost: Host | null = null;
let mockBroken = false;
jest.mock('../scene/engine', () => ({ createEngine: (_gl: unknown, host: Host) => { if (mockBroken) throw new Error('OpenGL ES 3 absent'); mockHost = host; return mockEngine; } }));
let mockContext: ((gl: unknown) => void) | null = null;
jest.mock('expo-gl', () => ({ GLView: (p: { onContextCreate: (gl: unknown) => void }) => { mockContext = p.onContextCreate; return null; } }));

const onLost = jest.fn();
const scene = (day = true) => <StarScene kind="oil" day={day} shiftX={0} shiftY={0} onLost={onLost}><Text>dessus</Text></StarScene>;
const attempts = () => AsyncStorage.getItem(ATTEMPTS_KEY);

beforeEach(async () => { jest.clearAllMocks(); mockHost = null; mockContext = null; mockBroken = false; await AsyncStorage.clear(); });
afterEach(async () => { await cleanup(); });

describe('scène sur Android', () => {
  it('démarrage noté, puis effacé après cent images réussies; le thème et le produit sont transmis', async () => {
    const view = await render(scene());
    expect(screen.getByText('dessus')).toBeTruthy(); // l'accueil est utilisable tout de suite, même avant la scène
    await waitFor(() => expect(mockContext).not.toBeNull());
    expect(await attempts()).toBe('1');
    await act(async () => { mockContext!({ endFrameEXP: () => {} }); });
    expect(mockEngine.play).toHaveBeenCalled();
    for (let i = 0; i < 100; i++) mockHost!.present!();
    await waitFor(async () => expect(await attempts()).toBeNull());
    await view.rerender(scene(false));
    expect(mockEngine.daylight).toHaveBeenLastCalledWith(false);
    expect(onLost).not.toHaveBeenCalled();
  });
  it('accueil quitté tout de suite: ce n\'est pas compté comme une fermeture brutale', async () => {
    const view = await render(scene());
    await waitFor(() => expect(mockContext).not.toBeNull());
    await view.unmount();
    await waitFor(async () => expect(await attempts()).toBeNull());
  });
  it('deux fermetures brutales de suite: la scène n\'est plus lancée', async () => {
    await AsyncStorage.setItem(ATTEMPTS_KEY, '2');
    await render(scene());
    await waitFor(() => expect(onLost).toHaveBeenCalledTimes(1));
    expect(mockContext).toBeNull();
  });
  it('téléphone sans la bonne version graphique: accueil classique, sans plantage', async () => {
    mockBroken = true;
    await render(scene());
    await waitFor(() => expect(mockContext).not.toBeNull());
    await act(async () => { mockContext!({}); });
    expect(onLost).toHaveBeenCalledTimes(1);
  });
});
