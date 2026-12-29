/**
 * Template « fiche logement » proposé par Maison Clé.
 * C'est le seul fichier à modifier : l'identité du client (AGENCE) et le logement présenté (LOGEMENT).
 * Photos : mettre les fichiers dans le dossier photos/ et écrire par exemple "photos/sejour.jpg",
 * ou coller l'adresse complète d'une image en ligne.
 */

/* ===== Identité du client qui présente le logement ===== */
const AGENCE = {
  nom: "Votre conciergerie",
  logo: "", // facultatif : chemin d'une image, ex. "photos/logo.png". Sans logo, le nom s'affiche.
  email: "contact@votre-conciergerie.fr",
  telephone: "+33 6 00 00 00 00",
  site: "", // facultatif : adresse du site du client, ex. "https://www.votre-conciergerie.fr"
  couleurs: {
    principale: "#23395b", // boutons, titres de plan, dessus des murs du plan 3D
    accent: "#c0703f", // petits titres et puces
    fond: "#f7f5f1", // fond de la page
  },
  polices: { titres: "Playfair Display", texte: "Inter" }, // polices Google Fonts
  reservation: {
    texte: "Demander les disponibilités",
    lien: "", // facultatif : lien de réservation (Airbnb, Booking, site…). Sinon : e-mail à l'adresse ci-dessus.
  },
  mentionMaisonCle: false, // true : petite mention « Fiche réalisée avec Maison Clé » sous la carte de réservation
};

/* ===== Raccourcis pour décrire le plan (mesures en mètres, origine en haut à gauche) ===== */
const u = (id, w = 1600) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;
const piece = (nom, type, x, y, l, p, murs = true) => ({ nom, type, x, y, l, p, murs });
const porte = (sens, x, y, l = 0.9, vers = 1) => ({ type: "porte", sens, x, y, l, vers });
const passage = (sens, x, y, l) => ({ type: "passage", sens, x, y, l });
const fenetre = (sens, x, y, l) => ({ type: "fenetre", sens, x, y, l });

/*
 * Le logement :
 * - photos : la première est la photo principale. Toutes s'ouvrent en grand au clic.
 * - plan : facultatif (supprimer le bloc pour ne pas l'afficher).
 *     pieces : piece(nom, type, x, y, largeur, profondeur). Types : sejour, chambre, cuisine, sdb, wc,
 *              entree, circulation, bureau, terrasse (sans murs : passer false en dernier argument).
 *     ouvertures sur un mur horizontal ("h" : de x à x + longueur, à la hauteur y) ou vertical ("v") :
 *              porte(sens, x, y, longueur, vers), passage(...) = ouverture sans porte, fenetre(...).
 * - position : coordonnées APPROXIMATIVES, l'adresse exacte n'est jamais affichée.
 * - acces.type : train, metro, bus, voiture, avion, pied ou parking
 * - alentours.type : restaurant, cafe, marche, commerces, supermarche, boulangerie, parc, culture, sport, sante ou plage
 */
const LOGEMENT = {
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
  prixIndicatif: 95, // € par nuit (mettre null pour ne pas l'afficher)
  equipements: ["Wi-Fi fibre", "Cuisine équipée", "Machine à café", "Lave-linge", "Linge fourni", "Arrivée autonome"],
  photos: [
    u("photo-1502672023488-70e25813eb80"),
    u("photo-1522771739844-6a9f6d5f14af"),
    u("photo-1552321554-5fefe8c9ef14"),
    u("photo-1625334782274-db3280c3aceb"),
    u("photo-1625334782252-da92af3ad887"),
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
};
