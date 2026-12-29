/**
 * Template « livret d'accueil » proposé par Maison Clé : le guide du voyageur, à partager après la réservation.
 * C'est le seul fichier à modifier : l'identité du client (AGENCE) et le contenu du livret (LIVRET).
 */

/* ===== Identité du client ===== */
const AGENCE = {
  nom: "Votre conciergerie",
  logo: "", // facultatif : chemin d'une image, ex. "photos/logo.png"
  email: "contact@votre-conciergerie.fr",
  telephone: "+33 6 00 00 00 00",
  couleurs: { principale: "#3d5a4a", accent: "#c8963e", fond: "#f6f4ee" },
  polices: { titres: "Fraunces", texte: "Inter" }, // polices Google Fonts
};

/* ===== Le livret ===== */
const LIVRET = {
  logement: "Le Nid des Batignolles",
  ville: "Paris 17e",
  photo: "https://images.unsplash.com/photo-1502672023488-70e25813eb80?auto=format&fit=crop&w=1600&q=80",
  bienvenue:
    "Nous sommes ravis de vous accueillir ! Ce livret rassemble tout ce qu'il faut savoir pour profiter de votre séjour. Une question ? Écrivez-nous à tout moment.",
  arrivee: "à partir de 16 h",
  depart: "avant 11 h",
  wifi: { reseau: "NidBatignolles", motDePasse: "bienvenue2026" },

  // Étapes d'arrivée, dans l'ordre
  acces: [
    "Le code de la porte de l'immeuble vous est envoyé par SMS le jour de votre arrivée.",
    "Traversez la cour : l'entrée B est au fond à droite, 2e étage sans ascenseur.",
    "Les clés sont dans la boîte à clés à droite de la porte (même code que l'immeuble).",
    "En partant, laissez les clés dans la boîte à clés et refermez bien la porte.",
  ],

  // Questions pratiques : s'ouvrent au clic
  pratique: [
    { titre: "Chauffage", texte: "Les radiateurs se règlent avec la molette de chaque radiateur (position 3 conseillée)." },
    { titre: "Machine à café", texte: "Capsules dans le tiroir sous la machine. Remplir le réservoir à l'arrière." },
    { titre: "Lave-linge", texte: "Dans la salle d'eau. Lessive sous l'évier. Programme conseillé : 40 °C coton." },
    { titre: "Poubelles", texte: "Local poubelles dans la cour, à gauche. Bac jaune : emballages et papier. Verre : borne au coin de la rue." },
    { titre: "Linge et ménage", texte: "Draps et serviettes sont fournis. Le ménage de fin de séjour est inclus." },
  ],

  regles: [
    "Logement non-fumeur",
    "Pas de fête ni d'événement",
    "Silence après 22 h, pensez aux voisins",
    "Animaux non admis",
  ],

  // Bonnes adresses. type : restaurant, cafe, marche, boulangerie, supermarche, parc, culture, sante, transport
  adresses: [
    { type: "boulangerie", nom: "Boulangerie de la rue des Moines", detail: "Croissants au beurre, 3 min à pied" },
    { type: "cafe", nom: "Café du square", detail: "Terrasse au soleil, idéal pour le petit-déjeuner" },
    { type: "marche", nom: "Marché couvert des Batignolles", detail: "Produits frais, du mardi au dimanche" },
    { type: "restaurant", nom: "Bistrot du quartier", detail: "Cuisine de saison, pensez à réserver le week-end" },
    { type: "parc", nom: "Square des Batignolles", detail: "Bassin, canards et pelouses, 4 min à pied" },
    { type: "transport", nom: "Métro Brochant", detail: "Ligne 13, 5 min à pied" },
  ],

  urgences: [
    { nom: "Votre hôte", numero: "+33 6 00 00 00 00" },
    { nom: "Urgences (numéro européen)", numero: "112" },
    { nom: "SAMU", numero: "15" },
    { nom: "Pharmacie de garde", numero: "3237" },
  ],
};
