#!/usr/bin/env bash
# Utilisé par GitHub Actions (zitoun-apk.yml): installe l'APK dans un Android virtuel, l'ouvre, prend des captures.
# Usage: bash tryApk.sh fichier.apk dossier_des_captures
set -euo pipefail
APK="$1"; OUT="$2"; PKG=com.faridchakour.zitoun
IMAGE="system-images;android-34;default;x86_64"
mkdir -p "$OUT"
# Même dossier pour l'outil qui crée le téléphone virtuel et pour celui qui le lance.
export ANDROID_AVD_HOME="$HOME/.android/avd"; mkdir -p "$ANDROID_AVD_HOME"
SDK="${ANDROID_HOME:?}"; BIN="$SDK/cmdline-tools/latest/bin"; ADB="$SDK/platform-tools/adb"
sudo chmod 666 /dev/kvm
trap 'tail -30 "$OUT/emulateur.txt" || true; timeout 20 "$ADB" logcat -d > "$OUT/journal.txt" || true' EXIT
(yes 2>/dev/null || true) | "$BIN/sdkmanager" --install emulator platform-tools "$IMAGE" > /dev/null
echo no | "$BIN/avdmanager" create avd -n essai -k "$IMAGE" -d pixel_5 --force
"$SDK/emulator/emulator" -avd essai -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect -memory 3072 > "$OUT/emulateur.txt" 2>&1 &
timeout 300 "$ADB" wait-for-device
timeout 300 bash -c "until [ \"\$($ADB shell getprop sys.boot_completed | tr -d '\r')\" = 1 ]; do sleep 3; done"
"$ADB" install "$APK"
"$ADB" logcat -c
shot() { "$ADB" exec-out screencap -p > "$OUT/$1.png"; }
alive() { "$ADB" shell pidof "$PKG" > /dev/null || { echo "::error::L'application s'est fermée ($1)"; exit 1; }; }
# Appuie au centre du bouton qui porte cet identifiant de test.
press() {
  "$ADB" shell uiautomator dump /sdcard/ui.xml > /dev/null; "$ADB" pull /sdcard/ui.xml "$OUT/ui.xml" > /dev/null
  local at; at="$(python3 - "$OUT/ui.xml" "$1" <<'PY'
import re, sys
import xml.etree.ElementTree as ET
for n in ET.parse(sys.argv[1]).iter('node'):
    if n.get('resource-id', '').endswith(sys.argv[2]):
        a, b, c, d = map(int, re.findall(r'\d+', n.get('bounds'))); print((a + c) // 2, (b + d) // 2); break
PY
)"
  [ -n "$at" ] || { echo "::error::bouton introuvable: $1"; shot introuvable; exit 1; }
  # shellcheck disable=SC2086
  "$ADB" shell input tap $at
}
"$ADB" shell am start -n "$PKG/.MainActivity"
sleep 40; shot 1-jour; alive ouverture
press toggle-night; sleep 12; shot 2-nuit; alive nuit
press scene-honey; sleep 20; shot 3-miel-nuit; alive miel
"$ADB" shell input swipe 300 900 800 900 400
press start-order; sleep 6; shot 4-commande; alive commande
"$ADB" shell input keyevent BACK; sleep 15; shot 5-retour; alive retour
"$ADB" shell am force-stop "$PKG"; "$ADB" shell am start -n "$PKG/.MainActivity"; sleep 25; shot 6-reouverture; alive réouverture
echo "Essai terminé: l'application est restée ouverte."
