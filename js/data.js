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
  version: "v0.00.2", // affichée dans le pied de page
};

const u = (id, w = 1600) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

// Visite 3D de démonstration (à remplacer par celle de chaque logement)
const DEMO_3D = "https://my.matterport.com/show/?m=SxQL3iGyoDo&play=1&qs=1";

/*
 * Un logement :
 * - slug : identifiant dans l'adresse (pages/logement.html?l=<slug>)
 * - travaux : avant / après. "filtreDemo: true" simule un "avant" défraîchi avec un filtre :
 *   à retirer quand vous avez de vraies photos (même cadrage pour avant et après).
 * - visite3d : URL d'intégration Matterport, Kuula, etc. (facultatif)
 * - position : coordonnées APPROXIMATIVES, l'adresse exacte n'est jamais affichée.
 * - acces.type : train, metro, bus, voiture, avion, pied ou parking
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
        description: "Dépose des cloisons, parquet chêne massif, éclairage indirect et mobilier sur mesure.",
        avant: u("photo-1502672260266-1c1ef2d93688"),
        apres: u("photo-1502672260266-1c1ef2d93688"),
        filtreDemo: true,
      },
      {
        titre: "Cuisine",
        description: "Cuisine ouverte avec îlot central, plan de travail en quartz et électroménager neuf.",
        avant: u("photo-1484154218962-a197022b5858"),
        apres: u("photo-1484154218962-a197022b5858"),
        filtreDemo: true,
      },
    ],
    visite3d: DEMO_3D,
    position: { lat: 45.8992, lng: 6.1294 },
    acces: [
      { type: "train", titre: "Gare d'Annecy", detail: "8 min à pied" },
      { type: "avion", titre: "Aéroport de Genève", detail: "45 min en voiture" },
      { type: "parking", titre: "Parking Sainte-Claire", detail: "Parking public à 200 m" },
      { type: "bus", titre: "Arrêt Hôtel de Ville", detail: "Lignes 1, 2, 6 — 3 min à pied" },
    ],
  },
  {
    slug: "villa-panorama-nice",
    nom: "Villa Panorama",
    ville: "Nice",
    quartier: "Mont Boron",
    type: "Villa",
    accroche: "Vue mer à 180°, piscine chauffée et jardin méditerranéen.",
    description:
      "Sur les hauteurs du Mont Boron, cette villa offre une vue imprenable sur la Baie des Anges. Rénovation complète des espaces de vie et création d'une terrasse panoramique.",
    capacite: 8,
    chambres: 4,
    sallesDeBain: 3,
    surface: 210,
    prixIndicatif: 490,
    equipements: ["Piscine chauffée", "Vue mer", "Wi-Fi fibre", "Climatisation", "Parking privé", "Barbecue"],
    photos: [
      u("photo-1600596542815-ffad4c1539a9"),
      u("photo-1600585154340-be6161a56a0c"),
      u("photo-1493809842364-78817add7ffb"),
    ],
    travaux: [
      {
        titre: "Façade & extérieurs",
        description: "Ravalement, menuiseries aluminium, piscine à débordement et éclairage paysager.",
        avant: u("photo-1600596542815-ffad4c1539a9"),
        apres: u("photo-1600596542815-ffad4c1539a9"),
        filtreDemo: true,
      },
      {
        titre: "Salon",
        description: "Ouverture sur la terrasse par une baie vitrée de 6 m, sol en pierre naturelle.",
        avant: u("photo-1493809842364-78817add7ffb"),
        apres: u("photo-1493809842364-78817add7ffb"),
        filtreDemo: true,
      },
    ],
    visite3d: DEMO_3D,
    position: { lat: 43.6967, lng: 7.2985 },
    acces: [
      { type: "avion", titre: "Aéroport Nice Côte d'Azur", detail: "25 min en voiture" },
      { type: "train", titre: "Gare de Nice-Riquier", detail: "10 min en voiture" },
      { type: "bus", titre: "Arrêt Mont Boron", detail: "Ligne 33 — 5 min à pied" },
      { type: "parking", titre: "Parking privé", detail: "2 places dans la propriété" },
    ],
  },
  {
    slug: "chalet-lac-talloires",
    nom: "Chalet des Dents",
    ville: "Talloires",
    quartier: "Bord du lac",
    type: "Chalet",
    accroche: "Chalet cosy les pieds dans l'eau, ponton privé.",
    description:
      "Un chalet bois entièrement réhabilité face aux Dents de Lanfon. Accès direct au lac par un ponton privé, poêle à bois et sauna pour les soirées d'hiver.",
    capacite: 6,
    chambres: 3,
    sallesDeBain: 2,
    surface: 120,
    prixIndicatif: 280,
    equipements: ["Ponton privé", "Sauna", "Poêle à bois", "Wi-Fi", "Parking", "Kayaks"],
    photos: [
      u("photo-1564013799919-ab600027ffc6"),
      u("photo-1560448204-e02f11c3d0e2"),
      u("photo-1522708323590-d24dbb6b0267"),
    ],
    travaux: [
      {
        titre: "Pièce de vie",
        description: "Isolation, bardage intérieur en mélèze, poêle à bois et grandes ouvertures sur le lac.",
        avant: u("photo-1560448204-e02f11c3d0e2"),
        apres: u("photo-1560448204-e02f11c3d0e2"),
        filtreDemo: true,
      },
    ],
    visite3d: DEMO_3D,
    position: { lat: 45.8405, lng: 6.2135 },
    acces: [
      { type: "voiture", titre: "Depuis Annecy", detail: "20 min par la D909a" },
      { type: "bus", titre: "Ligne 62", detail: "Arrêt Talloires Port — 4 min à pied" },
      { type: "avion", titre: "Aéroport de Genève", detail: "1 h en voiture" },
      { type: "parking", titre: "Parking", detail: "Place privée devant le chalet" },
    ],
  },
];
