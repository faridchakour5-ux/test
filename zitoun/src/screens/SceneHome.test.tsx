import { act, cleanup, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { StarSceneProps } from '../components/StarScene';
import { LangProvider } from '../i18n/LangContext';
import { LANGS, t } from '../i18n/strings';
import { ThemeProvider } from '../theme/ThemeProvider';
import { HomeScreen } from './HomeScreen';

const mockScene = jest.fn((p: StarSceneProps) => p.children as React.ReactElement);
jest.mock('../components/StarScene', () => ({ starSceneSupported: () => true, StarScene: (p: StarSceneProps) => mockScene(p) }));

const onOrder = jest.fn();
const onNight = jest.fn();
const show = (lang: 'fr' | 'ar' | 'en' = 'fr', cartItems = 0) => render(
  <LangProvider lang={lang}><HomeScreen unsent={false} cartLiters={0} cartItems={cartItems} onOrder={onOrder} onResume={() => {}} onOrders={() => {}} onSettings={() => {}} onLang={() => {}} onNight={onNight} /></LangProvider>,
);
const lastScene = () => mockScene.mock.calls[mockScene.mock.calls.length - 1][0];
beforeEach(() => { mockScene.mockClear(); onOrder.mockClear(); });
afterEach(async () => { await cleanup(); });

describe('accueil animé (jour et nuit)', () => {
  it('le bouton rond fait défiler les trois produits puis revient au premier', async () => {
    await show();
    for (const [kind, title] of [['oil', 'oilsSection'], ['amlou', 'amlouSection'], ['honey', 'honeySection'], ['oil', 'oilsSection']] as const) {
      expect(lastScene().kind).toBe(kind);
      expect(screen.getByTestId('scene-title').props.children).toBe(t('fr', title));
      await fireEvent.press(screen.getByTestId('scene-next'));
    }
  });
  it('choix direct d\'un produit, commande, commande en cours', async () => {
    await show('fr', 1);
    await fireEvent.press(screen.getByTestId('scene-honey'));
    expect(lastScene().kind).toBe('honey');
    await fireEvent.press(screen.getByTestId('start-order'));
    expect(onOrder).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('resume-order')).toBeTruthy();
  });
  it('les trois langues', async () => {
    for (const lang of LANGS) {
      await show(lang);
      expect(screen.getByTestId('scene-title').props.children).toBe(t(lang, 'oilsSection'));
      expect(screen.getByLabelText(t(lang, 'sceneNext'))).toBeTruthy();
      await cleanup();
    }
  });
  it('jour par défaut; le bouton lune demande la nuit; en thème de nuit, la scène est de nuit et le bouton soleil demande le jour', async () => {
    await show();
    expect(lastScene().day).toBe(true);
    await fireEvent.press(screen.getByLabelText(t('fr', 'toNight')));
    expect(onNight).toHaveBeenLastCalledWith(true);
    await cleanup();
    await render(<ThemeProvider appearance="dark"><HomeScreen unsent={false} cartLiters={0} cartItems={0} onOrder={onOrder} onResume={() => {}} onOrders={() => {}} onSettings={() => {}} onLang={() => {}} onNight={onNight} /></ThemeProvider>);
    expect(lastScene().day).toBe(false);
    await fireEvent.press(screen.getByTestId('toggle-night'));
    expect(onNight).toHaveBeenLastCalledWith(false);
  });
  it('texte qui défile devant la scène: la scène s\'assombrit', async () => {
    await show();
    expect(screen.queryByTestId('scene-dim')).toBeNull();
    await fireEvent.scroll(screen.getByTestId('scene-scroll'), { nativeEvent: { contentOffset: { x: 0, y: 200 } } });
    expect(screen.getByTestId('scene-dim')).toBeTruthy();
  });
  it('carte graphique perdue: l\'accueil classique prend le relais', async () => {
    await show();
    await act(async () => { lastScene().onLost(); });
    expect(screen.queryByTestId('scene-next')).toBeNull();
    expect(screen.getByText(t('fr', 'homeSub'))).toBeTruthy();
    expect(screen.getByTestId('start-order')).toBeTruthy();
  });
});
