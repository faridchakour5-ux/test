// La version publiée est allégée par R8, qui supprime ce qui semble inutilisé. Le module graphique expo-gl est appelé par
// son nom (vue créée par Expo, méthode « flush » appelée depuis le C++) sans le déclarer: sans cette règle, l'application
// se ferme à l'ouverture de l'accueil. Défaut vu dans l'Android virtuel (scripts/tryApk.sh), invisible en développement.
const fs = require('node:fs');
const path = require('node:path');
const { withDangerousMod } = require('expo/config-plugins');

const RULE = '-keep class expo.modules.gl.** { *; }';
const addRule = (text) => (text.includes(RULE) ? text : `${text.trimEnd()}\n\n# expo-gl (plugins/keepGl.js)\n${RULE}\n`);

module.exports = (config) => withDangerousMod(config, ['android', (c) => {
  const file = path.join(c.modRequest.platformProjectRoot, 'app/proguard-rules.pro');
  fs.writeFileSync(file, addRule(fs.readFileSync(file, 'utf8')));
  return c;
}]);
module.exports.RULE = RULE;
module.exports.addRule = addRule;
