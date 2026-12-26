import { cleanup, render, screen } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';
import { Grid, PhotoAndText } from './layout';

let mockWidth = 390;
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({ __esModule: true, default: () => ({ width: mockWidth, height: 800, scale: 1, fontScale: 1 }) }));
afterEach(async () => { await cleanup(); });

describe('téléphone, tablette, ordinateur', () => {
  for (const [width, columns, beside] of [[390, 1, false], [768, 2, false], [1024, 3, true], [1440, 3, true]] as const) {
    it(`${width} points de large: ${columns} colonne(s), photo ${beside ? 'à côté' : 'au-dessus'}`, async () => {
      mockWidth = width;
      await render(<><Grid>{['a', 'b', 'c', 'd'].map((x) => <Text key={x}>{x}</Text>)}</Grid><PhotoAndText photo={(h) => <Text>{`photo ${h > 0}`}</Text>}><Text>texte</Text></PhotoAndText></>);
      for (const x of ['a', 'b', 'c', 'd', 'photo true', 'texte']) expect(screen.getByText(x)).toBeTruthy();
      expect(screen.queryByTestId(`grid-${columns}`) !== null).toBe(columns > 1);
      expect(screen.queryByTestId('side-by-side') !== null).toBe(beside);
    });
  }
});
