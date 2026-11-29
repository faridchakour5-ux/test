# Kalam — règles du projet

> **Kalam est en PAUSE** (décision du propriétaire, 2026-11-22). Le travail actif est **Zitoun** (`zitoun/`): application Android d'huile d'olive au Maroc (voir `zitoun/README.md`). Pour Zitoun: vérifier dans `zitoun/` avec `npx tsc --noEmit && npx eslint . && npx jest` (suite complète), même branche, mêmes règles de langue (français simple), de commit et de sécurité que ci-dessous; interface simple, minimaliste, élégante; aucune clé, aucun suivi, aucun appel réseau; français, arabe (droite à gauche) et anglais: chaque texte et chaque donnée (huiles, villes, couleurs) dans les 3 langues; le message au vendeur reste en français.

Application mobile (Expo SDK 58, React Native, TypeScript) pour apprendre l'anglais et le français en parlant. Dossiers: `kalam/` (application), `backend/` (serveur Node qui parle à l'IA), `docs/`.
Lire d'abord `docs/ETAT.md` (état et tâches du propriétaire), puis `docs/ARCHITECTURE.md` si besoin.

## Cible
- Android uniquement (fichier .aab pour Google Play). Ne PAS travailler sur iOS ni l'App Store (décision du propriétaire).

## Langue et git
- Répondre en français, en mots simples.
- Branche de travail: `ccr-6e077f69-a10f4g`. Pousser avec `git push -u origin ccr-6e077f69-a10f4g`. Pas de pull request sauf demande.
- Fin de chaque message de commit: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` puis `Claude-Session: https://claude.ai/code/session_011NcysNX3SCJTgQdB21kJE4`.
- Aucun nom de modèle dans les fichiers du dépôt.

## Vérifier avant de pousser (dans `kalam/`)
- `npx tsc --noEmit && npx eslint . && npx jest`
- Toujours la suite COMPLÈTE (`npx jest`), jamais seulement un dossier: un changement d'écran casse des tests de parcours ailleurs (`App.integration.test.tsx`, `App.flows.test.tsx`).
- Changement visuel: reconstruire le rendu web dans une copie (`expo export --platform web`, `react-native-web` n'est pas une dépendance du projet) et regarder une capture, y compris en profil senior (gros caractères) sur 360×640.
- Serveur: `cd backend && npm test`
- La CI rejoue les tests dans 3 fuseaux horaires et compile le bundle Android.

## Règles à ne jamais casser
- Aucune clé d'API dans l'application: seul le serveur (`ANTHROPIC_API_KEY`) parle à l'IA. Ne jamais demander ni accepter d'identifiants.
- Mode enfant: rien envoyé au serveur, micro désactivé par défaut, jamais de rappel. `kalam/src/privacy.test.ts` garde cela (pas de suivi, pas de publicité, réseau limité).
- Langues apprises: seulement anglais et français. Interface: fr, en, ar (droite à gauche), es, zh.
- Nouveau vocabulaire d'une leçon: toujours AJOUTÉ À LA FIN (les cartes de révision sont `leçon:index`; `lessonsRules.test.ts` fige les 4 premiers mots).
- Nouveau thème ou histoire enfant: ajouter les traductions es/zh dans `kalam/src/domain/translations.ts` (clé = identifiant de l'objet, pas le mot anglais).
- Dépendances: versions imposées par `expo/bundledNativeModules.json` (`dependencies.test.ts`). Pas de `expo install` ici (réseau bloqué): `npm install` avec la version attendue.

## Pièges de test
- RNTL 14: `await render`, `await unmount`, `cleanup` en `afterEach`; `void fireEvent.press` si le gestionnaire ne se termine jamais.
- Tests de synthèse vocale: arrêter chaque instance créée en fin de test.
- Les tests de contenu doivent se déduire des données, pas de nombres figés.
- Un test ne doit pas dépendre de l'ordre: vérifier avec `npx jest --randomize --seed=N` (espions remis à zéro, `jest.resetModules()` après `doMock`).

## Ce que seul le propriétaire peut faire
Essai sur un vrai téléphone Android (Réglages → Diagnostic), `KALAM_APP_ID` et `EXPO_PUBLIC_API_URL` dans EAS, relecture des traductions par des locuteurs natifs. Détails dans `docs/ETAT.md` et `PUBLISHING.md`.
