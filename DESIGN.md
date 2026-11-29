# Design

Direction : **le cahier de comptes de la ferme et le marché du matin**. Posé, direct, chaleureux. Fond papier chaud, vert du logo pour les actions, ambre de récolte pour ce qui attend. **Une idée par écran.** Les dessins en couleur (Fluent Emoji Flat) sont réservés aux **choix** — catégories, productions, moyens de paiement, produits — pour qu'un agriculteur qui ne lit pas choisisse à l'image ; partout ailleurs, des icônes au trait simples (lucide, 18 px, trait 1,75) dans la couleur du texte. Les montants peuvent être **lus à voix haute**.

Signature : le dessin avec sa pastille **+** verte ou **−** rouge (« J'ai gagné », « J'ai dépensé », chaque ligne d'opération).

## Couleurs (`src/index.css`, tokens RGB sur `:root`)

Thème clair uniquement : l'app sert dehors, en plein soleil. Pas de dégradé, pas d'ombre colorée.

| Rôle | Token | Usage |
|---|---|---|
| Fond, surfaces | `bg` papier chaud, `surface` blanc, `sunken` | Cartes blanches à filet `border-line/[0.08]`, rayon 16 px |
| Texte | `ink`, `muted`, `faint` | Trois rôles seulement |
| Marque | `brand`, `brand-soft` | Bouton principal, sélection, liens |
| Gagné / Dépensé | `income(-soft)`, `expense(-soft)` | Uniquement pour l'argent qui entre ou sort |
| Attention | `harvest(-soft)` | Pas encore payé, stock bas, hors ligne |

## Images

- **Dessins** : Fluent Emoji Flat (MIT), embarqués via `npm run pictos` → `src/lib/pictos.gen.ts`, composant `Picto`. Uniquement dans les tuiles de choix, les avatars de lignes et les deux grands boutons de l'accueil.
- Logo : mot-symbole d'origine (`src/assets/logo-farmbiz.webp`).

## Typographie

Police système. Poids 400 / 500, 600 pour les titres et montants (`.num`, chiffres tabulaires). Pas de majuscules espacées, pas de 800–900. Champs en 16 px minimum.

## Écrans

- **Accueil** : le mois, « Il vous reste » en grand (`MonthFigure`, une barre gagné / dépensé), deux grands boutons dessinés, un lien « Dire ou coller un SMS », **une seule** alerte à la fois (retards > commandes > on me doit > stock bas), les 3 dernières opérations.
- **Saisie** (`Entry`) en 3 étapes : *Pour quoi ?* (grille de dessins, un toucher passe à la suite) → *Combien ?* (gros montant, quantité × prix en option) → *Vérifier* (date, paiement, échéancier si « Pas encore payé », le reste replié sous « Plus de détails »). En modification, on arrive directement à l'étape 3.
- **Historique** : mois avec flèches et partage WhatsApp dans l'en-tête, `MonthFigure`, onglets Opérations / Par type / Par production.
- **Stock** : liste par type (dessin, nom, quantité, « Stock bas » en ambre) ; la boutique sur son propre écran `/shop`.
- **Ma ferme** : liste de réglages ; une rubrique s'ouvre à la fois.
- **Crédits** : liste par personne, barre de progression fine, « Versement reçu », « Payé », rappel par cloche.
- En-têtes secondaires : `ScreenHeader` (flèche, titre, une ou deux actions discrètes).

## États

- Synchronisation (`SyncBadge`) : point coloré et texte « À jour », « Hors ligne », « n à envoyer ».
- Erreurs : bandeau rouge pâle avec la cause et quoi faire, dans la langue choisie.
- Notifications (Sonner) en haut, 2 s, courtes.

## Mobile

`viewport-fit=cover`, `interactive-widget=resizes-content`, `100dvh`, `env(safe-area-inset-*)`, `overscroll-behavior: none`, pas de surlignage au toucher, survol réservé aux pointeurs fins, `theme-color` du fond.
