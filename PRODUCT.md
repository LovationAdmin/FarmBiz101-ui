# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

Application web installable (PWA) utilisée sur téléphone Android, publiable plus tard sur Google Play en Trusted Web Activity, comme Budget Famille.

## Stack

delegated : React + Vite (PWA, `vite-plugin-pwa`), données stockées sur le téléphone dans IndexedDB (Dexie) et synchronisées avec l'API Go + PostgreSQL (`FarmBiz101-api`). Choisi pour marcher hors connexion, rester léger sur les téléphones d'entrée de gamme et coûter peu (un seul serveur Go), sur le même socle que Budget Famille. L'app Expo (`FarmBiz`) sert de référence fonctionnelle, plus de base de code.

## Users

Agriculteurs et éleveurs d'Afrique, d'Asie et d'Amérique latine (confirmé) :

- ils ont un smartphone, souvent Android d'entrée de gamme, mais pas d'ordinateur ;
- ils ont un numéro de téléphone mais souvent pas d'adresse e-mail ;
- ils ont un réseau mobile intermittent, parfois absent au champ ;
- (supposé) ils notent aujourd'hui leurs ventes et dépenses de tête ou dans un cahier.

## Product Purpose

Savoir combien la ferme rapporte : noter en quelques secondes chaque vente et chaque dépense, et voir ce qu'il reste ce mois-ci. Réussir, c'est qu'un agriculteur ouvre l'app au marché ou au champ, sans réseau, note une vente en moins de 10 secondes, et sache à la fin du mois s'il a gagné ou perdu de l'argent, et sur quoi.

## Positioning

- Connexion par numéro de téléphone et code SMS, sans e-mail ni mot de passe.
- Fonctionne entièrement hors connexion ; tout part au retour du réseau, sans doublon.
- Le vocabulaire de la ferme (« J'ai gagné », « J'ai dépensé », « Il vous reste »), pas celui de la comptabilité.
- Multilingue et multidevise dès le départ.

## Operating Context

- Usage dehors, souvent en plein soleil, d'une main, parfois avec les mains sales.
- Réseau 2G/3G intermittent ; données mobiles chères : chaque kilo-octet compte.
- Saisie au moment de la vente (marché, bord de champ) ou le soir.
- SMS d'authentification envoyés par Termii (compte Lovation déjà utilisé par jabot), avec quota par numéro.

## Capabilities and Constraints

Lot 1 (en cours) : connexion par SMS, création de la ferme, saisie des gains et dépenses par catégorie, bilan du mois, historique par mois, profil et ferme, hors connexion.

Lots suivants, repris de la première app mobile Expo : projets de culture avec équipe, stock et produits, boutique partageable par lien pour les acheteurs sans compte, commandes, paiement mobile money (Wave, M-Pesa, Orange Money, MTN MoMo), messagerie, forum, prévision de récolte.

Langues : français, anglais, espagnol, portugais (swahili et arabe prévus dans la première app, non décidés ici). Devises : celles des pays ciblés (XOF, XAF, NGN, KES, GHS, INR, BRL, MXN…).

## Brand Commitments

- Nom : FarmBiz 101.
- Logo d'origine : mot « FarmBiz » en vert avec un épi de blé, « 101 » en noir (`FarmBiz/assets/logo.jpg`), utilisé tel quel.
- Couleurs d'origine : vert agriculture `#4CAF50`, jaune moisson `#FFC107`.
- Style moderne de la première app mobile Expo (Material, vert, cartes arrondies) : demandé explicitement. Pas d'ardoise ni de bâtons de comptage (essayés puis rejetés).
- Des dessins partout : une partie des utilisateurs ne lit pas (confirmé).

## Evidence on Hand

Aucun témoignage, chiffre d'usage ni partenaire réel. Ne pas en inventer.

## Product Principles

1. Une vente notée en moins de 10 secondes, d'une main.
2. Le réseau est un bonus : rien ne bloque sans lui, rien ne se perd.
3. Des dessins et des mots de la ferme avant des chiffres de comptable : l'écran se comprend sans savoir lire.
4. Léger : chaque écran doit s'ouvrir vite sur un téléphone à 100 €.
5. Chaque SMS coûte : la session dure, on ne redemande pas de code.

## Accessibility & Inclusion

- Lisible en plein soleil : contraste fort (AA minimum, viser AAA sur les montants).
- Cibles tactiles de 48 px minimum, actions principales en bas de l'écran.
- Une partie des utilisateurs est analphabète (confirmé) : chaque action, catégorie et rubrique a un dessin en couleur compréhensible sans lire, le libellé ne fait qu'aider ; les montants peuvent être lus à voix haute ; + vert et − rouge distinguent partout gain et dépense.
- Textes qui tiennent dans 4 langues (l'espagnol et le portugais sont plus longs que l'anglais).
