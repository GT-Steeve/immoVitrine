/**
 * Contenu du site : c'est le seul fichier à modifier pour changer les textes et les logements.
 * Pour une photo locale, mettre le fichier dans img/ et écrire par exemple "img/loft-1.jpg".
 */

const SITE = {
  nom: "Maison Clé",
  slogan: "Conciergerie & gestion locative",
  description:
    "Nous gérons votre logement de A à Z : accueil des voyageurs, ménage, linge, entretien, travaux de valorisation et optimisation des revenus.",
  telephone: "+33 6 00 00 00 00",
  email: "contact@maison-cle.fr",
  ville: "Île-de-France",
  version: "v0.00.5", // affichée dans le pied de page
};

// Ligne de devis des travaux : lot (étape du chantier), désignation, quantité, unité, prix unitaire HT, taux de TVA
// (10 % pour les travaux de rénovation d'un logement de plus de 2 ans, 20 % pour le mobilier et la décoration achetés)
const ligne = (lot, libelle, qte, unite, pu, tva = 10) => ({ lot, libelle, qte, unite, pu, tva });

/*
 * Templates proposés par Maison Clé (page pages/visibilite.html) : chacun vit dans son propre dossier,
 * indépendant du site, et se personnalise aux couleurs du client.
 */
// Templates : page = page de démo dans pages/ (son <body data-template> porte le slug du template).
// nom : affiché sur la carte et dans la démo (constellations pour les mini-sites) ; categorie : rubrique du catalogue ; masque : true pour le retirer du catalogue et de l'accueil.
// Ordre d'affichage des catégories (catalogue et accueil)
const TEMPLATE_CATEGORIES = ["Mini-sites", "Supports numériques"];
const TEMPLATES = [
  {
    slug: "fiche-logement",
    page: "ficheLogement.html", // démo : pages/ficheLogement.html
    nom: "Fiche logement",
    categorie: "Supports numériques",
    description: "Une page pour présenter un logement : galerie photo, équipements, plan 3D interactif, accès et alentours, aux couleurs de votre marque.",
    demo: "supportLogement/index.html", // depuis la racine du site
    vignette: "img/templates/fiche-logement.jpg",
  },
  {
    slug: "livret-accueil",
    page: "livretAccueil.html", // démo : pages/livretAccueil.html
    nom: "Livret d’accueil",
    categorie: "Supports numériques",
    description: "Le livret numérique de vos voyageurs : arrivée pas à pas, Wi-Fi à copier, infos pratiques, règles de la maison et bonnes adresses du quartier.",
    demo: "supportLivret/index.html",
    vignette: "img/templates/livret-accueil.jpg",
  },
  {
    slug: "mini-site",
    page: "template3.html", // démo : pages/template3.html
    nom: "Andromède", // Mini-site propriétaire
    categorie: "Mini-sites",
    description: "Un site vitrine pour votre logement, présenté pièce par pièce, avec votre prix et un contact direct pour recevoir des réservations sans intermédiaire.",
    demo: "template-proprietaire/index.html",
    vignette: "img/templates/mini-site.jpg",
  },
  {
    slug: "affiche-qr",
    page: "afficheQR.html", // démo : pages/afficheQR.html
    nom: "Affiche QR Code",
    categorie: "Supports numériques",
    description: "Une affiche A4 à imprimer pour une vitrine ou un hall : photo, atouts, prix et un QR code qui mène directement à la page du logement.",
    demo: "supportAfficheQR/index.html",
    vignette: "img/templates/affiche-qr.jpg",
  },
  {
    slug: "mini-site-nature",
    page: "template5.html", // démo : pages/template5.html
    nom: "Cassiopée", // Mini-site Nature
    categorie: "Mini-sites",
    description: "Pour une maison de campagne ou un gîte : photo en arche, pièces présentées une à une, environs et réservation en direct.",
    demo: "template-nature/index.html",
    vignette: "img/templates/mini-site-nature.jpg",
  },
  {
    slug: "mini-site-urbain",
    page: "template6.html", // démo : pages/template6.html
    nom: "Orion", // Mini-site Urbain
    categorie: "Mini-sites",
    description: "Pour un loft ou un appartement en ville : style affirmé, pièces en onglets, quartier à pied et réservation en direct.",
    demo: "template-urbain/index.html",
    vignette: "img/templates/mini-site-urbain.jpg",
  },
];

const u = (id, w = 1600) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

// Raccourcis pour décrire les plans (mesures en mètres, origine en haut à gauche du plan)
const piece = (nom, type, x, y, l, p, murs = true) => ({ nom, type, x, y, l, p, murs });
const porte = (sens, x, y, l = 0.9, vers = 1) => ({ type: "porte", sens, x, y, l, vers });
const passage = (sens, x, y, l) => ({ type: "passage", sens, x, y, l });
const fenetre = (sens, x, y, l) => ({ type: "fenetre", sens, x, y, l });

/*
 * Un logement :
 * - slug : identifiant dans l'adresse (pages/logement.html?l=<slug>)
 * - travaux : avant / après. Idéalement deux photos de la même pièce, avec le même cadrage.
 *   duree et devis (lignes ligne(...)) alimentent la page Travaux : étapes, budget et devis.
 *   Sans vraie photo "avant", mettre la photo "après" dans les deux et ajouter "filtreDemo: true" :
 *   un filtre simule alors un "avant" défraîchi.
 * - plan : plan vu de dessus, redessiné en 3D sur la fiche du logement (facultatif)
 *     pieces : piece(nom, type, x, y, largeur, profondeur). Types : sejour, chambre, cuisine, sdb, wc,
 *              entree, circulation, bureau, terrasse (sans murs : passer false en dernier argument).
 *     ouvertures, posées sur un mur horizontal ("h" : de x à x + longueur, à la hauteur y)
 *              ou vertical ("v" : de y à y + longueur, à l'abscisse x) :
 *              porte(sens, x, y, longueur, vers), passage(...) = ouverture sans porte, fenetre(...).
 *              "vers" = côté où la porte s'ouvre : 1 (vers +y ou +x) ou -1.
 * - position : coordonnées APPROXIMATIVES, l'adresse exacte n'est jamais affichée.
 * - acces.type : train, metro, bus, voiture, avion, pied ou parking
 * - alentours : points d'intérêt proches. type : restaurant, cafe, marche, commerces, supermarche,
 *   boulangerie, parc, culture, sport, sante ou plage
 */
const LOGEMENTS = [
  {
    slug: "loft-vieille-ville-annecy",
    nom: "Le Loft du Thiou",
    ville: "Annecy",
    quartier: "Vieille ville",
    type: "Appartement",
    accroche: "Loft lumineux au bord des canaux, à 3 minutes du lac.",
    description:
      "Entièrement rénové par nos équipes, ce loft de caractère allie poutres apparentes et confort contemporain. Idéal pour un séjour en couple ou entre amis au cœur de la vieille ville.",
    capacite: 4,
    chambres: 2,
    sallesDeBain: 1,
    surface: 68,
    prixIndicatif: 145,
    equipements: ["Wi-Fi fibre", "Cuisine équipée", "Lave-linge", "Climatisation", "Linge fourni", "Arrivée autonome"],
    photos: [
      u("photo-1502672260266-1c1ef2d93688"),
      u("photo-1484154218962-a197022b5858"),
      u("photo-1505691938895-1758d7feb511"),
    ],
    travaux: [
      {
        titre: "Séjour",
        description: "Pièce livrée vide : aménagement complet avec canapé, fauteuils, tapis, rangements et décoration chaleureuse.",
        avant: u("photo-1630699144919-681cf308ae82"),
        apres: u("photo-1630699144035-c0f6311ec482"),
        duree: "6 jours",
        devis: [
          ligne("Préparation", "Protection des sols et nettoyage de fin de chantier", 1, "forfait", 180),
          ligne("Peinture", "Murs et plafond, 2 couches, blanc cassé mat", 68, "m²", 24),
          ligne("Électricité", "Pose de 3 suspensions avec variateur", 1, "forfait", 420),
          ligne("Rangements", "Bibliothèque basse sur mesure, fourniture et pose", 1, "u", 1150),
          ligne("Mobilier", "Canapé 3 places en tissu", 1, "u", 890, 20),
          ligne("Mobilier", "Fauteuils en lin", 2, "u", 260, 20),
          ligne("Mobilier", "Tapis en laine 200 × 290 cm", 1, "u", 340, 20),
          ligne("Décoration", "Rideaux, coussins, cadres et plantes", 1, "forfait", 480, 20),
        ],
      },
      {
        titre: "Cuisine",
        description: "Cuisine ouverte avec îlot central, plan de travail en quartz et électroménager neuf.",
        avant: u("photo-1692133219782-070d4ac2aefb"),
        apres: u("photo-1484154218962-a197022b5858"),
        duree: "12 jours",
        devis: [
          ligne("Préparation", "Dépose de l'ancienne cuisine et évacuation en déchetterie", 1, "forfait", 450),
          ligne("Plomberie", "Reprise des arrivées d'eau et évacuations", 1, "forfait", 680),
          ligne("Électricité", "Circuits spécialisés (four, plaque) et spots encastrés", 1, "forfait", 890),
          ligne("Cuisine", "Meubles de cuisine et îlot central, fourniture et pose", 1, "u", 4900),
          ligne("Cuisine", "Plan de travail en quartz", 4.2, "ml", 380),
          ligne("Cuisine", "Crédence en carrelage", 3.5, "m²", 95),
          ligne("Électroménager", "Four, plaque induction, hotte, lave-vaisselle et réfrigérateur", 1, "lot", 2350, 20),
          ligne("Finitions", "Peinture et joints de finition", 1, "forfait", 380),
        ],
      },
    ],
    plan: {
      hauteur: 2.8,
      pieces: [
        piece("Séjour", "sejour", 0, 0, 6, 4.2),
        piece("Cuisine", "cuisine", 6, 0, 4, 4.2),
        piece("Chambre 1", "chambre", 0, 4.2, 3.4, 2.6),
        piece("Entrée", "entree", 3.4, 4.2, 1.6, 2.6),
        piece("Salle de bain", "sdb", 5, 4.2, 1.8, 2.6),
        piece("Chambre 2", "chambre", 6.8, 4.2, 3.2, 2.6),
      ],
      ouvertures: [
        porte("h", 3.75, 6.8, 0.9, -1),
        passage("h", 3.5, 4.2, 1.3),
        passage("v", 6, 0.6, 3),
        porte("v", 3.4, 4.6, 0.8, -1),
        porte("v", 5, 4.6, 0.7, 1),
        porte("h", 7.1, 4.2, 0.8, 1),
        fenetre("h", 1, 0, 1.6),
        fenetre("h", 3.6, 0, 1.6),
        fenetre("h", 7, 0, 2),
        fenetre("v", 0, 1, 2),
        fenetre("v", 10, 0.8, 1.8),
        fenetre("h", 1, 6.8, 1.4),
        fenetre("h", 8, 6.8, 1.4),
      ],
    },
    position: { lat: 45.8992, lng: 6.1294 },
    acces: [
      { type: "train", titre: "Gare d'Annecy", detail: "8 min à pied" },
      { type: "avion", titre: "Aéroport de Genève", detail: "45 min en voiture" },
      { type: "parking", titre: "Parking Sainte-Claire", detail: "Parking public à 200 m" },
      { type: "bus", titre: "Arrêt Hôtel de Ville", detail: "Lignes 1, 2, 6 — 3 min à pied" },
    ],
    alentours: [
      { type: "restaurant", titre: "Restaurants de la vieille ville", detail: "Au pied de l'immeuble" },
      { type: "marche", titre: "Marché de la vieille ville", detail: "Mardi, vendredi et dimanche matin — 2 min à pied" },
      { type: "parc", titre: "Jardins de l'Europe & bord du lac", detail: "5 min à pied" },
      { type: "commerces", titre: "Centre commercial Courier", detail: "10 min à pied" },
      { type: "supermarche", titre: "Supérette", detail: "3 min à pied" },
      { type: "sante", titre: "Pharmacie", detail: "4 min à pied" },
    ],
  },
  {
    slug: "deux-pieces-batignolles-paris",
    nom: "Le Nid des Batignolles",
    ville: "Paris 17e",
    quartier: "Batignolles",
    type: "Appartement",
    accroche: "Deux-pièces cosy à deux pas du square, idéal pour un séjour à deux.",
    description:
      "Un deux-pièces chaleureux au calme sur cour, dans un quartier village plein de cafés et de petits commerces. Parquet, plantes, lumière douce : tout est pensé pour se sentir chez soi dès l'arrivée.",
    capacite: 2,
    chambres: 1,
    sallesDeBain: 1,
    surface: 35,
    prixIndicatif: 95,
    equipements: ["Wi-Fi fibre", "Cuisine équipée", "Machine à café", "Lave-linge", "Linge fourni", "Arrivée autonome"],
    photos: [
      u("photo-1502672023488-70e25813eb80"),
      u("photo-1522771739844-6a9f6d5f14af"),
      u("photo-1552321554-5fefe8c9ef14"),
    ],
    travaux: [
      {
        titre: "Séjour",
        description: "Séjour livré vide : coin repas, salon confortable, tapis, luminaires et plantes pour un intérieur chaleureux.",
        avant: u("photo-1625334783954-6c85576d0833"),
        apres: u("photo-1625334782274-db3280c3aceb"),
        duree: "4 jours",
        devis: [
          ligne("Peinture", "Murs et plafond, 2 couches, blanc chaud", 55, "m²", 24),
          ligne("Électricité", "Pose d'une suspension et de 2 appliques", 1, "forfait", 360),
          ligne("Mobilier", "Canapé d'angle en tissu", 1, "u", 990, 20),
          ligne("Mobilier", "Table à manger et 4 chaises", 1, "lot", 620, 20),
          ligne("Mobilier", "Tapis 160 × 230 cm", 1, "u", 220, 20),
          ligne("Décoration", "Luminaires d'appoint, plantes et coussins", 1, "forfait", 500, 20),
        ],
      },
    ],
    plan: {
      pieces: [
        piece("Séjour & cuisine", "sejour", 0, 0, 4, 5),
        piece("Chambre", "chambre", 4, 0, 3, 3),
        piece("Entrée", "entree", 4, 3, 1.4, 2),
        piece("Salle d'eau", "sdb", 5.4, 3, 1.6, 2),
      ],
      ouvertures: [
        porte("h", 4.25, 5, 0.9, -1),
        passage("v", 4, 3.3, 1.4),
        porte("h", 4.3, 3, 0.8, -1),
        porte("v", 5.4, 3.3, 0.7, 1),
        fenetre("h", 0.8, 0, 2.4),
        fenetre("v", 0, 1, 3),
        fenetre("h", 4.8, 0, 1.4),
        fenetre("v", 7, 0.8, 1.4),
        fenetre("v", 7, 3.6, 0.7),
      ],
    },
    position: { lat: 48.8867, lng: 2.318 },
    acces: [
      { type: "metro", titre: "Métro Brochant", detail: "Ligne 13 — 5 min à pied" },
      { type: "metro", titre: "Métro Pont-Cardinet", detail: "Ligne 14 — 10 min à pied" },
      { type: "train", titre: "Gare Saint-Lazare", detail: "10 min en métro" },
      { type: "avion", titre: "Aéroport Paris-Charles-de-Gaulle", detail: "50 min en transports" },
    ],
    alentours: [
      { type: "restaurant", titre: "Cafés et restaurants de la rue des Moines", detail: "3 min à pied" },
      { type: "marche", titre: "Marché couvert des Batignolles", detail: "5 min à pied" },
      { type: "parc", titre: "Square des Batignolles", detail: "4 min à pied" },
      { type: "parc", titre: "Parc Clichy-Batignolles – Martin Luther King", detail: "10 min à pied" },
      { type: "commerces", titre: "Grands magasins du boulevard Haussmann", detail: "15 min en métro" },
      { type: "supermarche", titre: "Supermarché", detail: "2 min à pied" },
    ],
  },
  {
    slug: "maisonnette-montreuil",
    nom: "La Maisonnette de Montreuil",
    ville: "Montreuil",
    quartier: "Bas-Montreuil",
    type: "Maison",
    accroche: "Petite maison avec jardinet, à quelques stations de Paris.",
    description:
      "Une maisonnette de plain-pied au fond d'une allée calme, avec un jardinet pour prendre le petit-déjeuner dehors. Deux chambres, une cuisine ouverte et une déco simple et chaleureuse, parfaite en famille ou entre amis.",
    capacite: 4,
    chambres: 2,
    sallesDeBain: 1,
    surface: 59,
    prixIndicatif: 120,
    equipements: ["Jardinet", "Wi-Fi fibre", "Cuisine équipée", "Lave-linge", "Lit bébé sur demande", "Linge fourni"],
    photos: [
      u("photo-1600210492486-724fe5c67fb0"),
      u("photo-1615874959474-d609969a20ed"),
      u("photo-1519710164239-da123dc03ef4"),
    ],
    travaux: [
      {
        titre: "Pièce de vie",
        description: "Cuisine ouverte livrée vide : grande table conviviale, chaises colorées et décoration pour une pièce de vie accueillante.",
        avant: u("photo-1630699144852-059c10938d27"),
        apres: u("photo-1630699144057-7d5249ef4e6a"),
        duree: "3 jours",
        devis: [
          ligne("Peinture", "Murs et plafond, 2 couches, blanc mat", 72, "m²", 24),
          ligne("Électricité", "Suspension au-dessus de la table, fourniture et pose", 1, "u", 240),
          ligne("Mobilier", "Grande table en bois massif", 1, "u", 780, 20),
          ligne("Mobilier", "Chaises en velours jaune", 6, "u", 95, 20),
          ligne("Décoration", "Grand tableau, vases et plantes", 1, "forfait", 290, 20),
          ligne("Équipement", "Vaisselle et ustensiles de cuisine pour 6 personnes", 1, "lot", 420, 20),
        ],
      },
    ],
    plan: {
      pieces: [
        piece("Séjour", "sejour", 0, 0, 5, 4),
        piece("Cuisine", "cuisine", 5, 0, 3.4, 4),
        piece("Chambre 1", "chambre", 0, 4, 3.2, 3),
        piece("Salle de bain", "sdb", 3.2, 4, 1.8, 3),
        piece("Chambre 2", "chambre", 5, 4, 3.4, 3),
        piece("Jardinet", "terrasse", 0, 7, 8.4, 3, false),
      ],
      ouvertures: [
        porte("v", 0, 2.6, 0.9, 1),
        passage("v", 5, 0.6, 2.8),
        porte("h", 1, 4, 0.9, 1),
        porte("h", 3.5, 4, 0.7, 1),
        porte("h", 6, 4, 0.9, 1),
        fenetre("h", 1, 0, 3),
        fenetre("h", 5.8, 0, 1.8),
        fenetre("v", 8.4, 1, 2),
        fenetre("h", 0.8, 7, 1.6),
        fenetre("h", 3.7, 7, 0.8),
        fenetre("h", 6, 7, 1.6),
      ],
    },
    position: { lat: 48.8556, lng: 2.4235 },
    acces: [
      { type: "metro", titre: "Métro Robespierre", detail: "Ligne 9 — 6 min à pied" },
      { type: "bus", titre: "Bus", detail: "Plusieurs lignes à 3 min à pied" },
      { type: "avion", titre: "Aéroport d'Orly", detail: "45 min en transports" },
      { type: "parking", titre: "Stationnement", detail: "Dans la rue, payant en journée" },
    ],
    alentours: [
      { type: "restaurant", titre: "Restaurants et cafés du Bas-Montreuil", detail: "5 min à pied" },
      { type: "marche", titre: "Marché de la Croix-de-Chavaux", detail: "2 stations de métro" },
      { type: "commerces", titre: "Commerces de la Croix-de-Chavaux", detail: "2 stations de métro" },
      { type: "culture", titre: "Cinéma Le Méliès", detail: "2 stations de métro" },
      { type: "supermarche", titre: "Supermarché", detail: "5 min à pied" },
      { type: "boulangerie", titre: "Boulangerie", detail: "3 min à pied" },
    ],
  },
  {
    slug: "appartement-vincennes",
    nom: "Le Cocon de Vincennes",
    ville: "Vincennes",
    quartier: "Centre-ville",
    type: "Appartement",
    accroche: "Appartement lumineux entre le château et le bois.",
    description:
      "Au deuxième étage d'un immeuble ancien, un appartement clair et douillet avec une vraie chambre et un canapé-lit confortable. Le bois de Vincennes est à quelques minutes, Paris à un arrêt de RER.",
    capacite: 3,
    chambres: 1,
    sallesDeBain: 1,
    surface: 42,
    prixIndicatif: 105,
    equipements: ["Wi-Fi fibre", "Canapé-lit", "Cuisine équipée", "Lave-vaisselle", "Linge fourni", "Arrivée autonome"],
    photos: [
      u("photo-1583847268964-b28dc8f51f92"),
      u("photo-1586105251261-72a756497a11"),
      u("photo-1618220179428-22790b461013"),
    ],
    travaux: [
      {
        titre: "Chambre",
        description: "Chambre livrée vide : lit douillet, chevets, lampes, tapis et cadres pour une ambiance reposante.",
        avant: u("photo-1625334783132-bbf53a38e026"),
        apres: u("photo-1625334782252-da92af3ad887"),
        duree: "2 jours",
        devis: [
          ligne("Peinture", "Murs et plafond, 2 couches, blanc doux", 34, "m²", 24),
          ligne("Textiles", "Rideaux occultants, fourniture et pose", 1, "u", 210),
          ligne("Literie", "Lit 140 × 190 cm, sommier et matelas", 1, "lot", 690, 20),
          ligne("Literie", "Linge de lit hôtelier (2 parures)", 1, "lot", 180, 20),
          ligne("Mobilier", "Tables de chevet", 2, "u", 85, 20),
          ligne("Décoration", "Lampes de chevet, tapis, cadres et plante", 1, "forfait", 320, 20),
        ],
      },
    ],
    plan: {
      pieces: [
        piece("Séjour", "sejour", 0, 0, 4.2, 3.6),
        piece("Cuisine", "cuisine", 4.2, 0, 2.8, 3.6),
        piece("Chambre", "chambre", 0, 3.6, 3.4, 2.4),
        piece("Entrée", "entree", 3.4, 3.6, 1.4, 2.4),
        piece("Salle de bain", "sdb", 4.8, 3.6, 2.2, 2.4),
      ],
      ouvertures: [
        porte("h", 3.65, 6, 0.9, -1),
        passage("h", 3.5, 3.6, 1.2),
        passage("v", 4.2, 0.5, 2.3),
        porte("v", 3.4, 4, 0.8, -1),
        porte("v", 4.8, 4, 0.7, 1),
        fenetre("h", 0.6, 0, 1.4),
        fenetre("h", 2.6, 0, 1.2),
        fenetre("h", 5, 0, 1.4),
        fenetre("h", 0.8, 6, 1.8),
        fenetre("v", 7, 1, 1.6),
      ],
    },
    position: { lat: 48.8474, lng: 2.439 },
    acces: [
      { type: "train", titre: "RER A — Vincennes", detail: "7 min à pied" },
      { type: "metro", titre: "Métro Château de Vincennes", detail: "Ligne 1 — 10 min à pied" },
      { type: "avion", titre: "Aéroport d'Orly", detail: "40 min en transports" },
      { type: "parking", titre: "Parking public", detail: "À proximité" },
    ],
    alentours: [
      { type: "restaurant", titre: "Restaurants et commerces de la rue du Midi", detail: "3 min à pied" },
      { type: "culture", titre: "Château de Vincennes", detail: "10 min à pied" },
      { type: "parc", titre: "Bois de Vincennes", detail: "12 min à pied" },
      { type: "marche", titre: "Marché de Vincennes", detail: "5 min à pied" },
      { type: "commerces", titre: "Centre commercial Val de Fontenay", detail: "2 stations de RER A" },
      { type: "supermarche", titre: "Supermarché", detail: "2 min à pied" },
    ],
  },
  {
    slug: "appartement-versailles",
    nom: "Le Petit Saint-Louis",
    ville: "Versailles",
    quartier: "Saint-Louis",
    type: "Appartement",
    accroche: "Appartement de charme dans une rue calme, à quelques minutes du château.",
    description:
      "Dans le quartier Saint-Louis, un trois-pièces simple et accueillant, avec deux chambres et une grande table pour les repas en famille. Le château, le marché et les gares sont accessibles à pied.",
    capacite: 4,
    chambres: 2,
    sallesDeBain: 1,
    surface: 52,
    prixIndicatif: 110,
    equipements: ["Wi-Fi fibre", "Cuisine équipée", "Lave-linge", "Grande table", "Linge fourni", "Lit bébé sur demande"],
    photos: [
      u("photo-1554995207-c18c203602cb"),
      u("photo-1595526114035-0d45ed16cfbf"),
      u("photo-1560185007-cde436f6a4d0"),
    ],
    travaux: [
      {
        titre: "Chambre",
        description: "Nouvelle literie, tête de lit, peinture douce et rangements pour les valises.",
        avant: u("photo-1630699376059-b781970715b1"),
        apres: u("photo-1630699375019-c334927264df"),
        duree: "3 jours",
        devis: [
          ligne("Peinture", "Murs et plafond, 2 couches, teinte douce", 38, "m²", 26),
          ligne("Menuiserie", "Tête de lit sur mesure, fourniture et pose", 1, "u", 420),
          ligne("Rangements", "Penderie et rangement pour les valises, fourniture et pose", 1, "u", 560),
          ligne("Literie", "Lit 160 × 200 cm, sommier et matelas", 1, "lot", 790, 20),
          ligne("Literie", "Linge de lit et plaid", 1, "lot", 210, 20),
          ligne("Décoration", "Lampes de chevet et plante", 1, "forfait", 160, 20),
        ],
      },
    ],
    plan: {
      pieces: [
        piece("Séjour", "sejour", 0, 0, 4.6, 3.8),
        piece("Cuisine", "cuisine", 4.6, 0, 3.4, 3.8),
        piece("Chambre 1", "chambre", 0, 3.8, 3.1, 2.7),
        piece("Salle de bain", "sdb", 3.1, 3.8, 1.8, 2.7),
        piece("Chambre 2", "chambre", 4.9, 3.8, 3.1, 2.7),
      ],
      ouvertures: [
        porte("v", 0, 2.6, 0.9, 1),
        passage("v", 4.6, 0.5, 2.7),
        porte("h", 1.9, 3.8, 0.9, 1),
        porte("h", 3.6, 3.8, 0.7, 1),
        porte("h", 5.2, 3.8, 0.9, 1),
        fenetre("h", 0.8, 0, 1.4),
        fenetre("h", 2.8, 0, 1.2),
        fenetre("h", 5.6, 0, 1.6),
        fenetre("h", 0.8, 6.5, 1.4),
        fenetre("h", 3.7, 6.5, 0.6),
        fenetre("h", 5.8, 6.5, 1.4),
        fenetre("v", 8, 4.4, 1.4),
      ],
    },
    position: { lat: 48.7985, lng: 2.127 },
    acces: [
      { type: "train", titre: "Versailles Rive Gauche", detail: "RER C — 10 min à pied" },
      { type: "train", titre: "Versailles Chantiers", detail: "RER C et Transilien — 15 min à pied" },
      { type: "avion", titre: "Aéroport d'Orly", detail: "35 min en voiture" },
      { type: "parking", titre: "Parking public", detail: "À proximité" },
    ],
    alentours: [
      { type: "culture", titre: "Château de Versailles", detail: "12 min à pied" },
      { type: "restaurant", titre: "Restaurants de la rue de Satory", detail: "5 min à pied" },
      { type: "parc", titre: "Potager du Roi", detail: "5 min à pied" },
      { type: "marche", titre: "Marché Notre-Dame", detail: "15 min à pied" },
      { type: "commerces", titre: "Centre commercial Parly 2", detail: "10 min en voiture" },
      { type: "supermarche", titre: "Supermarché", detail: "4 min à pied" },
    ],
  },
];
