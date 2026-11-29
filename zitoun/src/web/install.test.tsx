import { act, cleanup, render, screen, fireEvent } from '@testing-library/react-native';
import React from 'react';
import { Platform } from 'react-native';
import { InstallButton } from '../components/InstallButton';
import { LangProvider } from '../i18n/LangContext';
import { getInstallPrompt, promptInstall } from './install';

const g = globalThis as unknown as { __zitounInstall?: unknown; addEventListener?: unknown };
const setWeb = (web: boolean) => jest.replaceProperty(Platform, 'OS', web ? 'web' : 'android');

afterEach(() => { cleanup(); jest.restoreAllMocks(); delete g.__zitounInstall; });

describe('installation de la version web (PWA)', () => {
  it('sur Android (application native): jamais proposée, même si un évènement traînait', () => {
    setWeb(false);
    g.__zitounInstall = { prompt: jest.fn() };
    expect(getInstallPrompt()).toBeNull();
  });
  it('sur le web: l\'évènement gardé par la page est lu', () => {
    setWeb(true);
    expect(getInstallPrompt()).toBeNull();
    const p = { prompt: jest.fn() };
    g.__zitounInstall = p;
    expect(getInstallPrompt()).toBe(p);
  });
  it('promptInstall: ouvre la fenêtre du navigateur, rend « accepté » ou non, et oublie l\'évènement (il ne sert qu\'une fois)', async () => {
    setWeb(true);
    g.__zitounInstall = { prompt: jest.fn(async () => {}), userChoice: Promise.resolve({ outcome: 'accepted' }) };
    expect(await promptInstall()).toBe(true);
    expect(g.__zitounInstall).toBeNull();
    g.__zitounInstall = { prompt: jest.fn(async () => {}), userChoice: Promise.resolve({ outcome: 'dismissed' }) };
    expect(await promptInstall()).toBe(false);
    expect(await promptInstall()).toBe(false); // plus rien à proposer
  });
  it('une erreur du navigateur ne plante pas', async () => {
    setWeb(true);
    g.__zitounInstall = { prompt: jest.fn(async () => { throw new Error('refusé'); }) };
    expect(await promptInstall()).toBe(false);
  });

  it('bouton: caché sans proposition; visible avec; un appui lance l\'installation puis disparaît', async () => {
    setWeb(true);
    await render(<LangProvider lang="fr"><InstallButton /></LangProvider>);
    expect(screen.queryByTestId('install-app')).toBeNull();
    cleanup();
    const prompt = jest.fn(async () => {});
    g.__zitounInstall = { prompt, userChoice: Promise.resolve({ outcome: 'accepted' }) };
    await render(<LangProvider lang="fr"><InstallButton /></LangProvider>);
    expect(screen.getByText("Installer l'application")).toBeTruthy();
    await act(async () => {
      fireEvent.press(screen.getByTestId('install-app'));
      await new Promise((r) => setTimeout(r, 20)); // laisse finir la promesse du navigateur
    });
    expect(prompt).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('install-app')).toBeNull();
  });
});
