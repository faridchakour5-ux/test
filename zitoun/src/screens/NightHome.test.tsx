import { act, cleanup, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { StarSceneProps } from '../components/StarScene';
import { LangProvider } from '../i18n/LangContext';
import { LANGS, t } from '../i18n/strings';
import { HomeScreen } from './HomeScreen';

const mockScene = jest.fn((_p: StarSceneProps) => null);
jest.mock('../components/StarScene', () => ({ starSceneSupported: () => true, StarScene: (p: StarSceneProps) => mockScene(p) }));

const onOrder = jest.fn();
const show = (lang: 'fr' | 'ar' | 'en' = 'fr', cartItems = 0) => render(
  <LangProvider lang={lang}><HomeScreen cartLiters={0} cartItems={cartItems} onOrder={onOrder} onResume={() => {}} onOrders={() => {}} onSettings={() => {}} onLang={() => {}} /></LangProvider>,
);
const lastScene = () => mockScene.mock.calls[mockScene.mock.calls.length - 1][0];
beforeEach(() => { mockScene.mockClear(); onOrder.mockClear(); });
afterEach(async () => { await cleanup(); });

describe('accueil de nuit (site web)', () => {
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
  it('texte qui défile devant la scène: la scène s\'assombrit', async () => {
    await show();
    expect(screen.queryByTestId('scene-dim')).toBeNull();
    await fireEvent.scroll(screen.getByTestId('scene-title'), { nativeEvent: { contentOffset: { x: 0, y: 200 } } });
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
