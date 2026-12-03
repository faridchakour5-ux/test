import { cleanup, render, screen } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';
import { LangProvider } from '../i18n/LangContext';
import { Lang } from '../i18n/strings';
import { SCRIPT_ARABIC, SCRIPT_FONT_FILES, SCRIPT_LATIN } from '../theme/fonts';
import { ThemeProvider } from '../theme/ThemeProvider';
import { Variant, ZText } from './ZText';

afterEach(cleanup);

const family = async (variant: Variant, lang: Lang, scriptFonts: boolean) => {
  await render(<ThemeProvider scriptFonts={scriptFonts}><LangProvider lang={lang}><ZText variant={variant} testID="t">x</ZText></LangProvider></ThemeProvider>);
  return StyleSheet.flatten(screen.getByTestId('t').props.style).fontFamily;
};

describe('écriture manuscrite des titres', () => {
  it('grands titres: manuscrite latine, ou ruqʿa en arabe', async () => {
    expect(await family('display', 'fr', true)).toBe(SCRIPT_LATIN);
    await cleanup();
    expect(await family('title', 'en', true)).toBe(SCRIPT_LATIN);
    await cleanup();
    expect(await family('title', 'ar', true)).toBe(SCRIPT_ARABIC);
  });
  it('texte courant, prix et étiquettes restent lisibles (pas d\'écriture manuscrite)', async () => {
    for (const v of ['body', 'small', 'label', 'price', 'heading'] as Variant[]) {
      expect([v, await family(v, 'fr', true)]).not.toEqual([v, SCRIPT_LATIN]);
      await cleanup();
    }
  });
  it('tant que les polices ne sont pas chargées: police à empattement (jamais de texte invisible)', async () => {
    expect(await family('title', 'fr', false)).toBe('serif');
  });
  it('les polices sont des fichiers inclus dans l\'application (aucun téléchargement)', () => {
    for (const f of Object.values(SCRIPT_FONT_FILES)) expect(typeof f === 'number' || typeof f === 'string' || typeof f === 'object').toBe(true);
    expect(JSON.stringify(SCRIPT_FONT_FILES)).not.toMatch(/https?:/);
  });
});
