// Photos PROVISOIRES des catégories (huile, amlou, miel): illustrations dessinées, à remplacer par de vraies photos
// des produits (même nom de fichier, format paysage 4:3, JPEG). Les vraies photos vendent mieux: c'est le but.
// Usage (outil de développement, hors app): node scripts/make-photos.cjs   — nécessite Playwright + Chromium.
const { chromium } = require('playwright');
const { mkdirSync } = require('node:fs');

const W = 1200, H = 900;
const defs = `
  <filter id="blur30" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="30"/></filter>
  <filter id="blur8" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="8"/></filter>
  <filter id="blur3" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>
  <filter id="shadow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="18"/></filter>
  <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.07 0"/></filter>
  <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b4a2b"/><stop offset="1" stop-color="#2e1d10"/></linearGradient>
  <linearGradient id="leaf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8fa35a"/><stop offset="1" stop-color="#3f5420"/></linearGradient>
  <radialGradient id="olive" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stop-color="#7d8f3a"/><stop offset="0.5" stop-color="#46561c"/><stop offset="1" stop-color="#1e260b"/></radialGradient>
  <radialGradient id="oliveBlack" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stop-color="#5a4a52"/><stop offset="0.5" stop-color="#2a1f26"/><stop offset="1" stop-color="#0f0a0d"/></radialGradient>
`;
const table = (y, g = 'url(#wood)') => `<rect x="0" y="${y}" width="${W}" height="${H - y}" fill="${g}"/>
  ${Array.from({ length: 9 }, (_, i) => `<path d="M0 ${y + 18 + i * 26} C 300 ${y + 10 + i * 27}, 800 ${y + 30 + i * 25}, ${W} ${y + 16 + i * 27}" stroke="#000" stroke-opacity="0.12" stroke-width="2" fill="none"/>`).join('')}
  <rect x="0" y="${y}" width="${W}" height="6" fill="#000" opacity="0.25"/>`;
const bokeh = (pts, color) => pts.map(([x, y, r, o]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" opacity="${o}" filter="url(#blur30)"/>`).join('');
const olive = (x, y, rx, ry, rot, black) => `<g transform="rotate(${rot} ${x} ${y})"><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${black ? 'oliveBlack' : 'olive'})"/><ellipse cx="${x - rx * 0.35}" cy="${y - ry * 0.4}" rx="${rx * 0.25}" ry="${ry * 0.15}" fill="#fff" opacity="0.35" filter="url(#blur3)"/></g>`;
const leaf = (x, y, len, rot) => `<g transform="rotate(${rot} ${x} ${y})"><path d="M${x} ${y} C ${x + len * 0.3} ${y - len * 0.16}, ${x + len * 0.75} ${y - len * 0.14}, ${x + len} ${y} C ${x + len * 0.75} ${y + len * 0.14}, ${x + len * 0.3} ${y + len * 0.16}, ${x} ${y} Z" fill="url(#leaf)"/><path d="M${x} ${y} L ${x + len * 0.95} ${y}" stroke="#d8e2b0" stroke-opacity="0.45" stroke-width="2"/></g>`;
const almond = (x, y, s, rot) => `<g transform="rotate(${rot} ${x} ${y})"><path d="M${x} ${y - s} C ${x + s * 0.7} ${y - s * 0.6}, ${x + s * 0.6} ${y + s * 0.8}, ${x} ${y + s} C ${x - s * 0.6} ${y + s * 0.8}, ${x - s * 0.7} ${y - s * 0.6}, ${x} ${y - s} Z" fill="#a8693a"/><path d="M${x - s * 0.15} ${y - s * 0.7} C ${x + s * 0.2} ${y - s * 0.2}, ${x} ${y + s * 0.4}, ${x - s * 0.1} ${y + s * 0.8}" stroke="#7a4522" stroke-width="2.5" fill="none" opacity="0.6"/><ellipse cx="${x - s * 0.2}" cy="${y - s * 0.3}" rx="${s * 0.12}" ry="${s * 0.35}" fill="#fff" opacity="0.18"/></g>`;
const hex = (cx, cy, r) => `M${[0, 1, 2, 3, 4, 5].map((i) => `${cx + r * Math.cos((Math.PI / 3) * i + Math.PI / 6)} ${cy + r * Math.sin((Math.PI / 3) * i + Math.PI / 6)}`).join(' L')} Z`;

const scenes = {
  oil: `
  <radialGradient id="bgO" cx="0.55" cy="0.35" r="0.85"><stop offset="0" stop-color="#5b5a30"/><stop offset="0.6" stop-color="#2c2c14"/><stop offset="1" stop-color="#121208"/></radialGradient>
  <linearGradient id="oilG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2f3d0b"/><stop offset="0.35" stop-color="#6f8a20"/><stop offset="0.55" stop-color="#93ab3c"/><stop offset="1" stop-color="#2a370a"/></linearGradient>
  <linearGradient id="glass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0.05"/><stop offset="0.2" stop-color="#fff" stop-opacity="0.35"/><stop offset="0.3" stop-color="#fff" stop-opacity="0.05"/><stop offset="1" stop-color="#fff" stop-opacity="0.12"/></linearGradient>
  ||<rect width="${W}" height="${H}" fill="url(#bgO)"/>
  ${bokeh([[180, 160, 70, 0.35], [980, 120, 90, 0.25], [1080, 330, 50, 0.3], [330, 330, 40, 0.25]], '#e9d58a')}
  ${table(640)}
  <g transform="translate(290 0)"><ellipse cx="660" cy="760" rx="200" ry="34" fill="#000" opacity="0.55" filter="url(#shadow)"/>
  <g>
    <path d="M610 170 L710 170 L710 300 C 710 340, 800 360, 800 430 L800 720 C 800 750, 780 765, 760 765 L560 765 C 540 765, 520 750, 520 720 L520 430 C 520 360, 610 340, 610 300 Z" fill="url(#oilG)" opacity="0.96"/>
    <path d="M610 170 L710 170 L710 300 C 710 340, 800 360, 800 430 L800 720 C 800 750, 780 765, 760 765 L560 765 C 540 765, 520 750, 520 720 L520 430 C 520 360, 610 340, 610 300 Z" fill="url(#glass)"/>
    <rect x="540" y="470" width="240" height="160" rx="6" fill="#f4ecd2" opacity="0.92"/>
    <text x="660" y="540" font-family="Georgia, serif" font-size="40" text-anchor="middle" fill="#3e4a1a">ZITOUN</text>
    <text x="660" y="585" font-family="Georgia, serif" font-size="20" letter-spacing="4" text-anchor="middle" fill="#7a6a2a">HUILE D'OLIVE</text>
    <rect x="600" y="120" width="120" height="62" rx="12" fill="#c49a5a"/><rect x="600" y="120" width="120" height="14" rx="7" fill="#e0bf86"/>
    <rect x="560" y="360" width="14" height="380" rx="7" fill="#fff" opacity="0.28" filter="url(#blur3)"/>
  </g></g>
  <ellipse cx="300" cy="745" rx="150" ry="38" fill="#000" opacity="0.5" filter="url(#shadow)"/>
  <ellipse cx="300" cy="720" rx="150" ry="40" fill="#efe4c8"/><ellipse cx="300" cy="714" rx="120" ry="28" fill="#738a24"/><ellipse cx="270" cy="708" rx="40" ry="8" fill="#fff" opacity="0.35" filter="url(#blur3)"/>
  <g transform="translate(-350 0)">${olive(950, 730, 34, 24, -10)}${olive(1010, 760, 32, 23, 25)}${olive(900, 775, 30, 22, 10, true)}${olive(1060, 715, 28, 20, -30, true)}</g>
  <path d="M80 640 C 220 560, 360 520, 470 500" stroke="#5a4628" stroke-width="7" fill="none"/>
  ${leaf(150, 600, 140, -40)}${leaf(210, 575, 150, 20)}${leaf(290, 545, 140, -55)}${leaf(360, 525, 150, 10)}${leaf(420, 507, 120, -35)}
  ${olive(250, 600, 20, 15, 20)}${olive(380, 556, 18, 14, -20)}
  `,
  amlou: `
  <radialGradient id="bgA" cx="0.5" cy="0.3" r="0.9"><stop offset="0" stop-color="#7a4b30"/><stop offset="0.6" stop-color="#3a2015"/><stop offset="1" stop-color="#170b06"/></radialGradient>
  <radialGradient id="paste" cx="0.45" cy="0.4" r="0.7"><stop offset="0" stop-color="#a9693a"/><stop offset="0.6" stop-color="#7a4421"/><stop offset="1" stop-color="#4b2810"/></radialGradient>
  <linearGradient id="bowl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1e3c8"/><stop offset="1" stop-color="#b79f78"/></linearGradient>
  ||<rect width="${W}" height="${H}" fill="url(#bgA)"/>
  ${bokeh([[200, 150, 80, 0.3], [1000, 160, 100, 0.22], [820, 80, 50, 0.3]], '#f0b77a')}
  ${table(600)}
  <ellipse cx="600" cy="790" rx="330" ry="50" fill="#000" opacity="0.6" filter="url(#shadow)"/>
  <path d="M290 560 C 300 720, 420 790, 600 790 C 780 790, 900 720, 910 560 Z" fill="url(#bowl)"/>
  <path d="M330 640 C 420 700, 780 700, 870 640" stroke="#2f6b6a" stroke-width="10" fill="none" opacity="0.8"/>
  <path d="M350 668 C 440 724, 760 724, 850 668" stroke="#c49a3a" stroke-width="5" fill="none" opacity="0.8"/>
  <ellipse cx="600" cy="560" rx="310" ry="70" fill="#e9d9ba"/>
  <ellipse cx="600" cy="565" rx="280" ry="56" fill="url(#paste)"/>
  <path d="M420 560 C 480 530, 560 600, 620 560 C 680 520, 740 590, 790 555" stroke="#c88a55" stroke-width="6" fill="none" opacity="0.6"/>
  <path d="M470 585 C 540 560, 610 610, 700 580" stroke="#5b3015" stroke-width="5" fill="none" opacity="0.5"/>
  <ellipse cx="520" cy="545" rx="70" ry="10" fill="#fff" opacity="0.2" filter="url(#blur3)"/>
  <path d="M640 540 L1000 380" stroke="#a87a48" stroke-width="26" stroke-linecap="round"/><ellipse cx="640" cy="548" rx="56" ry="26" fill="#a87a48" transform="rotate(-24 640 548)"/><ellipse cx="640" cy="548" rx="40" ry="16" fill="#7a4421" transform="rotate(-24 640 548)"/>
  ${almond(150, 760, 34, 30)}${almond(230, 800, 32, -20)}${almond(1010, 760, 34, 60)}${almond(1080, 820, 30, 10)}${almond(960, 830, 30, -40)}${almond(120, 850, 28, 80)}
  `,
  honey: `
  <radialGradient id="bgH" cx="0.5" cy="0.35" r="0.9"><stop offset="0" stop-color="#8a5a1a"/><stop offset="0.6" stop-color="#3f2608"/><stop offset="1" stop-color="#160c02"/></radialGradient>
  <linearGradient id="honeyG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9a5206"/><stop offset="0.35" stop-color="#e3a21e"/><stop offset="0.55" stop-color="#f7c44a"/><stop offset="1" stop-color="#8a4704"/></linearGradient>
  <linearGradient id="glassH" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0.06"/><stop offset="0.18" stop-color="#fff" stop-opacity="0.38"/><stop offset="0.28" stop-color="#fff" stop-opacity="0.04"/><stop offset="1" stop-color="#fff" stop-opacity="0.14"/></linearGradient>
  <linearGradient id="comb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6c545"/><stop offset="1" stop-color="#b86c08"/></linearGradient>
  ||<rect width="${W}" height="${H}" fill="url(#bgH)"/>
  ${bokeh([[220, 140, 90, 0.3], [1020, 180, 80, 0.3], [700, 90, 50, 0.25]], '#ffd47a')}
  ${table(640)}
  <g transform="translate(340 0)"><ellipse cx="560" cy="780" rx="230" ry="36" fill="#000" opacity="0.6" filter="url(#shadow)"/>
  <path d="M380 330 L740 330 C 760 330, 770 345, 770 365 L770 730 C 770 760, 750 775, 720 775 L400 775 C 370 775, 350 760, 350 730 L350 365 C 350 345, 360 330, 380 330 Z" fill="url(#honeyG)"/>
  <path d="M380 330 L740 330 C 760 330, 770 345, 770 365 L770 730 C 770 760, 750 775, 720 775 L400 775 C 370 775, 350 760, 350 730 L350 365 C 350 345, 360 330, 380 330 Z" fill="url(#glassH)"/>
  <rect x="370" y="250" width="380" height="95" rx="14" fill="#efe3c6"/><path d="M370 300 L750 300" stroke="#b5532c" stroke-width="10"/><path d="M370 318 L750 318" stroke="#2f6b6a" stroke-width="6"/>
  <rect x="420" y="470" width="280" height="150" rx="8" fill="#f6efdc" opacity="0.93"/>
  <text x="560" y="535" font-family="Georgia, serif" font-size="40" text-anchor="middle" fill="#6a3d08">ZITOUN</text>
  <text x="560" y="578" font-family="Georgia, serif" font-size="22" letter-spacing="5" text-anchor="middle" fill="#9a6a1a">MIEL</text>
  <rect x="385" y="380" width="16" height="360" rx="8" fill="#fff" opacity="0.3" filter="url(#blur3)"/></g>
  <g transform="translate(-400 0)"><g transform="rotate(28 900 520)"><rect x="880" y="300" width="22" height="300" rx="11" fill="#a87a48"/>
    ${[0, 1, 2, 3].map((i) => `<ellipse cx="891" cy="${610 + i * 22}" rx="${34 - i * 3}" ry="12" fill="#a87a48"/>`).join('')}
    <ellipse cx="891" cy="650" rx="36" ry="52" fill="#e3a21e" opacity="0.55"/></g>
  <path d="M820 740 C 815 770, 830 790, 822 812" stroke="#f0b02a" stroke-width="12" stroke-linecap="round" fill="none"/>
  <ellipse cx="825" cy="818" rx="40" ry="10" fill="#e3a21e"/></g>
  <g>${[[150, 740], [210, 705], [210, 775], [270, 740], [270, 810], [150, 810], [90, 775], [330, 775]].map(([x, y]) => `<path d="${hex(x, y, 38)}" fill="url(#comb)" stroke="#8a4a06" stroke-width="5"/>`).join('')}</g>
  `,
};

(async () => {
  mkdirSync('assets/photos', { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  for (const [name, scene] of Object.entries(scenes)) {
    const [extraDefs, body] = scene.split('||');
    const svg = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg"><defs>${defs}${extraDefs}</defs>${body}<rect width="${W}" height="${H}" filter="url(#grain)"/></svg>`;
    const page = await browser.newPage({ viewport: { width: W, height: H } });
    await page.setContent(`<html><body style="margin:0">${svg}</body></html>`);
    await page.screenshot({ path: `assets/photos/${name}.jpg`, type: 'jpeg', quality: 80 });
    await page.close();
    console.log('ok', name);
  }
  await browser.close();
})();
