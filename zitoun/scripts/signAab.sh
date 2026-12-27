#!/usr/bin/env bash
# Signe un .aab non signé avec la clé d'envoi, puis vérifie le résultat. N'utilise que Java: aucun paquet téléchargé.
# Usage: signAab.sh fichier.aab nom.de.package   — variables: KEYSTORE_FILE, KEYSTORE_PASSWORD, KEY_ALIAS, KEY_PASSWORD
set -euo pipefail
aab="$1"; package="$2"
stop() { echo "::error::$1"; exit 1; }
files="$(unzip -l "$aab")"
if grep -qE 'META-INF/[^/]+\.(RSA|DSA|EC)$' <<<"$files"; then stop "Le .aab est déjà signé: il devait arriver sans signature"; fi
[ "$(unzip -p "$aab" base/manifest/AndroidManifest.xml | grep -acF "$package")" -gt 0 ] || stop "Le .aab ne contient pas le nom de package attendu: $package"
# « :env »: les mots de passe sont lus dans l'environnement, jamais écrits dans la ligne de commande.
jarsigner -keystore "$KEYSTORE_FILE" -storepass:env KEYSTORE_PASSWORD -keypass:env KEY_PASSWORD "$aab" "$KEY_ALIAS" >/dev/null || stop "Signature refusée: vérifiez la clé, son nom et ses mots de passe"
report="$(jarsigner -verify -verbose -certs "$aab")"
grep -q "jar verified" <<<"$report" || stop "La signature n'est pas valide"
if grep -q "Android Debug" <<<"$report"; then stop "Le .aab est signé avec la clé de débogage: envoi annulé"; fi
echo "ok: $aab signé, package $package"
