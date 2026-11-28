# FarmBiz 101 — application

Application de gestion de ferme pour les agriculteurs d'Afrique, d'Asie et d'Amérique latine : on note chaque vente et chaque dépense en quelques secondes et on voit ce qu'il reste ce mois-ci. Elle s'installe depuis le navigateur (PWA) et **fonctionne sans réseau**.

- Connexion par numéro de téléphone et code SMS, sans e-mail ni mot de passe. Sur Android, le code se remplit tout seul (WebOTP).
- Les données vivent sur le téléphone (IndexedDB, Dexie) et partent vers l'API dès que le réseau revient, sans doublon.
- Français, anglais, espagnol, portugais ; la monnaie de chaque pays ciblé.
- Pensée pour ceux qui ne lisent pas : dessins en couleur partout, montants lus à voix haute.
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
  screens/      Login (téléphone + code), Onboarding, Home, Entry, History, Farm
  components/   Picto (dessins), TxRow, SyncBadge, SpeakButton, ActivityPicker, BottomNav, Logo, LangSelect
  lib/          api, db (Dexie), sync (envoi et réception), session, countries, categories, money, dates
  i18n/         fr, en, es, pt
```

### Hors connexion

Chaque opération reçoit son identifiant sur le téléphone et est marquée « à envoyer ». `lib/sync.ts` envoie les opérations en attente (`PUT`, qui crée ou met à jour), puis récupère le mois affiché ; une modification locale pas encore envoyée l'emporte toujours. La synchronisation se relance au retour du réseau, au retour dans l'app et toutes les minutes.
