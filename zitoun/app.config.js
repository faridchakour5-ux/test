// Complète app.json. Seul l'identifiant d'application peut être réglé de l'extérieur: ZITOUN_APP_ID=com.votrenom.zitoun.
const { resolveAppId } = require('./scripts/appId');

module.exports = ({ config }) => {
  const id = resolveAppId(process.env.ZITOUN_APP_ID, config.android?.package ?? 'com.faridchakour.zitoun');
  const out = { ...config, android: { ...config.android, package: id } };
  // Version web de démonstration publiée sur GitHub Pages: le site vit dans un sous-dossier (ex. /test), pas à la racine.
  const base = (process.env.ZITOUN_WEB_BASE || '').trim();
  if (base) {
    if (!/^\/[A-Za-z0-9._~/-]*$/.test(base)) throw new Error(`ZITOUN_WEB_BASE invalide: « ${base} » (ex. /test)`);
    out.experiments = { ...config.experiments, baseUrl: base.replace(/\/+$/, '') };
  }
  return out;
};
