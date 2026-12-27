import { cleanup, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';
import { ErrorBoundary } from './ErrorBoundary';

afterEach(() => { cleanup(); jest.restoreAllMocks(); });

it('un écran qui plante montre un message (3 langues) et « Réessayer » repart', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  let broken = true;
  const Fragile = () => { if (broken) throw new Error('panne'); return <Text>tout va bien</Text>; };
  await render(<ErrorBoundary><Fragile /></ErrorBoundary>);
  expect(screen.getByText(/Votre commande est gardée/)).toBeTruthy();
  expect(screen.getByText(/طلبك محفوظ/)).toBeTruthy();
  expect(screen.getByText(/Your order is saved/)).toBeTruthy();
  broken = false;
  await fireEvent.press(screen.getByTestId('crash-retry'));
  expect(screen.getByText('tout va bien')).toBeTruthy();
});
