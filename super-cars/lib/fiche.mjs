/* Règles d'une fiche véhicule, communes à la construction du site et à l'espace de gestion. */
export const reserves = ['index', 'vehicules', 'services', 'a-propos', 'contact', 'panier', '404', 'gestion', 'api', 'sitemap', 'robots'];
const nombres = { prix: [100000, 5e9], km: [0, 2e6], annee: [1950, 2100], places: [1, 80] };
const textes = { marque: 40, modele: 60, version: 60, carburant: 30, boite: 30, moteur: 60, traction: 60, couleur: 60, resume: 160, description: 1500 };

/** Renvoie un message d'erreur en français, ou null. */
export function erreurFiche(v) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(v.slug ?? '') || reserves.includes(v.slug)) return `Identifiant invalide : « ${v.slug} » (minuscules, chiffres et tirets)`;
  if (!v.marque) return 'Indiquez la marque.';
  if (!v.modele) return 'Indiquez le modèle.';
  for (const [k, [min, max]] of Object.entries(nombres)) {
    if (v[k] == null) continue;
    if (typeof v[k] !== 'number' || !Number.isInteger(v[k])) return `« ${k} » doit être un nombre entier sans espace, ou null`;
    if (v[k] < min || v[k] > max) return k === 'prix' ? 'Ce prix semble incorrect. Écrivez-le en entier, par exemple 12 000 000.' : `« ${k} » semble incorrect : ${v[k]}`;
  }
  if (v.etat != null && !['neuf', 'occasion'].includes(v.etat)) return "L'état doit être « neuf », « occasion » ou vide.";
  if (v.cadrage != null && !/^\d{1,3}(\.\d+)?% \d{1,3}(\.\d+)?%$/.test(v.cadrage)) return 'Cadrage invalide.';
  return null;
}

/** Ne garde que les champs connus, au bon type. Tout ce qui vient du navigateur passe ici. */
export function nettoyer(x) {
  const v = {};
  for (const [k, max] of Object.entries(textes)) if (k in x) v[k] = typeof x[k] === 'string' && x[k].trim() ? x[k].trim().slice(0, max) : null;
  for (const k of Object.keys(nombres)) if (k in x) v[k] = x[k] === null || x[k] === '' ? null : Number(x[k]);
  if ('etat' in x) v.etat = x.etat || null;
  if ('une' in x) v.une = Number.isInteger(x.une) && x.une > 0 ? Math.min(x.une, 999) : null;
  if ('vendu' in x) v.vendu = x.vendu === true;
  if ('equipements' in x) v.equipements = (Array.isArray(x.equipements) ? x.equipements : []).filter((e) => typeof e === 'string' && e.trim()).map((e) => e.trim().slice(0, 80)).slice(0, 40);
  return v;
}
export const slugifier = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');
