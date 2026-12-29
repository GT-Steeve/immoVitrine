/**
 * Template « mini-site Urbain » proposé par Maison Clé : un site au style affirmé pour un loft ou un appartement
 * en ville, présenté pièce par pièce (onglets), avec le quartier et un contact direct pour réserver.
 * C'est le seul fichier à modifier : l'identité du client (AGENCE) et le contenu du site (SITE_CLIENT).
 */

/* ===== Identité du client ===== */
const AGENCE = {
  nom: "Loft 9",
  logo: "", // facultatif : chemin d'une image, ex. "photos/logo.png"
  email: "hello@exemple.fr",
  telephone: "+33 6 00 00 00 00",
  couleurs: { principale: "#17191e", accent: "#e4572e", fond: "#f1efea" },
  polices: { titres: "Space Grotesk", texte: "Inter" }, // polices Google Fonts
};

const u = (id, w = 1600) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

/* ===== Le site ===== */
const SITE_CLIENT = {
  accroche: "Vivre la ville, version loft.",
  sousTitre: "Un loft lumineux au cœur du 11e, entre canaux, bistrots et galeries.",
  photo: u("photo-1554995207-c18c203602cb", 2000),

  // Le logement. lien : page de réservation (Airbnb, Booking, fiche Maison Clé…) ; sans lien, le bouton ouvre un e-mail de demande.
  logement: { nom: "Loft 9", ville: "Paris 11e", voyageurs: 4, chambres: 2, surface: 78, prix: 165, lien: "" },

  // Les pièces, affichées en onglets
  pieces: [
    {
      nom: "Séjour",
      photo: u("photo-1618220179428-22790b461013", 1400),
      description: "Un grand volume sous 3,5 m de plafond, un fauteuil iconique et du mobilier chiné.",
      details: ["Enceinte connectée", "Vidéoprojecteur", "Wi-Fi 1 Gb/s"],
    },
    {
      nom: "Cuisine",
      photo: u("photo-1484154218962-a197022b5858", 1400),
      description: "Une cuisine ouverte avec îlot central, pensée pour cuisiner entre amis.",
      details: ["Îlot et tabourets", "Four combiné", "Machine expresso"],
    },
    {
      nom: "Chambre",
      photo: u("photo-1586105251261-72a756497a11", 1400),
      description: "Une chambre au calme côté cour, lit king size et lumière tamisée.",
      details: ["Lit 180 × 200", "Dressing", "Volets occultants"],
    },
    {
      nom: "Salle d'eau",
      photo: u("photo-1552321554-5fefe8c9ef14", 1400),
      description: "Douche à l'italienne, vasque en céramique et produits de soin solides.",
      details: ["Douche XL", "Serviettes fournies", "Lave-linge"],
    },
  ],

  // Le quartier
  quartier: [
    { titre: "Canal Saint-Martin", temps: "8 min" },
    { titre: "Marché d'Aligre", temps: "12 min" },
    { titre: "Métro Oberkampf", temps: "3 min" },
    { titre: "Rue de Charonne", temps: "5 min" },
  ],
};
