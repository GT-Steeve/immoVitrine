/**
 * Template « affiche QR » proposé par Maison Clé : une affiche A4 à imprimer (vitrine, hall d'immeuble,
 * office de tourisme, commerce voisin…) avec un QR code qui mène à la page du logement.
 * C'est le seul fichier à modifier : l'identité du client (AGENCE) et le contenu de l'affiche (AFFICHE).
 * Le QR code est généré dans la page (qr.js), sans service externe : il suffit de changer « lien ».
 */

/* ===== Identité du client ===== */
const AGENCE = {
  nom: "Votre conciergerie",
  logo: "", // facultatif : chemin d'une image, ex. "photos/logo.png"
  email: "contact@exemple.fr",
  telephone: "+33 6 00 00 00 00",
  site: "www.exemple.fr",
  couleurs: { principale: "#23395b", accent: "#c0703f", fond: "#f7f5f1" },
  polices: { titres: "Fraunces", texte: "Inter" }, // polices Google Fonts
};

const u = (id, w = 1400) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

/* ===== L'affiche ===== */
const AFFICHE = {
  accroche: "À louer pour vos séjours",
  logement: "Le Nid des Batignolles",
  ville: "Paris 17e",
  photo: u("photo-1502672023488-70e25813eb80"),
  voyageurs: 2,
  chambres: 1,
  surface: 35,
  atouts: ["Calme, sur cour", "Arrivée autonome", "Wi-Fi fibre", "Métro à 4 min"],
  prix: 95, // prix par nuit « à partir de » ; laisser vide pour ne pas l'afficher

  // Adresse COMPLÈTE (https://…) encodée dans le QR code : page du logement, annonce ou réservation.
  lien: "https://gt-steeve.github.io/immoVitrine/supportLogement/index.html",
  appel: "Scannez pour voir le logement et réserver",
};
