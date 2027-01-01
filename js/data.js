/**
 * Données du site.
 * - Le CONTENU (infos du site et logements) vient de content/contenu.js, généré à partir de content/contenu.json :
 *   il est modifié depuis l'administration (admin/), ou à la main dans contenu.json puis
 *   « node .github/scripts/contenu.mjs » pour régénérer contenu.js.
 * - Ce fichier garde ce qui relève du développement : la version et les templates.
 */

const SITE = {
  ...CONTENU.site,
  version: "v0.03.0", // affichée dans le pied de page
  // Carte de visite du pied de page (recto / verso). Fichier hors dépôt (support/ est dans le .gitignore) :
  // absent, le pied de page affiche une carte de secours construite avec les infos du site.
  carteVisite: "support/carte-logis-bail.html",
  // Vraie offre propriétaires (formules et plaquettes PDF) : hors dépôt aussi, et lue seulement en local.
  // Partout ailleurs, la page Propriétaires montre l'offre de démonstration de content/contenu.json.
  offrePrivee: "support/offre.js",
};


/*
 * Templates proposés par Maison Clé (page pages/visibilite.html) : chacun vit dans son propre dossier,
 * indépendant du site, et se personnalise aux couleurs du client.
 */
// Templates : page = page de démo dans pages/ (son <body data-template> porte le slug du template).
// nom (et description) : valeurs par défaut, modifiables dans l'administration (voir plus bas) ; affiché sur la carte et dans la démo (constellations pour les mini-sites) ; categorie : rubrique du catalogue ; masque : true pour le retirer du catalogue et de l'accueil.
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

// Noms et descriptions des templates, titres des rubriques : modifiables dans l'administration
// (content/contenu.json, pages.visibilite.templates.<slug> et pages.visibilite.rubriques.<ancre>), sinon ceux ci-dessus.
const TEXTES_TEMPLATES = CONTENU.pages?.visibilite || {};
TEMPLATES.forEach((t) => {
  ["nom", "description"].forEach((k) => {
    const v = TEXTES_TEMPLATES.templates?.[t.slug]?.[k];
    if (typeof v === "string" && v.trim()) t[k] = v;
  });
});
/** Ancre d'une rubrique : « Supports numériques » → supports-numeriques */
const ancreCategorie = (c) => c.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
/** Titre affiché d'une rubrique (modifiable), l'ancre restant fixe. */
const libelleCategorie = (c) => TEXTES_TEMPLATES.rubriques?.[ancreCategorie(c)]?.trim() || c;

/*
 * Un logement (content/contenu.json, liste « logements ») :
 * - slug : identifiant dans l'adresse (pages/logement.html?l=<slug>)
 * - photos : adresses des photos (https://… ou chemin depuis la racine, ex. "uploads/logements/xxx.jpg")
 * - travaux : avant / après. Idéalement deux photos de la même pièce, avec le même cadrage.
 *   duree et devis alimentent la page Travaux. Ligne de devis : { lot, libelle, qte, unite, pu (HT), tva }
 *   (tva 10 pour la rénovation d'un logement de plus de 2 ans, 20 pour le mobilier et la décoration).
 *   Sans vraie photo "avant", mettre la photo "après" dans les deux et ajouter "filtreDemo": true.
 * - plan : plan vu de dessus, redessiné en 3D sur la fiche du logement (facultatif). Mesures en mètres,
 *   origine en haut à gauche.
 *     pieces : { nom, type, x, y, l (largeur), p (profondeur), murs }. Types : sejour, chambre, cuisine, sdb,
 *              wc, entree, circulation, bureau, terrasse (terrasse : "murs": false).
 *     ouvertures : { type: "porte" | "passage" | "fenetre", sens, x, y, l, vers }, posées sur un mur
 *              horizontal (sens "h" : de x à x + l, à la hauteur y) ou vertical ("v" : de y à y + l, à l'abscisse x).
 *              vers (portes) = côté où la porte s'ouvre : 1 (vers +y ou +x) ou -1.
 * - position : { lat, lng } APPROXIMATIFS, l'adresse exacte n'est jamais affichée (facultatif).
 * - acces : { type, titre, detail }, type : train, metro, bus, voiture, avion, pied ou parking
 * - alentours : { type, titre, detail }, type : restaurant, cafe, marche, commerces, supermarche,
 *   boulangerie, parc, culture, sport, sante ou plage
 */
// Seuls les logements publiés sont affichés (enLigne: false = brouillon de l'administration).
// Valeurs par défaut : un logement ajouté depuis l'administration n'a pas forcément de plan, de travaux ou de carte.
// L'éditeur visuel de l'administration ouvre les pages dans un cadre nommé « mc-apercu » : brouillons inclus.
const APERCU_ADMIN = window.name === "mc-apercu";
const LOGEMENTS = CONTENU.logements.filter((l) => APERCU_ADMIN || l.enLigne !== false).map((l) => ({
  quartier: "",
  type: "Logement",
  accroche: "",
  description: "",
  ...l,
  equipements: l.equipements || [],
  photos: l.photos?.length ? l.photos : ["img/photo-a-venir.svg"], // tant qu'aucune photo n'est ajoutée
  sansPhoto: !l.photos?.length,
  travaux: l.travaux || [],
  acces: l.acces || [],
  alentours: l.alentours || [],
}));
