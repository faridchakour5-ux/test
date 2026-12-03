import * as fs from 'fs';
import * as path from 'path';
import appJson from '../app.json';

const dir = path.join(__dirname, '..');
const size = (rel: string) => {
  const b = fs.readFileSync(path.join(dir, rel));
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), alpha: b[25] === 6 }; // en-tête PNG: largeur, hauteur, type de couleur (6 = avec transparence)
};

describe('images de l\'application', () => {
  it('toutes les images citées dans app.json existent', () => {
    const a = appJson.expo;
    const splash = (a.plugins as unknown[]).find((p) => Array.isArray(p) && p[0] === 'expo-splash-screen') as [string, { image: string }];
    const files = [a.icon, a.android.adaptiveIcon.foregroundImage, a.android.adaptiveIcon.backgroundImage, a.android.adaptiveIcon.monochromeImage, splash[1].image];
    for (const f of files) expect([f, fs.existsSync(path.join(dir, f))]).toEqual([f, true]);
  });
  it('icône principale 1024×1024; calques adaptatifs carrés d\'au moins 432 px, premier plan et monochrome transparents', () => {
    expect(size('assets/icon.png')).toMatchObject({ w: 1024, h: 1024 });
    for (const f of ['android-icon-foreground', 'android-icon-background', 'android-icon-monochrome']) {
      const s = size(`assets/${f}.png`);
      expect([f, s.w === s.h && s.w >= 432]).toEqual([f, true]);
    }
    expect(size('assets/android-icon-foreground.png').alpha).toBe(true);
    expect(size('assets/android-icon-monochrome.png').alpha).toBe(true);
  });
});

describe('photos des produits', () => {
  const jpegSize = (rel: string) => {
    const b = fs.readFileSync(path.join(dir, rel));
    expect(b[0] === 0xff && b[1] === 0xd8).toBe(true); // JPEG
    for (let i = 2; i < b.length - 9;) { // cherche l'en-tête de l'image (SOF0/SOF2): hauteur puis largeur
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1];
      if (m === 0xc0 || m === 0xc2) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7), bytes: b.length };
      i += 2 + b.readUInt16BE(i + 2);
    }
    throw new Error(`taille introuvable: ${rel}`);
  };
  it('chaque catégorie (huile, amlou, miel) a sa photo: JPEG paysage, assez grande et légère (< 300 Ko)', () => {
    for (const k of ['oil', 'amlou', 'honey']) {
      const s = jpegSize(`assets/photos/${k}.jpg`);
      expect([k, s.w >= 800 && s.w > s.h && s.bytes < 300_000]).toEqual([k, true]);
    }
  });
});
