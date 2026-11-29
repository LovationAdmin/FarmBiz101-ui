# FarmBiz 101 — application

Application de gestion de ferme pour les agriculteurs d'Afrique, d'Asie et d'Amérique latine : on note chaque vente et chaque dépense en quelques secondes et on voit ce qu'il reste ce mois-ci. Elle s'installe depuis le navigateur (PWA) et **fonctionne sans réseau**.

- Connexion par numéro de téléphone et code SMS, sans e-mail ni mot de passe. Sur Android, le code se remplit tout seul (WebOTP).
- Les données vivent sur le téléphone (IndexedDB, Dexie) et partent vers l'API dès que le réseau revient, sans doublon.
- Français, anglais, espagnol, portugais ; la monnaie de chaque pays ciblé.
- Pensée pour ceux qui ne lisent pas : dessins en couleur partout, aide vocale qui lit ce qu'on touche, montants lus à voix haute.
- **Dites-le** : une phrase dite au micro ou écrite (« J'ai vendu 5 sacs de maïs à Ade pour 25 000 ») devient une opération à vérifier (`lib/parse.ts`, 4 langues).
- **SMS mobile money** : un SMS Orange Money, Wave, M-Pesa, MTN, Airtel ou Moov partagé vers l'app (menu « Partager » d'Android) ou collé devient une opération (`lib/sms.ts`).
- Production (culture, élevage), quantité × prix, mode de paiement, personne, **ventes et achats à crédit** avec l'écran « Crédits » (on me doit / je dois, bouton « Payé »).
- **Stock** : récoltes, animaux et intrants en dessins ; Récolté / Vendu / Perdu (Mort) / Utilisé / Compté ; une vente depuis le stock remplit la saisie et ne peut pas dépasser ce qui reste ; alerte de stock bas ; tout marche hors connexion.
- **Boutique** : un lien public (`/b/:slug`) à envoyer sur WhatsApp ; l'acheteur, sans compte et dans sa langue, choisit les quantités (jamais plus que le stock) et commande ou écrit sur WhatsApp ; l'agriculteur est prévenu, accepte puis livre : la vente s'inscrit (payée ou à crédit) et le stock baisse.
- **Paiements sans contrat** : l'opérateur réel selon le pays (Wave, Orange Money, M-Pesa, MTN, Pix, Yape, Nequi, UPI, bKash, GCash… — `lib/payments.ts`) ; **paiement en plusieurs fois** (2 à 6 fois, chaque semaine ou mois, ou à la récolte), versements partiels, retards signalés, relance du client ; « Comment me payer » (numéro Wave, clé Pix, identifiant UPI…) affiché dans la boutique, avec lien de paiement direct pour UPI.
- Bénéfice par production dans l'historique, **bilan du mois à partager sur WhatsApp**.
- **Rappel du soir** par notification (heure au choix), **code secret** à 4 chiffres et montants masqués pour un téléphone partagé.
- Léger : polices système, 140 Ko de JavaScript compressé (dessins compris), tout est mis en cache à la première visite.

Produit : [PRODUCT.md](PRODUCT.md) · Design : [DESIGN.md](DESIGN.md) · API : [FarmBiz101-api](https://github.com/LovationAdmin/FarmBiz101-api)

## Démarrer

```bash
npm install
cp .env.example .env    # VITE_API_URL
npm run dev
```

Avec l'API en `SMS_DEV_MODE=true`, aucun SMS ne part : le code s'affiche à l'écran.

`npm run build` produit `dist/` (service worker inclus) ; `vercel.json` sert l'app en une seule page. `npm run icons` régénère les icônes depuis `public/favicon.svg` (Playwright) ; `npm run pictos` régénère les dessins embarqués.

## Organisation

```
src/
  screens/      Login, Onboarding, Home, Entry, History, Debts, Say, Sms, Stock, ProductForm, ProductDetail, Orders, PublicShop, Farm
  components/   Picto (dessins), TxRow, DraftPreview, SyncBadge, SpeakButton, VoiceChoice, PinPad, LockScreen, SecurityCards, ActivityPicker, BottomNav, Logo, LangSelect
  lib/          api, db (Dexie), sync, session, parse (phrases), sms (mobile money), stock (catalogue, calcul du stock), share, speak, lock, reminder, countries, categories, money, dates
  sw.ts         service worker : cache hors ligne et notifications
  i18n/         fr, en, es, pt
```

### Hors connexion

Chaque opération reçoit son identifiant sur le téléphone et est marquée « à envoyer ». `lib/sync.ts` envoie les opérations en attente (`PUT`, qui crée ou met à jour), puis récupère le mois affiché ; une modification locale pas encore envoyée l'emporte toujours. La synchronisation se relance au retour du réseau, au retour dans l'app et toutes les minutes.
