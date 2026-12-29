/**
 * Template « mini-site Nature » proposé par Maison Clé : un site pour une maison de campagne ou un gîte,
 * présenté pièce par pièce, avec les environs et un contact direct pour réserver.
 * C'est le seul fichier à modifier : l'identité du client (AGENCE) et le contenu du site (SITE_CLIENT).
 */

/* ===== Identité du client ===== */
const AGENCE = {
  nom: "La Longère des Prés",
  logo: "", // facultatif : chemin d'une image, ex. "photos/logo.png"
  email: "bonjour@exemple.fr",
  telephone: "+33 6 00 00 00 00",
  couleurs: { principale: "#4f6146", accent: "#b5673f", fond: "#f4f1ea" },
  polices: { titres: "Cormorant Garamond", texte: "Karla" }, // polices Google Fonts
};

const u = (id, w = 1600) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

/* ===== Le site ===== */
const SITE_CLIENT = {
  surtitre: "Maison de campagne · Vallée de Chevreuse",
  accroche: "Une maison ouverte sur les prés, pour ralentir le temps d'un séjour.",
  photo: u("photo-1625334782274-db3280c3aceb"),
  presentation:
    "Nous avons rénové cette longère avec des matériaux simples et chaleureux. De grandes fenêtres, un jardin sans vis-à-vis et la forêt au bout du chemin.",

  // Le logement. lien : page de réservation (Airbnb, Booking, fiche Maison Clé…) ; sans lien, le bouton ouvre un e-mail de demande.
  logement: { nom: "La Longère des Prés", voyageurs: 6, chambres: 3, surface: 120, prix: 180, lien: "" },

  // Les pièces, dans l'ordre de la visite
  pieces: [
    {
      nom: "Le séjour",
      photo: u("photo-1502672260266-1c1ef2d93688", 1100),
      description: "Une pièce de vie lumineuse, pleine de plantes et de livres, avec un canapé profond face au jardin.",
      details: ["Poêle à bois", "Bibliothèque", "Vue sur les prés"],
    },
    {
      nom: "La salle à manger",
      photo: u("photo-1560185007-cde436f6a4d0", 1100),
      description: "Une grande table pour les repas qui durent, sous de belles suspensions en verre ambré.",
      details: ["Table pour 8", "Baie vitrée", "Accès terrasse"],
    },
    {
      nom: "La cuisine",
      photo: u("photo-1630699144057-7d5249ef4e6a", 1100),
      description: "Une cuisine ouverte et équipée pour cuisiner les produits du marché.",
      details: ["Piano de cuisson", "Lave-vaisselle", "Cafetière filtre"],
    },
    {
      nom: "Les chambres",
      photo: u("photo-1595526114035-0d45ed16cfbf", 1100),
      description: "Trois chambres calmes, avec du linge de lit en lin et des volets pour des grasses matinées.",
      details: ["2 lits doubles", "2 lits simples", "Linge fourni"],
    },
  ],

  // Autour de la maison
  environs: [
    { titre: "Forêt de Rambouillet", detail: "Randonnées et vélo, à 5 min" },
    { titre: "Marché du village", detail: "Le samedi matin, à 10 min" },
    { titre: "Château de Breteuil", detail: "Visites et jardins, à 15 min" },
    { titre: "Paris", detail: "45 min en train" },
  ],
};
