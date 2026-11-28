# Design

Monde visuel : **l'ardoise du marché**. Le bilan du mois se lit comme les prix sur l'ardoise d'un étal : un grand chiffre, à la craie, compris d'un coup d'œil. L'application refuse le tableau de bord de fintech (cartes, anneaux, gros chiffre-héros entouré de statistiques).

## Couleurs (`src/index.css`, tokens RGB sur `:root`, redéfinis en sombre)

| Rôle | Token | Clair | Usage |
|---|---|---|---|
| Ardoise | `board` | `#1D2E25` | Bandeau du haut de chaque écran : bilan, mois, nom de la ferme |
| Craie | `chalk`, `chalk-dim` | `#F4F2E8`, `#BECCC0` | Texte sur l'ardoise |
| Craie verte / terre cuite | `chalk-income`, `chalk-expense` | `#8CD698`, `#F4A384` | Montants et bâtons sur l'ardoise |
| Jaune moisson | `harvest` | `#FFC107` | Une seule chose : le mois en cours, l'attention (anneau de focus, état « à envoyer ») |
| Gagné | `income`, `income-soft` | `#1B6A30` | Tout ce qui est un gain, partout |
| Dépensé | `expense`, `expense-soft` | `#AC3C1A` | Tout ce qui est une dépense, partout |
| Marque | `brand`, `brand-soft` | `#2E7D32` | Actions neutres (Valider, Enregistrer le profil), onglet actif |
| Fond | `bg`, `surface`, `sunken`, `line`, `ink`, `muted` | `#F4F6EF`… | Zone de travail claire, lisible en plein soleil |

Une couleur veut toujours dire la même chose : vert = gagné, terre cuite = dépensé, jaune = maintenant ou à surveiller. Pas de troisième couleur d'accent.

## Typographie

- Mots : police système (`system-ui`, Roboto sur Android), aucun téléchargement.
- Chiffres : **Board Numerals** (Barlow Condensed 700, licence SIL OFL 1.1, 22 Ko, `src/assets/board-numerals.woff2`), classe `.num`, chiffres tabulaires. Réservée aux montants, numéros de téléphone et codes.
- Les grands montants de l'ardoise prennent la taille qui les garde sur une ligne (`fitSize` dans `src/lib/money.ts`) : 56 px au plus sur l'accueil, 40 px dans l'historique.
- Corps 16 px minimum dans les champs (pas de zoom iOS), 15–17 px pour le texte courant.

## Composants

- **Ardoise** (`components/Board.tsx`) : en-tête de chaque onglet, sous la barre d'état (`safe-top`).
- **Bâtons de comptage** (`components/Tally.tsx`) : la signature. Un trait de craie par opération du mois, regroupés par cinq (quatre traits et un en travers), verts ou terre cuite ; le dernier se trace à l'écran (420 ms, désactivé avec `prefers-reduced-motion`) ; les opérations pas encore envoyées sont en pointillés.
- **Ligne d'opération** (`components/TxRow.tsx`) : pastille d'icône colorée par le type, catégorie, note, montant signé ; contour pointillé et icône nuage barré tant qu'elle n'est pas envoyée.
- **Boutons** : `.btn-primary`, `.btn-ghost`, 52 px minimum (60 px pour « J'ai gagné / J'ai dépensé »), retour au toucher par `:active` (échelle 0,97, 100 ms).
- **Puces** : `.chip`, 44 px, `aria-pressed` pour l'état choisi.
- **Tuiles de catégorie** : grille de 3, 88 px de haut, icône Lucide et libellé ; choisie = bordure et fond de la couleur du type.
- **Saisie** : un écran entier pour une seule tâche (montant, pour quoi, quand, note), bouton d'enregistrement collé en bas.
- Icônes : Lucide uniquement, trait 2 (2,3–2,4 pour l'état actif). Pas d'emoji comme icône, sauf les drapeaux dans le choix du pays.

## États

- L'état de synchronisation se lit par la forme autant que par la couleur : coche « À jour », nuage barré « Hors ligne », pointillés jaunes « n à envoyer ».
- Erreurs : bandeau `expense-soft` avec la cause et quoi faire, dans la langue choisie (codes d'erreur de l'API traduits dans `src/lib/errors.ts`).
- Notifications (Sonner) en haut, 2 s, courtes, pour ne masquer ni le solde ni le bouton Enregistrer.

## Mobile

`viewport-fit=cover`, `interactive-widget=resizes-content`, `100dvh`, `env(safe-area-inset-*)`, `overscroll-behavior: none`, pas de surlignage au toucher, survol réservé aux pointeurs fins (`hoverOnlyWhenSupported`), `theme-color` par thème.
