/* Démo d'un template : une page par template dans pages/ (slug du template dans <body data-template>)
 * Barre du haut : retour au catalogue, nom du template, tailles d'écran (aperçu responsive), ouverture à part. */

// Largeur de l'aperçu (px) ; la hauteur occupe tout l'écran, comme sur un appareil qu'on fait défiler
const ECRANS = { bureau: null, tablette: 1024, "tablette-portrait": 768, mobile: 375 };

const tpl = TEMPLATES.find((t) => t.slug === document.body.dataset.template) || TEMPLATES[0];
const iframe = document.getElementById("demo-iframe");
const cadre = document.getElementById("demo-cadre");
const boutons = [...document.querySelectorAll("[data-ecran]")];
const src = asset(tpl.demo);

document.title = `${tpl.nom} — Démo — ${SITE.nom}`;
document.getElementById("demo-nom").textContent = tpl.nom;
document.getElementById("demo-ouvrir").href = src;
iframe.src = src;
iframe.title = `Démonstration du template « ${tpl.nom} »`;

const choisir = (nom) => {
  if (!(nom in ECRANS)) nom = "bureau";
  cadre.dataset.ecran = nom;
  cadre.style.width = ECRANS[nom] ? `${ECRANS[nom]}px` : "";
  boutons.forEach((b) => b.setAttribute("aria-pressed", b.dataset.ecran === nom));
  history.replaceState(null, "", nom === "bureau" ? location.pathname : `?ecran=${nom}`);
};
boutons.forEach((b) => b.addEventListener("click", () => choisir(b.dataset.ecran)));
choisir(new URLSearchParams(location.search).get("ecran") || "bureau");
