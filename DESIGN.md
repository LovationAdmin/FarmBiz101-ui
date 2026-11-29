# Design

Direction : **les pagnes du marché, en 3D**. Des champs de couleur saturés (maïs, terre, ciel, corail, indigo, feuille) sur un fond toile chaud ; la signature est un bandeau en **vraie photo de pagne** (kente ashanti et ewe, bogolan, adinkra, couvertures peules), différent selon l'écran, et sur l'accueil un pagne par jour ou celui choisi dans « Ma ferme ». Les choix se font sur des **dessins 3D** (Fluent Emoji 3D, Microsoft, MIT) posés sur des disques clairs : on comprend sans lire. Police Bricolage Grotesque (embarquée, hors ligne), en gras. Une idée par écran.

## Couleurs (`src/index.css`, tokens RGB sur `:root`)

Thème clair uniquement : l'app sert dehors, en plein soleil.

| Rôle | Tokens | Usage |
|---|---|---|
| Fond, cartes | `bg` toile #FBF7EE, `surface` blanc, `sunken` | Cartes blanches arrondies 24 px, ombre douce |
| Texte | `ink` indigo-noir #1B1B3A, `muted`, `faint` | |
| Marque / gagné | `brand`, `income` #277A35, `brand-2` #2E8B3D | Bouton principal, tout ce qui entre |
| Dépensé | `expense` #C23B22 | Tout ce qui sort |
| Attention | `marigold` #F2A81D (contours, étapes), `harvest` (texte), `harvest-soft` | Pas encore payé, stock bas, alertes |
| Chrome | `night` #1B1B3A, `indigo` #23307A | Navigation du bas, onglet actif, puce choisie |
| Tissu | `maize`, `earth`, `sky`, `coral`, `indigo`, `brand-2` (`SWATCHES` dans `lib/categories.ts`) | Une couleur par case dans les grilles de choix, voisines toujours différentes ; texte foncé sur maïs, blanc ailleurs |

## Images

- **Dessins 3D** : `public/pictos/<nom>.webp` (96 px, ~2,5 Ko, 104 fichiers, 262 Ko), précachés par le service worker. `npm run pictos` (`scripts/pictos3d.py`) télécharge ceux listés dans `src/lib/pictos.ts`. Composant `Picto` (`<img>`).
- **Pagnes** : photos libres de Wikimedia Commons recadrées en 600 × 400 WebP (`public/pagnes`, 330 Ko, précachées), crédits dans `public/pagnes/CREDITS.md` et en bas de « Ma ferme ». Classes `.pagne-<id>`, liste dans `lib/pagne.ts` ; `.pagne-strip` (20 px) en haut de chaque écran. Pas de dessin de motif : uniquement des photos.
- Logo d'origine, posé sur une pastille toile au-dessus du motif.

## Typographie

Bricolage Grotesque Variable (`@fontsource-variable`, sous-ensemble latin 41 Ko, précaché). Titres 800, libellés 700, texte 400–500. Montants `.num` en 800, chiffres tabulaires. Champs en 16 px minimum.

## Composants

- `.swatch` : case de couleur du tissu, dessin 3D sur `.disc` clair, libellé gras ; anneau `night` quand elle est choisie. Pour les deux grandes actions de l'accueil et les catégories.
- `.tile` : carte blanche avec dessin 3D, anneau vert quand elle est choisie (paiement, unités, productions, réglages).
- `.chip` : pastille blanche, `night` quand elle est choisie.
- `.list`, `.card` : blanc, rayon 24 px, ombre douce, sans bordure.
- `TxRow` : dessin 3D sur disque vert ou rouge pâle avec pastille + / −.
- `BottomNav` : barre `night`, onglet actif en marigold.
- `ScreenHeader` : bandeau photo de pagne (`motif`), flèche, titre 800.

## Écrans

- **Mise en place** (`/setup`, juste après l'inscription, reprise depuis la carte marigold de l'accueil tant qu'elle n'est pas finie) : une question par écran, chacune passable, barre de progression marigold : lieu (village + position GPS) → réserves (récoltes, œufs, lait) → animaux → semences et intrants (dessins à toucher, puis « Combien ? » avec −/+) → saison en cours (devient un projet : nom, depuis quand, surface, récolte prévue) → équipe → « Votre ferme est prête ». Les étapes suivent les productions choisies.

- **Accueil** : photo de pagne pleine largeur, carte « Il vous reste » posée dessus, deux grandes cases (vert « J'ai gagné », rouge « J'ai dépensé »), « Dire ou coller un SMS », une seule alerte encadrée, 3 dernières opérations.
- **Saisie** en 3 étapes : *Pour quoi ?* (grille 2 colonnes de cases tissu), *Combien ?* (gros montant), *Vérifier* (date, paiement, échéancier encadré marigold, le reste replié).
- **Historique** : carte du mois, onglets en pilule, liste par jour.
- **Projets** (onglet) : une carte par saison (dessin de la production, étape, frise d'avancement, dépensé sur budget, prochaine tâche, en rouge si en retard) ; lien « Mon équipe ». Fiche projet : étapes en 6 boutons dessinés (2 colonnes), l'argent du projet (gagné, dépensé, résultat, budget), tâches avec case ronde à cocher et envoi WhatsApp à la personne, tâches proposées en dessins, « Noter des journées de travail » qui crée les dépenses de main-d'œuvre, carte « Récolte attendue » (surface × rendement × prix, dernier prix de vente proposé, recette et résultat attendus, ce qui reste à vendre). L'argent d'un projet = les opérations de sa production entre ses dates.
- **Météo** : carte sur l'accueil (ciel du jour en dessin 3D, températures, pluie en mm en bleu ciel, 4 jours suivants, une alerte encadrée marigold) ; sans position, la carte propose de la donner en un geste. Écran « Météo de la ferme » : alertes à écouter, 9 jours. Alertes : pluie forte (reliée aux tâches traiter, engrais, semer, récolter), vent fort, forte chaleur pour les éleveurs, jours secs et chauds pour les cultures. Prévisions gardées sur le téléphone pour le hors ligne ; source MET Norway affichée.
- **Mon travail** (membre d'équipe avec accès) : bandeau pagne, « Bonjour Ibrahima », tâches à faire en grandes cartes avec un rond à cocher de 56 px, dessin, jour (en rouge si en retard), projet ; « Fait récemment » ; projets de la ferme avec leur étape. Le chef d'équipe a en plus « Toutes / Les miennes » et un bouton + pour donner une tâche. Jamais d'argent. Cochage hors ligne mis en file et envoyé au retour du réseau.
- **Mon équipe** : initiales sur pastille (ciel pour ouvrier, indigo pour chef d'équipe), paie par jour, appel et WhatsApp ; personne n'a besoin de l'application ; « Accès à l'application » (Oui / Non) permet à la personne de se connecter avec son numéro (indicatif ajouté d'après le pays de la ferme). **Stock**, **Ma ferme**, **Crédits** : listes blanches avec dessins 3D.

## États

- Synchronisation (`SyncBadge`) : point coloré et texte « À jour », « Hors ligne », « n à envoyer ».
- Erreurs : bandeau rouge pâle avec la cause et quoi faire, dans la langue choisie.
- Notifications (Sonner) en haut, 2 s, courtes.

## Mobile

`viewport-fit=cover`, `interactive-widget=resizes-content`, `100dvh`, `env(safe-area-inset-*)`, `overscroll-behavior: none`, pas de surlignage au toucher, survol réservé aux pointeurs fins, `theme-color` du fond.
