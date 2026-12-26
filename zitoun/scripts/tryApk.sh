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
# Le téléphone virtuel, très lent, peut se bloquer lui-même et cacher l'application derrière un message: on le laisse finir
# son démarrage et on masque ces messages. Un blocage de l'application est cherché dans le journal (fonction alive).
"$ADB" shell settings put global hide_error_dialogs 1
sleep 45
"$ADB" install "$APK"
"$ADB" logcat -c
shot() { "$ADB" exec-out screencap -p > "$OUT/$1.png"; }
alive() {
  "$ADB" shell pidof "$PKG" > /dev/null || { echo "::error::L'application s'est fermée ($1)"; exit 1; }
  if "$ADB" logcat -d | grep -F "ANR in $PKG"; then echo "::error::L'application ne répond plus ($1)"; exit 1; fi
  if "$ADB" shell dumpsys window | grep -qi "Not Responding"; then echo "::error::Le téléphone virtuel est bloqué, essai non valable ($1)"; exit 1; fi
}
# Appuie à un endroit de l'écran (téléphone virtuel de 1080 × 2340 en anglais). La lecture des boutons par Android échoue
# quand une animation tourne sans arrêt: on utilise donc leur position. Les captures montrent si l'appui a bien réussi.
press() { "$ADB" shell input tap "$1" "$2"; }
"$ADB" shell am start -n "$PKG/.MainActivity"
sleep 40; shot 1-jour; alive ouverture
press 460 341; sleep 12; shot 2-nuit; alive nuit
press 673 1745; sleep 20; shot 3-miel-nuit; alive miel
"$ADB" shell input swipe 300 900 800 900 400
press 540 1925; sleep 6; shot 4-commande; alive commande
"$ADB" shell input keyevent BACK; sleep 15; shot 5-retour; alive retour
"$ADB" shell am force-stop "$PKG"; "$ADB" shell am start -n "$PKG/.MainActivity"; sleep 25; shot 6-reouverture; alive réouverture
echo "Essai terminé: l'application est restée ouverte."
