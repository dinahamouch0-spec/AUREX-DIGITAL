/* Le stock SUPER CARS.
 *
 * AJOUTER UN VÉHICULE
 *  1. Créer un dossier photos/<slug>/ et y déposer les photos : 01.jpg, 02.jpg…
 *     (la première est la photo principale ; jpg, png ou webp).
 *  2. Copier une fiche ci-dessous, avec le même slug.
 *  3. Lancer : npm run build
 * RETIRER UN VÉHICULE : supprimer sa fiche (ou ajouter vendu: true pour le masquer).
 *
 * Une valeur null s'affiche « Sur demande ». Ne jamais deviner : laisser null.
 * prix en francs CFA, km en kilomètres, etat : 'neuf' | 'occasion' | null.
 * Les commentaires « À vérifier » ne sont jamais publiés.
 */
export const vehicules = [
  {
    // À vérifier : année, moteur, kilométrage, prix identique pour les deux couleurs.
    slug: 'toyota-rav4', marque: 'Toyota', modele: 'RAV4', version: 'AWD',
    annee: null, prix: 35000000, km: null, etat: null,
    carburant: null, boite: 'Automatique', traction: 'Transmission intégrale (AWD)', couleur: 'Noir ou blanc',
    une: 1, cadrage: '36% 50%',
    resume: 'Lignes affirmées, habitacle numérique et transmission intégrale.',
    description: 'Un SUV au dessin net, aussi à l’aise en ville que sur les longs trajets. À bord, l’instrumentation numérique, le grand écran tactile et les caméras à 360° rendent chaque manœuvre évidente. Disponible en noir ou en blanc.',
    equipements: ['Grand écran tactile', 'Instrumentation numérique', 'Caméras 360°', 'Démarrage par bouton', 'Siège conducteur électrique', 'Modes de conduite', 'Phares LED', 'Jantes alliage'],
  },
  {
    // À vérifier : année, kilométrage, nombre d'exemplaires (deux plaques différentes).
    slug: 'toyota-corolla', marque: 'Toyota', modele: 'Corolla', version: 'Berline',
    annee: null, prix: 16000000, km: null, etat: null,
    carburant: 'Essence', boite: 'Automatique', couleur: 'Blanc', cadrage: '40% 50%',
    resume: 'La berline de référence, sobre, confortable et élégante.',
    description: 'Une silhouette basse et équilibrée, un intérieur noir soigné et la sérénité d’un grand nom. La Corolla accompagne les journées professionnelles comme les trajets en famille, sans jamais en faire trop.',
    equipements: ['Écran tactile', 'Commandes au volant', 'Sellerie noire', 'Jantes alliage'],
  },
  {
    // À vérifier : moteur, kilométrage. Il manque des photos de l'intérieur et du profil.
    slug: 'toyota-frontlander-2026', marque: 'Toyota', modele: 'Frontlander', version: null,
    annee: 2026, prix: 20000000, km: null, etat: null,
    carburant: null, boite: null, couleur: 'Blanc', cadrage: '50% 50%',
    resume: 'Un SUV compact de dernière génération, blanc et contrasté.',
    description: 'Face avant effilée, bas de caisse contrasté, gabarit idéal pour la ville : le Frontlander 2026 apporte une présence résolument actuelle dans un format facile à vivre.',
    equipements: ['Signature lumineuse LED', 'Carrosserie blanche contrastée'],
  },
  {
    // À vérifier : année, moteur, kilométrage, toit ouvrant.
    slug: 'kia-kx1', marque: 'Kia', modele: 'KX1', version: null,
    annee: null, prix: 13000000, km: null, etat: null,
    carburant: 'Essence', boite: 'Automatique', couleur: 'Blanc, toit noir', cadrage: '48% 50%',
    resume: 'Un crossover citadin bicolore, vif et bien équipé.',
    description: 'Compact à l’extérieur, généreux à l’intérieur. Sa livrée blanche à toit noir et son poste de conduite moderne en font un compagnon urbain plein de caractère.',
    equipements: ['Écran tactile', 'Démarrage par bouton', 'Commandes au volant', 'Barres de toit', 'Jantes bicolores'],
  },
  {
    // À vérifier : kilométrage, 4x4, places, kit carrosserie de style Legender.
    slug: 'toyota-fortuner-gxr-2020', marque: 'Toyota', modele: 'Fortuner', version: 'GXR V6',
    annee: 2020, prix: null, km: null, etat: 'occasion',
    carburant: 'Essence', boite: 'Automatique', moteur: 'V6', couleur: 'Blanc nacré', cadrage: '50% 62%',
    resume: 'Un V6 blanc nacré à l’intérieur rouge et noir.',
    description: 'Une stature imposante, un V6 généreux et une sellerie bicolore rouge et noir qui ne passe pas inaperçue. Les passagers arrière profitent de deux écrans dédiés.',
    equipements: ['Sellerie bicolore rouge et noir', 'Deux écrans arrière', 'Écran central', 'Démarrage par bouton', 'Marchepieds', 'Jantes alliage'],
  },
  {
    // À vérifier : ANNÉE (annoncée 2020, face avant de style 2014-2019), kilométrage, places.
    slug: 'lexus-gx-460', marque: 'Lexus', modele: 'GX 460', version: 'V8 Full option',
    annee: null, prix: null, km: null, etat: 'occasion',
    carburant: 'Essence', boite: 'Automatique', moteur: 'V8', traction: '4x4', couleur: 'Blanc', une: 2, cadrage: '50% 60%',
    resume: 'Le grand luxe tout-terrain : V8, cuir brun et boiseries.',
    description: 'Le GX 460 réunit deux mondes : la noblesse d’un salon en cuir brun rehaussé de bois, et la force d’un V8 associé à une véritable transmission 4x4. Une voiture de prestige, pensée pour aller loin.',
    equipements: ['Sellerie cuir brun', 'Inserts en bois', 'Écrans arrière', 'Sièges avant électriques', 'Commandes de transmission 4x4', 'Marchepieds', 'Jantes alliage'],
  },
  {
    // À vérifier : année, cylindrée. Il manque une photo des places arrière.
    slug: 'toyota-urban-cruiser', marque: 'Toyota', modele: 'Urban Cruiser', version: null,
    annee: null, prix: null, km: 0, etat: 'neuf',
    carburant: null, boite: 'Automatique', moteur: '4 cylindres', couleur: 'Gris foncé', cadrage: '50% 58%',
    resume: 'Un SUV urbain neuf, 0 km, au style sculpté.',
    description: 'Neuf, 0 km. Ses feux effilés et sa large calandre lui donnent une allure immédiatement reconnaissable, tandis que son gabarit reste parfaitement adapté à la ville.',
    equipements: ['Écran tactile', 'Commandes au volant', 'Feux arrière LED'],
  },
  {
    // À vérifier : année, kilométrage, en stock ou sur commande, droits des photos (fournisseur ?).
    slug: 'toyota-fortuner-v6-noir', marque: 'Toyota', modele: 'Fortuner', version: 'V6 4x4',
    annee: null, prix: null, km: null, etat: null,
    carburant: 'Essence', boite: 'Automatique', moteur: 'V6', traction: '4x4', places: 7, couleur: 'Noir', cadrage: '40% 50%',
    resume: 'Sept places, V6 et 4x4 dans une robe noire intense.',
    description: 'Sept vraies places, une transmission 4x4 et un intérieur cuir noir : ce Fortuner conjugue l’espace d’un familial et l’assurance d’un franchisseur.',
    equipements: ['7 places', 'Intérieur cuir', 'Trois écrans', 'Coffre électrique', 'Rétroviseurs rabattables', 'Démarrage par bouton', 'Jantes alliage'],
  },
  {
    // À vérifier : année, kilométrage, cuir ou tissu, en stock ou sur commande, droits des photos.
    slug: 'toyota-veloz', marque: 'Toyota', modele: 'Veloz', version: null,
    annee: null, prix: null, km: null, etat: null,
    carburant: null, boite: null, moteur: '4 cylindres', places: 7, couleur: 'Noir', cadrage: '50% 60%',
    resume: 'Un familial sept places au design raffiné.',
    description: 'Le Veloz offre sept places sans renoncer au style : jantes ouvragées, bandeau lumineux arrière et intérieur bicolore lumineux.',
    equipements: ['7 places', 'Chargeur de téléphone', 'Écran tactile', 'Aérateurs arrière', 'Jantes alliage'],
  },
  {
    // À vérifier : 4x4, 7 places.
    slug: 'nissan-x-terra-titanium-2024', marque: 'Nissan', modele: 'X-Terra', version: 'Titanium',
    annee: 2024, prix: 35000000, km: 0, etat: 'neuf',
    carburant: 'Essence', boite: 'Automatique', moteur: '4 cylindres', couleur: 'Noir', une: 4, cadrage: '50% 48%',
    resume: 'Neuf, 0 km, en finition Titanium full option.',
    description: 'Calandre sculptée, signature lumineuse à étages et habitacle cuir clair encore sous protections : l’X-Terra Titanium vous attend dans l’état où il est sorti d’usine.',
    equipements: ['Full option', 'Sellerie cuir', 'Écran tactile', 'Démarrage par bouton', 'Commandes au volant', 'Jantes alliage'],
  },
  {
    // À vérifier : compteur en km ou en miles, quatre roues motrices.
    slug: 'ford-escape-se-2019', marque: 'Ford', modele: 'Escape', version: 'SE',
    annee: 2019, prix: 13000000, km: 40000, etat: 'occasion',
    carburant: 'Essence', boite: 'Automatique', moteur: '4 cylindres', couleur: 'Argent', cadrage: '50% 52%',
    resume: 'Un SUV polyvalent, spacieux et facile au quotidien.',
    description: 'Position de conduite haute, grand coffre et boîte automatique : l’Escape SE est un choix rationnel qui n’oublie pas l’agrément de conduite.',
    equipements: ['Boîte automatique', 'Sellerie tissu', 'Grand coffre', 'Barres de toit', 'Jantes alliage'],
  },
  {
    // À vérifier : compteur en km ou en miles.
    slug: 'kia-soul-2019', marque: 'Kia', modele: 'Soul', version: null,
    annee: 2019, prix: 12000000, km: 40000, etat: 'occasion',
    carburant: 'Essence', boite: 'Automatique', moteur: '4 cylindres', couleur: 'Blanc', cadrage: '50% 52%',
    resume: 'Un style à part et un espace intérieur surprenant.',
    description: 'Avec son profil cubique devenu culte, le Soul surprend par son volume intérieur et sa facilité de conduite. Une citadine de caractère, au juste prix.',
    equipements: ['Boîte automatique', 'Écran central', 'Commandes au volant', 'Sellerie tissu', 'Jantes alliage'],
  },
  {
    // À vérifier : km ou miles, 4x4, usure des garnitures. Il manque une photo nette de l'arrière.
    slug: 'toyota-4runner-limited-2021', marque: 'Toyota', modele: '4Runner', version: 'Limited',
    annee: 2021, prix: 35000000, km: 14000, etat: 'occasion',
    carburant: 'Essence', boite: 'Automatique', moteur: 'V6', places: 5, couleur: 'Gris foncé', une: 5, cadrage: '50% 52%',
    resume: 'La finition Limited d’une légende, à seulement 14\u202f000\u00a0km.',
    description: 'Robuste par nature, raffiné par choix. Ce 4Runner Limited associe un V6 essence, un intérieur cuir noir et un toit ouvrant à un kilométrage particulièrement contenu.',
    equipements: ['Full option', 'Sellerie cuir', 'Toit ouvrant', 'Siège conducteur à mémoire', 'Démarrage par bouton', 'Marchepieds', 'Attelage', 'Jantes alliage'],
  },
  {
    // À vérifier : conversion de la face avant (« look Revolution 2021 »), sangle de la ridelle.
    slug: 'toyota-hilux-revolution-2018', marque: 'Toyota', modele: 'Hilux', version: 'Revolution',
    annee: 2018, prix: 23000000, km: 40000, etat: 'occasion',
    carburant: 'Essence', boite: 'Manuelle', moteur: '2.7 L, 4 cylindres', traction: '4x4', couleur: 'Blanc', cadrage: '50% 55%',
    resume: 'Double cabine 4x4, intérieur rouge et noir matelassé.',
    description: 'Un pick-up double cabine prêt pour tous les terrains, avec une présentation intérieure inattendue : sellerie matelassée rouge et noir, écran tactile et deux écrans à l’arrière.',
    equipements: ['Full option', 'Double cabine', 'Sellerie matelassée', 'Deux écrans arrière', 'Écran tactile', 'Couvre-benne roulant', 'Jantes noires'],
  },
  {
    // À vérifier : finition VXR, 4x4, places. Compteur photographié : 39 953 km.
    slug: 'toyota-prado-vxr-2020', marque: 'Toyota', modele: 'Land Cruiser Prado', version: 'VXR',
    annee: 2020, prix: 45000000, km: 39953, etat: 'occasion',
    carburant: 'Essence', boite: 'Automatique', moteur: 'V6', couleur: 'Blanc nacré', une: 3, cadrage: '50% 50%',
    resume: 'L’autorité naturelle du Prado, en blanc nacré et cuir beige.',
    description: 'Le Prado n’a rien à prouver. V6 essence, cuir beige, climatisation arrière et écrans pour les passagers : chaque trajet prend une autre dimension, du centre-ville aux longues distances.',
    equipements: ['Full option', 'Sellerie cuir beige', 'Deux écrans arrière', 'Climatisation arrière', 'Démarrage par bouton', 'Jantes alliage'],
  },
  {
    // À vérifier : ANNÉE (catalogue : 2019, apparence 2017-2018), kilométrage, moteur.
    slug: 'hyundai-santa-fe', marque: 'Hyundai', modele: 'Santa Fe', version: 'Full option',
    annee: null, prix: null, km: null, etat: 'occasion',
    carburant: null, boite: 'Automatique', places: 5, couleur: 'Gris beige', cadrage: '50% 56%',
    resume: 'Un grand SUV lumineux sous son toit panoramique.',
    description: 'Le toit panoramique inonde de lumière un intérieur cuir noir accueillant. Sièges chauffants, hayon électrique : le confort est ici une évidence.',
    equipements: ['Full option', 'Toit panoramique', 'Hayon électrique', 'Sellerie cuir', 'Sièges avant électriques et chauffants', 'Démarrage par bouton'],
  },
  {
    // À vérifier : kilométrage, moteur, impacts au bord du capot, cache du pare-chocs arrière.
    slug: 'hyundai-kona-2023', marque: 'Hyundai', modele: 'Kona', version: null,
    annee: 2023, prix: null, km: null, etat: 'occasion',
    carburant: null, boite: 'Automatique', couleur: 'Gris clair, toit noir', cadrage: '50% 60%',
    resume: 'Un crossover récent au regard effilé.',
    description: 'Compact, moderne et bien pensé, le Kona associe une ligne expressive à des aides à la conduite appréciables au quotidien.',
    equipements: ['Écran tactile', 'Démarrage par bouton', 'Aide au maintien de voie', 'Modes de conduite', 'Sellerie tissu gris', 'Jantes alliage'],
  },
  {
    // À vérifier : toujours en stock ?, boîte (semble manuelle), moteur, « 3 écrans ».
    slug: 'toyota-raize-2023', marque: 'Toyota', modele: 'Raize', version: null,
    annee: 2023, prix: null, km: 0, etat: 'neuf',
    carburant: 'Essence', boite: null, couleur: 'Rouge ou bleu', cadrage: '50% 60%',
    resume: 'Un petit SUV neuf, en rouge ou en bleu éclatant.',
    description: 'Neuf, 0 km. Le Raize apporte de la couleur à la ville : carrosserie rouge ou bleue, sellerie noire à surpiqûres rouges et format idéal pour se garer partout.',
    equipements: ['Démarrage à distance', 'Démarrage par bouton', 'Écran tactile', 'Sellerie noire à surpiqûres rouges', 'Capteurs de recul', 'Jantes alliage'],
  },
  {
    // À vérifier : toujours en stock ?, moteur. Nouvelle photo avant nécessaire (cache de pare-chocs ouvert).
    slug: 'suzuki-swift-2023', marque: 'Suzuki', modele: 'Swift', version: null,
    annee: 2023, prix: null, km: 0, etat: 'neuf',
    carburant: 'Essence', boite: 'Manuelle', couleur: 'Argent ou gris foncé', cadrage: '50% 52%',
    resume: 'Une citadine neuve, agile et économique.',
    description: 'Neuve, 0 km. La Swift reste la citadine plaisir par excellence : légère, maniable et simple à vivre, avec l’essentiel de l’équipement moderne.',
    equipements: ['Radio Bluetooth', 'Commandes au volant', 'Vitres électriques', 'Capteurs de recul'],
  },
  {
    // À vérifier : kilométrage, moteur.
    slug: 'nissan-navara-se-2017', marque: 'Nissan', modele: 'Navara', version: 'SE 4x4',
    annee: 2017, prix: null, km: null, etat: 'occasion',
    carburant: null, boite: 'Automatique', traction: '4x4', couleur: 'Blanc', cadrage: '60% 50%',
    resume: 'Un pick-up double cabine à l’intérieur rouge.',
    description: 'Une double cabine 4x4 à boîte automatique, pensée pour le travail comme pour la route, avec un habitacle rouge et deux écrans pour les passagers arrière.',
    equipements: ['Double cabine', 'Sellerie rouge', 'Deux écrans arrière', 'Écran tactile', 'Marchepieds'],
  },
  {
    // À vérifier : kilométrage, moteur, 13 ou 15 places (le catalogue dit 15).
    slug: 'toyota-hiace-gl-2016', marque: 'Toyota', modele: 'HiAce', version: 'GL',
    annee: 2016, prix: null, km: null, etat: 'occasion',
    carburant: null, boite: 'Manuelle', couleur: 'Blanc', cadrage: '50% 54%',
    resume: 'La référence du transport de passagers.',
    description: 'Hôtels, entreprises, navettes : le HiAce est l’outil de confiance des professionnels du transport. Habitacle ventilé et rangées de sièges complètes.',
    equipements: ['Plusieurs rangées de sièges', 'Aérateurs au plafond', 'Écran tactile', 'Sellerie tissu'],
  },
  {
    // À vérifier : kilométrage, 4x4, places, kit carrosserie de style Legender.
    slug: 'toyota-fortuner-gxr-2018', marque: 'Toyota', modele: 'Fortuner', version: 'GXR V6',
    annee: 2018, prix: null, km: null, etat: 'occasion',
    carburant: 'Essence', boite: 'Automatique', moteur: 'V6', couleur: 'Noir', cadrage: '50% 50%',
    resume: 'Robe noire, sellerie rouge et écran vertical grand format.',
    description: 'Le contraste est assumé : carrosserie noire, intérieur rouge et un écran tactile vertical qui domine la planche de bord. Sous le capot, un V6.',
    equipements: ['Grand écran tactile vertical', 'Deux écrans arrière', 'Sellerie rouge', 'Démarrage par bouton', 'Marchepieds', 'Jantes alliage'],
  },
  {
    // À vérifier : année sur la carte grise (forme d'avant la refonte), km, moteur, toujours en stock ?
    slug: 'ford-ranger-wildtrak-2023', marque: 'Ford', modele: 'Ranger', version: 'Wildtrak 4x4',
    annee: 2023, prix: null, km: null, etat: null,
    carburant: null, boite: 'Automatique', traction: '4x4', couleur: 'Noir', cadrage: '50% 52%',
    resume: 'La finition Wildtrak, entre aventure et raffinement.',
    description: 'Surpiqûres orange, siège conducteur électrique, transmission 4x4 : le Ranger Wildtrak apporte le confort d’un SUV haut de gamme à un pick-up taillé pour l’effort.',
    equipements: ['Double cabine', 'Sellerie à surpiqûres orange', 'Siège conducteur électrique', 'Écran tactile', 'Démarrage par bouton', 'Capteurs avant et arrière', 'Marchepieds'],
  },
  {
    // À vérifier : kilométrage, moteur (un badge V6 semble visible), toujours en stock ?
    slug: 'toyota-hilux-adventure-2023', marque: 'Toyota', modele: 'Hilux', version: 'Adventure SR5 4x4',
    annee: 2023, prix: null, km: null, etat: null,
    carburant: null, boite: 'Automatique', traction: '4x4', couleur: 'Noir, liserés rouges', cadrage: '55% 50%',
    resume: 'L’icône des pick-up dans sa version Adventure.',
    description: 'Arceau sport, ailes élargies et intérieur rouge aux inserts façon bois : le Hilux Adventure a le tempérament d’un baroudeur et la présentation d’une grande routière.',
    equipements: ['Double cabine', 'Arceau de benne', 'Climatisation automatique', 'Aérateurs arrière', 'Écran tactile', 'Démarrage par bouton', 'Capteurs de recul', 'Marchepieds'],
  },
  {
    // À vérifier : kilométrage, moteur, 4x4 (second levier visible), toujours en stock ?
    slug: 'mitsubishi-l200-2023', marque: 'Mitsubishi', modele: 'L200', version: null,
    annee: 2023, prix: null, km: null, etat: null,
    carburant: null, boite: 'Manuelle', couleur: 'Noir', cadrage: '50% 50%',
    resume: 'Un pick-up double cabine au style musclé.',
    description: 'Face avant chromée, arceau de benne et décor L200 sur les flancs : une double cabine solide, à boîte manuelle, prête à travailler.',
    equipements: ['Double cabine', 'Grand écran tactile', 'Arceau de benne', 'Sellerie tissu', 'Marchepieds', 'Jantes bicolores'],
  },
  {
    // À vérifier : moteur, 2 ou 4 roues motrices, toujours en stock ?
    slug: 'mitsubishi-eclipse-cross-2023', marque: 'Mitsubishi', modele: 'Eclipse Cross', version: null,
    annee: 2023, prix: null, km: 0, etat: 'neuf',
    carburant: null, boite: 'Automatique', couleur: 'Gris ou bronze', cadrage: '50% 56%',
    resume: 'Un SUV coupé neuf, en gris ou en bronze.',
    description: 'Neuf, 0 km. Ses lignes de coupé et sa signature lumineuse étagée le distinguent au premier regard. À l’intérieur, tout tombe sous la main.',
    equipements: ['Grand écran', 'Capteurs', 'Démarrage par bouton', 'Climatisation automatique', 'Frein de stationnement électrique', 'Barres de toit', 'Jantes bicolores'],
  },
  {
    // À vérifier : kilométrage, moteur (4.0 V6 en principe), détail de la suspension, treuil.
    slug: 'toyota-fj-cruiser-2008', marque: 'Toyota', modele: 'FJ Cruiser', version: null,
    annee: 2008, prix: null, km: null, etat: 'occasion',
    carburant: 'Essence', boite: 'Automatique', traction: '4x4', places: 5, couleur: 'Bordeaux et noir', une: 6, cadrage: '50% 52%',
    resume: 'Une pièce rare, préparée pour l’aventure.',
    description: 'Snorkel, pare-chocs renforcés, galerie de toit, pneus tout-terrain : ce FJ Cruiser ne ressemble à aucun autre. L’intérieur répond avec un cuir noir matelassé à surpiqûres rouges. Une voiture de passionné, pour un passionné.',
    equipements: ['Suspension préparée', 'Snorkel', 'Pare-chocs renforcés', 'Galerie de toit', 'Éclairage LED additionnel', 'Pneus tout-terrain', 'Cuir matelassé à surpiqûres rouges', 'Écran et caméra'],
  },
  {
    // À vérifier : ANNÉE (catalogue : 2020, autocollant 2019 sur la lunette), km, moteur, 4x4, places.
    slug: 'toyota-prado-txl', marque: 'Toyota', modele: 'Land Cruiser Prado', version: 'TX.L',
    annee: null, prix: null, km: null, etat: null,
    carburant: null, boite: 'Automatique', couleur: 'Argent', cadrage: '50% 52%',
    resume: 'Un Prado argenté, cuir beige et finition full option.',
    description: 'Calandre verticale, kit carrosserie et roue de secours apparente : toute l’identité du Prado, dans une teinte argentée intemporelle et un intérieur cuir beige.',
    equipements: ['Full option', 'Sellerie cuir beige', 'Démarrage par bouton', 'Écran tactile', 'Kit carrosserie', 'Attelage'],
  },
  {
    // À vérifier : ANNÉE (catalogue : 2023, face avant 2020-2022), km ou miles, finition, places, en stock ou sur commande.
    slug: 'hyundai-palisade', marque: 'Hyundai', modele: 'Palisade', version: 'HTRAC',
    annee: null, prix: null, km: null, etat: 'occasion',
    carburant: 'Essence', boite: 'Automatique', traction: 'Transmission intégrale (HTRAC)', couleur: 'Teinte foncée', une: 7, cadrage: '50% 62%',
    resume: 'Un salon de première classe sur quatre roues motrices.',
    description: 'Sièges chauffants et ventilés, commandes de boîte par boutons, fauteuils individuels au deuxième rang : le Palisade traite chaque passager en invité.',
    equipements: ['Full option', 'Démarrage à distance', 'Sellerie cuir', 'Sièges avant chauffants et ventilés', 'Volant chauffant', 'Coffre à ouverture par bouton', 'Modes de conduite et de terrain', 'Capteurs de stationnement'],
  },
  {
    // À vérifier : kilométrage, 2 ou 4 roues motrices, places, toit « panoramique » (photos : toit ouvrant classique).
    slug: 'honda-pilot-2018', marque: 'Honda', modele: 'Pilot', version: 'Full option',
    annee: 2018, prix: null, km: null, etat: 'occasion',
    carburant: 'Essence', boite: 'Automatique', couleur: 'Noir', cadrage: '50% 62%',
    resume: 'Un grand SUV familial, cuir beige et trois écrans.',
    description: 'De l’espace, du cuir beige et un écran pour chacun à l’arrière. Le Pilot est conçu pour les familles qui voyagent sans compromis.',
    equipements: ['Full option', 'Démarrage à distance', 'Sellerie cuir', 'Trois écrans', 'Coffre à ouverture par bouton', 'Toit ouvrant', 'Sièges avant chauffants', 'Climatisation arrière'],
  },
  {
    // À vérifier : ANNÉE (annonce : 2026, planche de bord de la génération précédente), prix, kilométrage.
    // L'annonce dit « blanche », écran 12,9", compteurs numériques et surpiqûres rouges : les photos montrent autre chose. Non publié.
    slug: 'mazda-cx-5', marque: 'Mazda', modele: 'CX-5', version: '2.0L Full option',
    annee: null, prix: null, km: null, etat: null,
    carburant: 'Essence', boite: 'Automatique', moteur: 'SKYACTIV-G 2.0L, 154 ch', couleur: 'Gris foncé', cadrage: '50% 62%',
    resume: 'Un SUV premium, cuir noir et toit ouvrant.',
    description: 'Lignes sculptées, habitacle en cuir noir et finitions soignées : le CX-5 a l’élégance des grandes routes et la douceur qu’il faut en ville. Son moteur 2.0L de 154 chevaux s’associe à une boîte automatique à 6 vitesses avec mode Sport.',
    equipements: ['Toit ouvrant', 'Sellerie cuir noir', 'Sièges avant chauffants', 'Grand écran central', 'Climatisation automatique bi-zone', 'Hayon électrique', 'Caméra 360°', 'Capteurs de stationnement', 'Aide au maintien dans la voie', 'Démarrage par bouton', 'Jantes alliage', 'Feux LED'],
  },
  {
    // À vérifier : année, moteur, carburant, kilométrage, prix. Équipements repris de l'annonce.
    slug: 'kia-seltos', marque: 'Kia', modele: 'Seltos', version: null,
    annee: null, prix: null, km: null, etat: 'occasion',
    carburant: null, boite: 'Automatique', couleur: 'Blanc, toit noir', cadrage: '50% 62%',
    resume: 'Comme neuf : blanc à toit noir, intérieur à surpiqûres rouges.',
    description: 'Spacieux, confortable et très bien entretenu, le Seltos passe sans effort de la ville aux longs trajets. Sa robe blanche à toit noir et sa sellerie noire relevée de rouge lui donnent une vraie allure sportive.',
    equipements: ['Toit ouvrant panoramique', 'Sellerie noire à surpiqûres rouges', 'Grand écran tactile', 'Tableau de bord numérique', 'Climatisation automatique', 'Caméra et capteurs de recul', 'Commandes au volant', 'Modes de conduite', 'Rétroviseurs électriques', 'Jantes alliage', 'Feux LED'],
  },
];
