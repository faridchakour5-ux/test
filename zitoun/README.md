# Zitoun — commande d'huile d'olive au Maroc

Application Android simple et élégante: le client choisit son **huile (de la plus douce à la plus intense)**, ses **litres**, le **jour et le créneau** de livraison, puis envoie la commande **par WhatsApp** au vendeur. Paiement à la livraison. Aucun serveur, aucun compte, aucun suivi: les informations du client restent sur son téléphone et ne partent que dans le message WhatsApp qu'il choisit d'envoyer.

Français, arabe (droite à gauche) et anglais, au choix dès l'accueil, thème de jour par défaut (nuit au choix: bouton lune de l'accueil ou Réglages), 6 combinaisons de couleurs (« dictionnaire de couleurs »), 3 tailles de texte.

## Téléphone, tablette, ordinateur
Le site s'adapte (`src/components/layout.tsx`): produits en 1, 2 ou 3 colonnes, fiche avec la photo au-dessus ou à côté du texte, formulaires centrés à une largeur confortable.

## L'accueil: une scène animée, de jour ou de nuit (site et Android)
Une poussière de grains dessine la bouteille d'huile et son rameau, le bol d'amlou ou le pot de miel, chacun dans son pays d'origine: une oliveraie, une arganeraie sur terre ocre, un champ de fleurs avec ses ruches devant l'Atlas enneigé; sous le soleil ou sous la lune. Le bouton rond passe au produit suivant, glisser le doigt fait tourner la scène, toucher le sol fait courir une onde de lumière. Tout est calculé par la carte graphique, sans image et sans réseau.

- `src/scene/`: `shapes.ts` (les formes), `land.ts` (les paysages), `shaders.ts` (ciel, montagnes, sol, grains), `engine.ts` (le moteur, commun aux deux versions).
- `src/components/StarScene.web.tsx` (site, WebGL2) et `StarScene.tsx` (Android, module `expo-gl`); `src/screens/SceneHome.tsx` (textes et boutons).
- L'appareil peine: le fond puis le nombre de grains sont réduits. Appareil sans la bonne version graphique, ou erreur: l'accueil classique s'affiche. Sur Android, si l'application s'est fermée brutalement deux fois de suite au démarrage de la scène, elle n'est plus lancée.
- Image fixe si la personne a demandé « moins d'animations ».
- Essai sur un Android virtuel: Actions > Zitoun APK (captures `zitoun-captures`).

## Ce que le client fait
1. **Commander** → il choisit une huile (intensité 1 à 5, région, prix au litre).
2. Il choisit le **conditionnement** (bouteille 1 L, bidons 2/5/10 L, jerrican 20 L) et le **nombre**. Des remises de volume s'appliquent au total de litres (10 L: 5 %, 20 L: 8 %, 50 L: 9 %).
3. **Livraison**: nom, téléphone (06/07, ou numéro étranger avec son indicatif), ville (ou « Autre ville »: le vendeur confirme les frais), adresse, **jour** (9 jours proposés, plus sur demande) et **créneau**. Livraison offerte dès 800 DH.
4. **Récapitulatif** → « Envoyer par WhatsApp »: le message est prêt. L'application demande ensuite « Avez-vous appuyé sur Envoyer ? »: tant que le client n'a pas dit oui, la commande reste « Pas encore envoyée » et peut être renvoyée.
5. **Mes commandes**: historique et « Commander à nouveau ».

## ⚠️ À remplacer par VOS vraies informations
Tout est dans le code, en clair, avec des **exemples fictifs**:
- `src/domain/catalog.ts`: vos huiles (nom, région, variété, intensité 1-5, acidité, récolte, **prix au litre**), les conditionnements (supplément par litre), et l'**amlou et le miel** (`TREATS`: nom, région, description, **prix au kilo**; vendus en pots de 250 g, 500 g ou 1 kg). L'amlou et le miel ne comptent pas dans les litres et n'ont pas la remise volume, mais leur montant compte pour la livraison offerte.
- `assets/photos/`: les photos des catégories (`oil.jpg`, `amlou.jpg`, `honey.jpg`). ⚠️ Ce sont des illustrations PROVISOIRES: remplacez-les par vos vraies photos (même nom, paysage 4:3, JPEG, moins de 300 Ko). Pour une photo propre à un produit, ajoutez-la dans `src/components/photos.ts` (`PRODUCT_PHOTOS`).
- `src/domain/delivery.ts`: villes desservies, **frais de livraison**, délai minimal.
- `src/domain/delivery.ts` aussi: heure limite (`CUTOFF_HOUR`, 16 h), jour de repos (`CLOSED_WEEKDAYS`, dimanche), jours fériés fixes, et `CLOSED_DAYS` pour les **fêtes religieuses et vos congés, à compléter chaque année**.
- `src/domain/pricing.ts`: paliers de remise, seuil de livraison offerte (`FREE_DELIVERY_FROM`), plafond par commande.
- `src/config/shop.ts`: nom de la boutique, **qui vend** (`SELLER_NAME`, affiché dans Réglages), langue du message envoyé au vendeur.
- **Numéro WhatsApp du vendeur**: jamais écrit dans le code. Il vient du secret GitHub `ZITOUN_SELLER_WHATSAPP` (chiffres seulement, avec l'indicatif, ex. `212612345678`) au moment de la construction. Sans lui, l'application le dit clairement au client.
- Textes: `src/i18n/locales/fr.ts`, `ar.ts` et `en.ts` (l'arabe et l'anglais sont à faire relire par une personne dont c'est la langue).

## Essayer dans le navigateur (lien)
Le workflow **Zitoun site web** publie une version de **démonstration** sur GitHub Pages: `https://faridchakour5-ux.github.io/test/`. À activer une seule fois: GitHub → Settings → Pages → Source = « GitHub Actions ». Ensuite, chaque modification de `zitoun/` met le site à jour. **Installable comme une application (PWA)**: sur Chrome (Android ou ordinateur), le bouton « Installer l'application » de l'accueil (ou les 3 points → « Installer l'application ») ajoute Zitoun à l'écran d'accueil, en plein écran, avec son icône, et il s'ouvre même sans réseau après une première visite. Sur iPhone: Safari → Partager → « Sur l'écran d'accueil ». En démonstration, une pastille « Démo » s'affiche et la commande s'arrête au message qui serait envoyé au vendeur (rien n'est envoyé). Un dépôt n'a qu'UN site Pages: publier la politique de confidentialité de Kalam le remplacerait (et inversement).

`public/apercu.jpg` est l'image montrée quand le lien est partagé; son adresse complète est dans `public/index.html` (à changer si le site déménage).

## Essayer sur un téléphone
Dans Cloud Shell: `bash ~/test/zitoun/scripts/buildApk.sh 212612345678` (votre numéro WhatsApp). Le script construit un **APK d'essai** (15 à 20 minutes) et propose le téléchargement. Sur le téléphone: ouvrir le fichier, autoriser « Installer des applications inconnues » pour le navigateur ou le gestionnaire de fichiers. Cet APK sert à essayer, **pas** à publier.

## Vérifier avant de pousser (dans `zitoun/`)
`npx tsc --noEmit && npx eslint . && npx jest` — ajouter `npx jest --randomize --seed=N` pour vérifier que les tests ne dépendent pas de l'ordre.

## Identifiant Android
Par défaut `com.faridchakour.zitoun` (`app.json`). Réglable sans modifier de fichier avec la variable `ZITOUN_APP_ID`. Il devient **définitif** au premier envoi sur Google Play.

## Le fichier .aab (Google Play)
Dans Cloud Shell: `bash ~/test/zitoun/scripts/buildAab.sh 1` (le numéro est la version: 1 la première fois, puis 2, 3…). Le script lance le workflow **Zitoun .aab**, attend la fin (15 à 20 minutes) et propose le fichier en téléchargement. Il est signé avec votre clé d'envoi: celle de Kalam sert aussi pour Zitoun (secrets `KALAM_KEYSTORE_*`), sauf si vous créez des secrets `ZITOUN_KEYSTORE_*`. Secrets facultatifs: `ZITOUN_APP_ID` (sinon `com.faridchakour.zitoun`) et `ZITOUN_SELLER_WHATSAPP`. ⚠️ Le numéro WhatsApp, les huiles et les prix sont **intégrés au fichier à la construction**: reconstruisez-le après chaque changement.
Le tout premier envoi se fait à la main dans la Play Console (Créer une application « Zitoun » → Test interne → Importer le .aab). Les suivants peuvent partir par le workflow avec « publish » coché, une fois le compte de service `play-publisher` autorisé sur l'application Zitoun.

La clé d'envoi est protégée: une première machine construit le fichier sans jamais la voir, une seconde le signe sans installer aucun outil (`scripts/signAab.sh`). « signer » décoché = seulement vérifier que la construction marche.

## Sécurité au quotidien
- Validation en deux étapes sur GitHub, Google et WhatsApp: qui prend ces comptes peut détourner les commandes.
- Le client peut modifier le message (et le total) avant de l'envoyer: comparer avec vos prix et confirmer par message ou appel **avant** de livrer.
- L'APK d'essai est signé avec une clé publique: ne jamais le donner aux clients.
- `.github/dependabot.yml` propose les correctifs de sécurité des bibliothèques (les autres versions sont imposées par Expo). Il faut activer « Dependabot alerts » et « Dependabot security updates » (GitHub > Settings > Advanced Security).

## Pour publier sur Google Play (plus tard)
Même chaîne que Kalam (voir `PUBLISHING.md` à la racine): clé d'envoi, workflow, première version à envoyer à la main. Avant la production: politique de confidentialité (l'application ne collecte rien, mais le message WhatsApp contient les informations de livraison du client) et déclaration « Sécurité des données ».
