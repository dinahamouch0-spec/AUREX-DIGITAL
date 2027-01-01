# SUPER CARS by YOUSEF RESLAN

Site du showroom, en français, statique et sans base de données.

```
npm install
npm run dev     # http://localhost:4321
npm test        # construit le site et vérifie liens, images et fiches
```

| Pour modifier… | Ouvrir |
|---|---|
| WhatsApp, téléphone, e-mail, adresse, domaine | `data/site.mjs` |
| Les véhicules (prix, année, description…) | `data/vehicules.mjs` |
| Les photos | `photos/<slug>/01.jpg, 02.jpg…` (la première est la principale) |
| Les textes du site | `i18n/fr.mjs` |
| Le numéro et l'e-mail qui reçoivent les commandes | `data/site.mjs` |
| Le design | `src/style.css`, `src/templates.mjs` |

**Ajouter un véhicule** : déposer les photos dans `photos/<slug>/`, copier une fiche dans
`data/vehicules.mjs`, lancer `npm run build`. Une information inconnue reste à `null`
et s'affiche « Sur demande ». **Vendu** : ajouter `vendu: true`.

**Ajouter une langue** : traduire `i18n/fr.mjs` en `i18n/en.mjs`, puis `langues: ['fr', 'en']`
dans `data/site.mjs`. Les pages anglaises sont créées dans `/en/`. Restent à faire : le sélecteur
de langue et la traduction des descriptions et équipements, écrits en français dans les fiches.

## Espace de gestion (`/gestion.html`)

Depuis un téléphone : changer un prix, marquer vendu, ajouter ou modifier un véhicule et ses photos, suivre les commandes du panier.
Les changements sont visibles sur le site sans nouveau déploiement.

- Fonctionne uniquement si Netlify est **relié au dépôt GitHub** (pas avec un dossier déposé à la main, qui reste un site statique sans gestion).
- Réglages Netlify : branche de production, *Base directory* `super-cars`, variable `SC_ADMIN_PASSWORD` (10 caractères minimum), puis redéployer.
  Changer ce mot de passe déconnecte tous les appareils. Ne jamais l'écrire dans le dépôt.
- `netlify/functions/` : pages, connexion, gestion, commandes, photos. Données dans Netlify Blobs (`stock`, `photos`, `commandes`).
- Une fiche modifiée dans l'espace de gestion l'emporte, champ par champ, sur `data/vehicules.mjs`.
- En local : `npm run build && SC_ADMIN_PASSWORD=essai-local-123 node serve.mjs` (données dans `.donnees/`).

## Avant la mise en ligne

- [x] WhatsApp confirmé : +225 07 09 19 61 96
- [x] `baseUrl` : supercars-reslan.netlify.app (à changer si un domaine est acheté)
- [ ] Traiter les commentaires « À vérifier » de `data/vehicules.mjs`

Netlify : choisir `super-cars` comme *Base directory*. Le panier et le formulaire préparent un message
WhatsApp ou e-mail dans l'application du visiteur ; aucune donnée client n'est stockée par le site, et aucun paiement n'est encaissé en ligne.
