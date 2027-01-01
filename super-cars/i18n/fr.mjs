/* Tous les textes du site en français. Pour une autre langue, copier ce fichier et traduire. */
const n = (x) => String(x).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
export default {
  code: 'fr', locale: 'fr_CI',
  prix: (p) => `${n(p)}\u00a0FCFA`,
  km: (k) => `${n(k)}\u00a0km`,
  nbVehicules: (k) => `${k} véhicule${k > 1 ? 's' : ''}`,

  nav: { accueil: 'Accueil', vehicules: 'Véhicules', services: 'Services', apropos: 'À propos', contact: 'Contact', menu: 'Menu', fermer: 'Fermer', evitement: 'Aller au contenu', principale: 'Navigation principale' },

  cta: { voir: 'Voir nos véhicules', contact: 'Nous contacter', infos: 'Demander des informations', details: 'Découvrir', whatsapp: 'Écrire sur WhatsApp', tout: 'Tout le showroom', itineraire: 'Itinéraire', appeler: 'Appeler' },

  panier: {
    titre: 'Mon panier | SUPER CARS Abidjan', meta: 'Les véhicules que vous avez choisis, et votre commande auprès de SUPER CARS à Abidjan.',
    nav: 'Panier', h1: 'Mon panier', ajouter: 'Ajouter au panier', ajoute: 'Dans le panier', retirer: 'Retirer', voir: 'Voir le panier', confirme: 'ajouté au panier.',
    vide: 'Votre panier est vide.', videTexte: 'Choisissez un ou plusieurs véhicules au showroom : ils vous attendront ici.',
    resume: 'Votre commande', total: 'Total', enPlus: (k) => `+ ${k} véhicule${k > 1 ? 's' : ''} au prix sur demande`, continuer: 'Ajouter un autre véhicule',
    formTitre: 'Vos coordonnées', ville: 'Ville', souhait: 'Vous souhaitez', souhaits: ['Acheter', 'Venir voir avant d’acheter', 'Recevoir une offre de prix'], message: 'Précisions',
    whatsapp: 'Commander sur WhatsApp', email: 'Commander par e-mail', reference: 'Commande',
    note: 'Aucun paiement n’est demandé en ligne. Votre commande devient ferme après confirmation de la disponibilité et du prix par SUPER CARS. Vos coordonnées servent uniquement à la traiter.',
    ouvert: 'Votre commande est prête dans votre application de messagerie. Il ne reste qu’à l’envoyer.',
    etapesTitre: 'Commander, simplement.', etapes: [['Choisissez', 'Ajoutez au panier le ou les véhicules qui vous plaisent.'], ['Envoyez', 'Transmettez votre commande par WhatsApp ou par e-mail, en un geste.'], ['Confirmez', 'Nous vérifions avec vous la disponibilité, le prix et le rendez-vous au showroom.']],
  },

  etat: { neuf: 'Neuf', occasion: 'Occasion' },
  champs: { etat: 'État', marque: 'Marque', modele: 'Modèle', version: 'Version', annee: 'Année', km: 'Kilométrage', carburant: 'Carburant', boite: 'Boîte', boiteLong: 'Boîte de vitesses', moteur: 'Moteur', traction: 'Transmission', places: 'Places', couleur: 'Couleur', prix: 'Prix' },
  surDemande: 'Sur demande', prixSurDemande: 'Prix sur demande',

  accueil: {
    titre: 'SUPER CARS by YOUSEF RESLAN | Véhicules neufs et d’occasion à Abidjan',
    meta: 'Découvrez une sélection de véhicules neufs et d’occasion à Abidjan : Toyota, Lexus, Nissan, Hyundai, Ford, Mitsubishi et d’autres grandes marques.',
    h1: 'L’excellence automobile, au\u00a0service de votre passion.',
    sous: 'Découvrez une sélection exclusive de véhicules soigneusement choisis pour offrir performance, élégance et prestige.',
    uneTitre: 'À la une du showroom',
    uneTexte: 'Quelques pièces choisies parmi notre sélection du moment.',
    introTitre: 'Une maison, une signature, une exigence.',
    intro: ['Derrière SUPER CARS, il y a un homme : Yousef Reslan. Et une conviction simple : on n’achète pas une voiture à un inconnu.', 'Chaque véhicule présenté est choisi pour son allure, son agrément et ce qu’il apporte à celui qui le conduira. Le reste est affaire de conseil, de transparence et de parole tenue.'],
    introAlt: 'Intérieur cuir brun du Lexus GX 460',
    introLien: 'Découvrir la maison',
    marquesTitre: 'Par quelle marque commencer ?',
    servicesTitre: 'Plus qu’une vente, un accompagnement.',
    servicesLien: 'Tous nos services',
    visiteTitre: 'Votre prochaine voiture vous attend à Abidjan.',
    visiteTexte: 'Venez la voir, prendre place à bord, poser toutes vos questions.',
  },

  liste: {
    titre: 'Nos véhicules neufs et d’occasion à Abidjan | SUPER CARS',
    meta: 'Parcourez le showroom SUPER CARS : SUV, 4x4, pick-up, berlines et citadines, neufs et d’occasion, à Abidjan.',
    h1: 'Le showroom',
    texte: 'SUV d’exception, 4x4, pick-up, berlines : prenez le temps de choisir. Pour toute précision, nous vous répondons personnellement.',
    filtrer: 'Filtrer', toutes: 'Toutes', tous: 'Tous', rechercher: 'Rechercher', exemple: 'Prado, V6, 4x4…',
    tri: 'Trier par', triDefaut: 'Notre sélection', triPrixAsc: 'Prix croissant', triPrixDesc: 'Prix décroissant', triAnnee: 'Plus récents',
    prixOptions: [['0-15000000', 'Jusqu’à 15 millions'], ['15000000-25000000', '15 à 25 millions'], ['25000000-', 'Plus de 25 millions'], ['demande', 'Prix sur demande']],
    effacer: 'Effacer les filtres',
    vide: 'Aucun véhicule ne correspond à cette recherche.', videTexte: 'Élargissez vos critères, ou confiez-nous votre recherche : nous pouvons trouver le véhicule pour vous.', videCta: 'Confier ma recherche',
  },

  fiche: {
    titre: (v) => `${v} | SUPER CARS Abidjan`,
    retour: 'Retour au showroom', specs: 'Caractéristiques', equipements: 'Équipements', description: 'Présentation',
    precedent: 'Photo précédente', suivant: 'Photo suivante', agrandir: 'Agrandir la photo', galerie: 'Photos du véhicule', photo: (i, t) => `photo ${i} sur ${t}`,
    confirmation: 'Disponibilité, année et caractéristiques vous sont confirmées par notre équipe avant toute visite.',
    formTitre: 'Ce véhicule vous intéresse ?', formTexte: 'Laissez-nous vos coordonnées : nous revenons vers vous avec toutes les précisions utiles.',
    similaires: 'Dans le même esprit',
    message: (v) => `Bonjour, je suis intéressé(e) par le véhicule ${v} présenté sur votre site. Pouvez-vous m’en dire plus ?`,
  },

  services: {
    titre: 'Services : vente, recherche et conseil automobile | SUPER CARS',
    meta: 'Vente de véhicules neufs et d’occasion, recherche personnalisée, conseil et accompagnement à l’importation à Abidjan.',
    h1: 'Un interlocuteur, du premier regard à la remise des clés.',
    texte: 'Acheter une voiture est une décision importante. Notre rôle est de la rendre simple.',
    liste: [
      { t: 'Vente de véhicules', c: 'Neufs ou d’occasion, nos véhicules sont présentés avec leurs photos et leurs caractéristiques. Vous venez les voir, vous les examinez, vous décidez.', photo: ['toyota-prado-vxr-2020', 1] },
      { t: 'Recherche sur mesure', c: 'Vous avez un modèle précis en tête ? Décrivez-nous la marque, la finition et le budget souhaités. Nous cherchons pour vous et vous présentons les options qui le méritent.', photo: ['toyota-fj-cruiser-2008', 1] },
      { t: 'Conseil automobile', c: 'Usage, budget, entretien, revente : nous vous aidons à comparer et à choisir en connaissance de cause, même si la bonne réponse n’est pas la voiture la plus chère.', photo: ['lexus-gx-460', 4] },
      { t: 'Accompagnement à l’importation', c: 'Certains véhicules viennent de loin. Nous étudions avec vous la faisabilité de votre projet d’importation et vous en expliquons chaque étape.', photo: ['nissan-x-terra-titanium-2024', 3] },
      { t: 'Assistance client privilégiée', c: 'Un échange direct, des réponses claires et un suivi attentif, avant comme après votre achat.', photo: ['toyota-4runner-limited-2021', 5] },
    ],
    finTitre: 'Parlez-nous de la voiture que vous cherchez.',
  },

  apropos: {
    titre: 'À propos de SUPER CARS et de Yousef Reslan | Abidjan',
    meta: 'SUPER CARS, la maison automobile de Yousef Reslan à Abidjan : sélection, confiance et satisfaction du client.',
    h1: 'La confiance se gagne avant la vente.',
    chapeau: 'SUPER CARS est la maison automobile de Yousef Reslan, à Abidjan.',
    texte: ['Nous sélectionnons et vendons des véhicules neufs et d’occasion pour des conducteurs exigeants : particuliers, familles, entreprises.', 'Du SUV de prestige au pick-up de travail, notre sélection reste volontairement choisie. Nous préférons présenter moins, mais présenter mieux.'],
    photoAlt: 'Toyota FJ Cruiser préparé, présenté au showroom',
    valeursTitre: 'Ce que nous vous devons',
    valeurs: [['La confiance', 'Des informations honnêtes, et un simple « nous vérifions » lorsqu’un détail reste à confirmer.'], ['La qualité', 'Un regard attentif sur la présentation, l’équipement et l’état de chaque véhicule.'], ['La sélection', 'Des modèles retenus pour leur caractère, leur confort et leur pertinence sur nos routes.'], ['Votre satisfaction', 'Une relation directe, courtoise et durable. Un client heureux est notre meilleure recommandation.']],
    proprietaireTitre: 'Yousef Reslan', proprietaireRole: 'Propriétaire de SUPER CARS',
    proprietaire: 'Il a donné son nom à la maison, et ce n’est pas un hasard : c’est une façon de s’engager. Yousef Reslan vous reçoit, vous écoute et vous accompagne dans votre choix.',
  },

  contact: {
    titre: 'Contact et itinéraire | SUPER CARS Abidjan',
    meta: 'Contactez SUPER CARS à Abidjan, rue Louis Lumière. Demandez un renseignement, une visite ou une recherche de véhicule.',
    h1: 'Parlons de votre prochaine voiture.', texte: 'Une question, une visite, une recherche particulière ? Écrivez-nous, nous vous répondons personnellement.',
    telephone: 'Téléphone', whatsapp: 'WhatsApp', email: 'E-mail', adresse: 'Adresse', horaires: 'Horaires', horairesTexte: 'Ouvert 24h/24, 7j/7', facebook: 'Facebook',
    carteTitre: 'Nous trouver', carteBouton: 'Afficher la carte', carteNote: 'La carte est fournie par Google Maps.', carteNom: 'Carte Google Maps : SUPER CARS, rue Louis Lumière, Abidjan',
  },

  form: {
    titre: 'Votre demande', nom: 'Nom et prénom', telephone: 'Téléphone', email: 'E-mail', facultatif: '(facultatif)', vehicule: 'Véhicule concerné', aucun: 'Demande générale', recherche: 'Recherche d’un véhicule', message: 'Votre message',
    envoyerWhatsapp: 'Envoyer par WhatsApp', envoyerEmail: 'Envoyer par e-mail',
    erreurNom: 'Indiquez votre nom.', erreurTel: 'Indiquez un numéro de téléphone valide.', erreurEmail: 'Vérifiez l’adresse e-mail.', erreurMessage: 'Écrivez votre message.',
    ouvert: 'Votre demande est prête dans votre application de messagerie. Il ne reste qu’à l’envoyer.', rien: 'Rien ne s’est ouvert ?', copier: 'Copier le message', copie: 'Message copié. Envoyez-le à', note: 'Vos informations servent uniquement à répondre à votre demande.', objet: 'Demande d’information',
  },

  pied: { signature: 'Véhicules neufs et d’occasion, choisis avec exigence.', showroom: 'Showroom', maison: 'La maison', nousTrouver: 'Nous trouver', droits: 'Tous droits réservés.' },
  p404: { titre: 'Page introuvable | SUPER CARS', h1: 'Cette page a quitté le showroom.', texte: 'Le véhicule a peut-être trouvé son propriétaire. Les autres vous attendent.' },
};
