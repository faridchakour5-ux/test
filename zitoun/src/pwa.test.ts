import fs from 'node:fs';
import path from 'node:path';
import { contrastRatio } from './theme/contrast';

const PUBLIC = path.resolve(__dirname, '..', 'public');
const read = (f: string) => fs.readFileSync(path.join(PUBLIC, f), 'utf8');
const png = (f: string) => { const b = fs.readFileSync(path.join(PUBLIC, f)); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; };
const manifest = JSON.parse(read('manifest.webmanifest')) as Record<string, any>;

describe('application web installable (PWA)', () => {
  it('manifeste: nom, démarrage et affichage plein écran (conditions d\'installation de Chrome)', () => {
    expect(manifest.name).toMatch(/Zitoun/);
    expect(manifest.short_name).toBe('Zitoun');
    expect(manifest.display).toBe('standalone');
    expect(manifest.start_url).toBe('./'); // relatif: fonctionne dans le sous-dossier de GitHub Pages
    expect(manifest.scope).toBe('./');
    expect(manifest.lang).toBe('fr');
  });
  it('icônes: 192 et 512 px, dont une « maskable », toutes présentes avec la bonne taille', () => {
    const icons = manifest.icons as { src: string; sizes: string; purpose: string }[];
    for (const i of icons) {
      const [w, h] = i.sizes.split('x').map(Number);
      expect(png(i.src)).toEqual({ w, h });
    }
    expect(icons.some((i) => i.sizes === '192x192')).toBe(true);
    expect(icons.some((i) => i.sizes === '512x512' && i.purpose === 'any')).toBe(true);
    expect(icons.some((i) => i.sizes === '512x512' && i.purpose === 'maskable')).toBe(true);
    expect(png('icons/apple-touch-icon.png')).toEqual({ w: 180, h: 180 });
  });
  it('couleurs du manifeste = palette « Olivier & Or » (fond de la page et barre du navigateur)', () => {
    expect(manifest.background_color).toBe('#FAF6E9');
    expect(manifest.theme_color).toBe('#4A6A1C');
    expect(contrastRatio('#FFFFFF', manifest.theme_color)).toBeGreaterThanOrEqual(4.5);
  });
  it('page: manifeste, couleur du thème, icône iOS et enregistrement du service worker en chemins relatifs', () => {
    const html = read('index.html');
    expect(html).toContain('rel="manifest" href="manifest.webmanifest"');
    expect(html).toContain('name="theme-color" content="#4A6A1C"');
    expect(html).toContain('rel="apple-touch-icon" href="icons/apple-touch-icon.png"');
    expect(read('pwa.js')).toContain("register('sw.js')");
    expect(read('pwa.js')).toContain('beforeinstallprompt');
    expect(html).toContain('<script src="pwa.js"></script>');
    expect(html).toContain('%WEB_TITLE%'); // les emplacements remplis par Expo sont gardés
    expect(html).toContain('id="root"');
  });
  it('sécurité de la page: politique CSP stricte (aucun script en ligne, aucun autre site), aucun script dans la page elle-même', () => {
    const html = read('index.html');
    const csp = /http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(html)?.[1] ?? '';
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("script-src 'self'");
    expect(csp).not.toMatch(/script-src[^;]*unsafe/);
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("connect-src 'self'");
    expect(html.match(/<script>/g)).toBeNull(); // pas de script en ligne
    expect(html).toContain('name="referrer" content="no-referrer"');
  });
  it('service worker: aucune donnée collectée, seulement les lectures du même site, réseau d\'abord, jamais de réponse d\'erreur mise en cache', () => {
    const sw = read('sw.js');
    expect(sw).toMatch(/req\.method !== 'GET'/);
    expect(sw).toMatch(/origin !== self\.location\.origin/);
    expect(sw).toMatch(/res\.ok/);
    expect(sw).not.toMatch(/analytics|track|beacon|postMessage|XMLHttpRequest/i);
  });
  it('partage du lien: langue, titre et image complets; l\'image existe, 1200×630 et moins de 300 Ko (limite de WhatsApp)', () => {
    const html = read('index.html');
    expect(html).toContain('<html lang="fr">');
    const image = /property="og:image" content="(https:\/\/[^"]+)"/.exec(html)?.[1] ?? '';
    const b = fs.readFileSync(path.join(PUBLIC, path.basename(image)));
    expect(b.length).toBeLessThan(300_000);
    let i = 2;
    while (b[i + 1] !== 0xc0 && b[i + 1] !== 0xc2) i += 2 + b.readUInt16BE(i + 2);
    expect({ w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) }).toEqual({ w: 1200, h: 630 });
    for (const p of ['og:title', 'og:description', 'og:url']) expect(html).toContain(`property="${p}"`);
  });
});
