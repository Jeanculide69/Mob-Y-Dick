# Les Cartes de Marc — Application Android

Appli Capacitor construite à partir des pages `/oracle` du site (même code, même serveur Supabase).

- **Identifiant** : `com.jc69prod.cartesdemarc`
- **Nom affiché** : Les Cartes de Marc
- **Contact** : jc69prod@gmail.com
- **Confidentialité** : https://mob-y-dick.vercel.app/oracle/confidentialite

## Construire

```powershell
# Java 21 obligatoire (Capacitor 9)
$env:JAVA_HOME = "C:\Program Files\Microsoft\jdk-21.0.13.103-hotspot"
npm run app:apk      # APK de test  → android/app/build/outputs/apk/debug/app-debug.apk
npm run app:bundle   # AAB Google Play → android/app/build/outputs/bundle/release/app-release.aab
```

Pour chaque nouvelle version publiée : augmenter `versionCode` (et `versionName`) dans `android/app/build.gradle`.

## Clé de signature (à sauvegarder !)

- Fichier : `android/oracle-selene-upload.jks` (+ mots de passe dans `android/keystore.properties`)
- **Jamais dans git** (exclus par `.gitignore`). Copier ces 2 fichiers dans un endroit sûr (clé USB, coffre-fort de mots de passe).
- C'est une *clé d'importation* : avec la signature d'applications Google Play, Google garde la vraie clé.
  En cas de perte, la clé d'importation peut être réinitialisée via le support Play Console.

## AdMob (fait le 10/12/2026)

- Appli AdMob « Les Cartes de Marc » : `ca-app-pub-6244816354585064~5267314019` (dans `android/gradle.properties`)
- Bloc **Avec récompense** « Lecture de Marc (video) » : `ca-app-pub-6244816354585064/2968453738`
  - récompense : 1 « Lecture »
  - vérification côté serveur : `https://jmklarbngqkwakogmsec.supabase.co/functions/v1/oracle-admob-ssv` (validée par Google)
- Bloc **Bannière** « Accueil (banniere) » : `ca-app-pub-6244816354585064/7238871231`
- Formulaire de consentement RGPD : le message déjà configuré sur le compte AdMob s'applique aussi à cette appli.
- Testé le 10/12/2026 sur émulateur : vidéo → confirmation Google (SSV) → lecture débloquée.

Les identifiants sont dans `src/components/oracle/oracleNative.js`. Pour forcer les pubs de test :
`$env:VITE_ADMOB_TEST="1"; npm run app:apk`

⚠️ Ne jamais cliquer sur ses propres pubs réelles depuis son téléphone (risque de suspension du compte AdMob).
Pour tester sur ton téléphone : AdMob → Paramètres → Appareils de test → ajouter ton téléphone.
Après publication sur Google Play : AdMob → Applications → Les Cartes de Marc → Ajouter une plate-forme de téléchargement (relier la fiche Play) pour l'examen de l'appli.

## Fiche Google Play (à coller)

**Titre** (30 car. max) : `Les Cartes de Marc – Oracle`

**Description courte** (80 car. max) :
`Tirez vos cartes : carte du jour, croix des 5 tas et lecture qui répond vraiment.`

**Description complète** :

> Bienvenue sous la Lune. ☾
>
> Les Cartes de Marc est un jeu de 61 cartes original, illustré à l'or fin, entre Ciel et Terre. Posez votre question — ou gardez-la secrète — choisissez vos cartes, et laissez Marc vous répondre.
>
> ✦ LA CARTE DU JOUR — gratuite
> Chaque jour, une carte rien que pour vous et son message. Activez le rappel de 9 h pour ne jamais la manquer.
>
> ✦ LA CROIX DES 5 TAS
> Choisissez vous-même quinze cartes, rangées en cinq tas : Amour, Famille, Projets & travail, Argent… et Vous, au centre. Les tendances de chaque tas s'affichent tout de suite. Regardez une courte vidéo et recevez la lecture complète de Marc : la réponse à votre question, chaque tas carte par carte, le moment où cela arrivera et son conseil.
>
> ✦ OUI OU MÉDITE — gratuit
> Une question fermée, une carte, une réponse immédiate.
>
> ✦ MON JOURNAL
> Retrouvez toutes vos lectures et voyez ce que la vie en a fait. Votre journal reste sur votre téléphone.
>
> ✦ UNE AMBIANCE
> Cartes animées, ciel étoilé, phase réelle de la Lune et musique d'ambiance douce (désactivable).
>
> Sans compte, sans inscription : nous ne conservons ni vos questions ni vos tirages.
>
> Les Cartes de Marc est un divertissement. Les tirages ne remplacent pas l'avis d'un professionnel.

**Catégorie** : Divertissement (ou Style de vie) · **Contient des annonces** : Oui · **Achats intégrés** : Oui (produit consommable `lecture_marc` à 0,99 €)

**Public cible** : 18 ans et plus (pas destinée aux enfants).

**Questionnaire de classification** : pas de violence, pas de contenu sexuel, pas de langage grossier, pas de jeux d'argent ; contenu généré par IA (lecture) → répondre « Oui, l'appli génère du contenu » si la question est posée, avec modération par règles (pas de prédiction de mort, maladie…).

**Sécurité des données** (à déclarer) :
- Données collectées : **Identifiant de l'appareil / publicitaire** (par le SDK Google Mobile Ads) → finalité Publicité, partagé avec Google.
- **Messages ou autre contenu généré par l'utilisateur** : la question est transmise pour rédiger la lecture, **non conservée** (traitement éphémère) → déclarer « collectée », « traitée de façon éphémère », finalité Fonctionnalités de l'appli.
- Données chiffrées en transit : Oui. Possibilité de demander la suppression : rien n'est conservé (lien vers la politique).
- Pas de compte, pas de localisation, pas de contacts, pas de données financières dans l'appli.

**Visuels** :
- Icône 512×512 : `app/resources/play-icon-512.png`
- Image de présentation 1024×500 : `app/resources/play-feature-1024x500.png`
- Captures d'écran téléphone recadrées (`< 2:1`) : `app/resources/screenshots-play/` (`1-accueil.png`, `2-jour.png`, `3-croix.png`, `4-lecture.png`)

## Achats intégrés Google Play (0,99 € sans pub)

- Plugin natif Capacitor : `android/app/src/main/java/com/jc69prod/cartesdemarc/PlayBillingPlugin.java` (Google Play Billing Library `7.1.1`)
- Identifiant du produit consommable dans Google Play Console (Monétiser avec Play → Produits ponctuels) : **`lecture_marc`** (`0,99 €`)
- Déblocage serveur + anti-rejeu : `supabase/functions/oracle-reading/index.ts` (`action: 'unlock-play'`, vérifie en plus via Google Play Developer API si le secret `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` est défini dans Supabase).

## Prochaines étapes possibles

- **Achat intégré « Lecture sans pub »** via Google Play Billing (Stripe interdit dans l'appli pour du contenu numérique ; commission Google 15 %). Nécessite un produit dans la Play Console et une vérification serveur des achats.
- iPhone (Capacitor iOS) : nécessite un Mac et un compte Apple Developer (99 $/an).
