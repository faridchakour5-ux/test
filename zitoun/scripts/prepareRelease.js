// Prépare le projet Android natif (créé par « expo prebuild ») pour une publication:
// - le numéro de version (versionCode) est imposé, car Google Play refuse deux envois avec le même numéro;
// - le build « release » n'est PAS signé ici: la clé n'existe jamais sur la machine qui exécute les outils téléchargés
//   (npm, gradle). Elle ne sert que dans une seconde étape, sur une machine neuve (scripts/signAab.sh).
// Utilisation: ZITOUN_VERSION_CODE=3 node scripts/prepareRelease.js android/app/build.gradle
const fs = require('fs');

function patchGradle(text, versionCode) {
  const code = Number(versionCode);
  if (!Number.isInteger(code) || code < 1 || code > 2100000000) throw new Error(`ZITOUN_VERSION_CODE invalide: ${versionCode}`);
  const versionRe = /versionCode \d+/;
  if (!versionRe.test(text)) throw new Error('versionCode introuvable dans build.gradle');
  // Le modèle signe « release » avec la clé de débogage, connue de tous: on l'enlève.
  const releaseRe = /(release \{[^}]*?)signingConfig signingConfigs\.debug[ \t]*\n/;
  if (!releaseRe.test(text)) throw new Error('signature du build release introuvable dans build.gradle');
  return text.replace(versionRe, `versionCode ${code}`).replace(releaseRe, '$1signingConfig null\n');
}

module.exports = { patchGradle };

if (require.main === module) {
  const file = process.argv[2];
  if (!file) { console.error('Usage: node scripts/prepareRelease.js android/app/build.gradle'); process.exit(2); }
  try {
    fs.writeFileSync(file, patchGradle(fs.readFileSync(file, 'utf8'), process.env.ZITOUN_VERSION_CODE));
    console.log(`ok: ${file} non signé, versionCode ${process.env.ZITOUN_VERSION_CODE}`);
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
