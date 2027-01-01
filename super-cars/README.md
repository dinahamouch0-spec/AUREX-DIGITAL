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

## Avant la mise en ligne

- [ ] Confirmer que le +225 07 09 19 61 96 est bien sur WhatsApp
- [ ] Renseigner `baseUrl` (adresses canoniques, plan du site, aperçu de partage)
- [ ] Traiter les commentaires « À vérifier » de `data/vehicules.mjs`

Netlify : choisir `super-cars` comme *Base directory*. Le panier et le formulaire préparent un message
WhatsApp ou e-mail dans l'application du visiteur ; aucune donnée client n'est stockée par le site, et aucun paiement n'est encaissé en ligne.
