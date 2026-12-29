/**
 * Template « mini-site propriétaire » proposé par Maison Clé : un petit site pour présenter
 * un logement pièce par pièce et recevoir les demandes de réservation en direct.
 * C'est le seul fichier à modifier : l'identité du client (AGENCE) et le contenu du site (SITE_CLIENT).
 */

/* ===== Identité du client ===== */
const AGENCE = {
  nom: "Les Toits de Claire",
  logo: "", // facultatif : chemin d'une image, ex. "photos/logo.png"
  email: "bonjour@exemple.fr",
  telephone: "+33 6 00 00 00 00",
  couleurs: { principale: "#8a4b2f", accent: "#d9a441", fond: "#fbf7f2" },
  polices: { titres: "DM Serif Display", texte: "DM Sans" }, // polices Google Fonts
};

const u = (id, w = 1600) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

/* ===== Le site ===== */
const SITE_CLIENT = {
  accroche: "Une maisonnette cosy à Montreuil, louée en direct par sa propriétaire.",
  photo: u("photo-1522708323590-d24dbb6b0267"),
  presentation:
    "Je loue ma maisonnette comme j'aimerais être reçue : un lieu soigné, lumineux, à deux pas du métro, et un contact direct avant et pendant votre séjour.",

  // Le logement. lien : page de réservation (Airbnb, Booking, fiche Maison Clé…) ; sans lien, le bouton ouvre un e-mail de demande.
  logement: {
    nom: "La Maisonnette de Montreuil",
    ville: "Montreuil",
    voyageurs: 4,
    chambres: 2,
    surface: 62,
    prix: 120,
    lien: "",
  },

  // Les pièces, dans l'ordre de la visite
  pieces: [
    {
      nom: "Le séjour",
      photo: u("photo-1600210492486-724fe5c67fb0", 900),
      description: "Une grande pièce de vie baignée de lumière, avec un canapé confortable et un coin lecture.",
      details: ["Canapé convertible", "Smart TV", "Wi-Fi fibre"],
    },
    {
      nom: "La cuisine",
      photo: u("photo-1484154218962-a197022b5858", 900),
      description: "Une cuisine ouverte entièrement équipée pour préparer vos repas comme à la maison.",
      details: ["Four et plaques", "Lave-vaisselle", "Machine à café"],
    },
    {
      nom: "La chambre",
      photo: u("photo-1615874959474-d609969a20ed", 900),
      description: "Une chambre calme et douce, avec un lit double et du linge de qualité hôtelière.",
      details: ["Lit 160 × 200", "Rangements", "Rideaux occultants"],
    },
    {
      nom: "La salle d'eau",
      photo: u("photo-1552321554-5fefe8c9ef14", 900),
      description: "Une salle d'eau lumineuse avec douche à l'italienne.",
      details: ["Serviettes fournies", "Sèche-cheveux", "Lave-linge"],
    },
  ],

  // Pourquoi réserver en direct
  arguments: [
    { icone: "💶", titre: "Le meilleur prix", texte: "Sans frais de plateforme : vous payez le juste prix." },
    { icone: "💬", titre: "Un contact direct", texte: "Une question ? Vous parlez directement à la propriétaire." },
    { icone: "🗝️", titre: "Un accueil soigné", texte: "Un logement préparé avec soin, linge fourni, conseils locaux." },
  ],
};
