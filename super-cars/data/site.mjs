/* Coordonnées et réglages de SUPER CARS.
 * Tout ce qui est vide ('') est simplement masqué sur le site. */
export const site = {
  nom: 'SUPER CARS',
  proprietaire: 'YOUSEF RESLAN',

  // Format international, chiffres uniquement. Exemple : '2250700000000'.
  // Dès qu'il est renseigné, tous les boutons WhatsApp apparaissent.
  whatsapp: process.env.SC_WHATSAPP ?? '2250709196196',
  // Format affiché. Exemple : '+225 07 00 00 00 00'.
  telephone: process.env.SC_TELEPHONE ?? '+225 07 09 19 61 96',

  email: 'rizo20102009@gmail.com',
  adresse: ['LOCATEC CI, Rue Louis Lumière', 'Abidjan, Côte d’Ivoire'],
  carteRecherche: 'LOCATEC CI, Rue Louis Lumière, Abidjan, Côte d’Ivoire',

  // Adresse complète de la page Facebook, si elle doit figurer sur le site.
  facebook: '',

  // Domaine final, sans barre à la fin. Exemple : 'https://supercars.ci'.
  // Active les adresses canoniques, le plan du site et l'aperçu de partage.
  baseUrl: process.env.SC_BASE_URL ?? 'https://supercars-reslan.netlify.app',

  // Langues générées. La première est la langue principale.
  // Pour ajouter l'anglais : copier i18n/fr.mjs en i18n/en.mjs, traduire, puis ['fr', 'en'].
  langues: ['fr'],
};
