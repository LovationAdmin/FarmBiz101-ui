# Design

Direction : **moderne, vert et en images**. L'application reprend le vert et l'esprit Material de la première app mobile (Expo) et le logo d'origine. Chaque action, catégorie et rubrique porte un **dessin en couleur**, pour qu'un agriculteur qui ne lit pas comprenne l'écran ; les gros montants peuvent être **lus à voix haute**.

## Couleurs (`src/index.css`, tokens RGB sur `:root`)

Thème clair uniquement : l'app sert dehors, en plein soleil.

| Rôle | Token | Valeur | Usage |
|---|---|---|---|
| Fond | `bg` | `#F4FAF1` | Vert très pâle, celui du fond du logo |
| Cartes | `surface` + ombre `shadow-card` | `#FFFFFF` | Tout bloc de contenu, rayon 20 px |
| Marque | `brand`, `brand-2`, `brand-soft` | `#2E7D32`, `#4CAF50`, `#E1F3DC` | Boutons principaux, sélection, carte « Il vous reste » (dégradé `.hero-gradient`) |
| Gagné | `income`, `income-soft` | `#27782D`, `#E1F3DC` | Tout ce qui entre |
| Dépensé | `expense`, `expense-soft` | `#C62828`, `#FDE9E7` | Tout ce qui sort (rouge Material, compris partout comme « argent qui part ») |
| Attention | `harvest`, `harvest-soft` | `#FFC107`, `#FFF4CF` | Hors ligne, opérations à envoyer, mode test, focus |
| Texte | `ink`, `muted`, `line`, `sunken` | | |

## Images

- **Dessins** : Fluent Emoji Flat (Microsoft, licence MIT), un style plat et coloré unique pour toute l'app. Seuls les dessins utilisés sont embarqués : `npm run pictos` régénère `src/lib/pictos.gen.ts` depuis la liste de `scripts/pictos.mjs`. Composant `components/Picto.tsx`.
- Chaque catégorie a son dessin (`lib/categories.ts`) : maïs pour la vente de récolte, vache, œuf, tracteur, poignée de main, sac d'argent ; pousse, seau d'engrais, coccinelle, foin, seringue, ouvrier, pompe à essence, outils, camion, goutte d'eau, terrain, billets qui s'envolent.
- « J'ai gagné » = sac d'argent avec un **+** vert ; « J'ai dépensé » = billets qui s'envolent avec un **−** rouge. Le même **+ / −** marque chaque ligne d'opération.
- Logo : le mot-symbole d'origine (`src/assets/logo-farmbiz.webp`, 14 Ko, détouré de `FarmBiz/assets/logo.jpg`). Icône d'app : l'épi du logo, dégradé vert sur fond vert pâle.
- Lucide reste seulement pour les flèches et la croix de fermeture.

## Typographie

Police système (Roboto sur Android) : rien à télécharger. Montants en gras 800, chiffres tabulaires (`.num`). Les gros montants prennent la taille qui les garde sur une ligne (`fitSize`, `lib/money.ts`). Champs en 16 px minimum.

## Composants

- **Carte « Il vous reste »** (accueil) : dégradé vert, mois, solde en grand, gagné / dépensé, bouton haut-parleur.
- **Deux grandes tuiles d'action** sous le solde, toujours visibles sans défiler.
- **Tuiles d'image** (`.tile`) : dessin de 42 à 46 px et libellé court, coche quand elles sont choisies ; pour les catégories et les productions (`ActivityPicker`).
- **Ligne d'opération** (`TxRow`) : dessin de la catégorie dans une pastille colorée avec + ou −, montant signé, sablier tant qu'elle n'est pas envoyée.
- **Boutons** `.btn-primary` (ombre verte), `.btn-ghost` ; 54 px minimum ; retour au toucher par `:active`.
- **Navigation du bas** : maison, calendrier, agriculteur ; l'onglet actif est en couleur sur une pastille verte, les autres atténués.
- **Écouter** (`SpeakButton`, `lib/speak.ts`) : lit le solde ou la saisie en cours dans la langue choisie (synthèse vocale du téléphone, masqué si absente).

- **Dites-le / SMS** : un aperçu en étiquettes dessinées (« J'ai compris ») de ce qui a été compris, à écouter, puis la saisie pré-remplie à vérifier ; jamais d'enregistrement sans ce contrôle.
- **Crédits** : carte jaune pâle sur l'accueil (on me doit / je dois), écran listant chaque personne avec un bouton « Payé ».
- **Code secret** : grand pavé numérique rond, quatre points ; montants floutés par le bouton œil / singe qui se cache les yeux.

- **Stock** : grille de cartes produit (grand dessin, quantité, valeur), anneau jaune quand le stock est bas ; fiche avec quatre grandes actions en dessins et l'historique daté ; ajout d'un produit en touchant son dessin.

## États

- Synchronisation : coche « À jour », nuage « Hors ligne », sablier « n à envoyer » (fond jaune pâle).
- Erreurs : bandeau rouge pâle avec la cause et quoi faire, dans la langue choisie.
- Notifications (Sonner) en haut, 2 s, courtes.

## Mobile

`viewport-fit=cover`, `interactive-widget=resizes-content`, `100dvh`, `env(safe-area-inset-*)`, `overscroll-behavior: none`, pas de surlignage au toucher, survol réservé aux pointeurs fins, `theme-color` du fond.
