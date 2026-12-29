/* Page d'accueil : carrousel des logements et avant/après en vedette. */

// Textes de l'accueil : content/contenu.json (« accueil »), modifiables dans l'administration.
// Le HTML garde une version de secours, remplacée ici par le contenu.
const ACCUEIL = CONTENU.accueil || {};
const valeur = (chemin) => chemin.split(".").reduce((o, k) => o?.[k], ACCUEIL);
// (enrichi() : **gras** et retours à la ligne, défini dans js/main.js)
document.querySelectorAll("[data-accueil]").forEach((el) => {
  const v = valeur(el.dataset.accueil);
  if (typeof v === "string" && v.trim()) el.innerHTML = enrichi(v);
});
const SERVICES = ACCUEIL.services?.liste || [];
const proprio = ACCUEIL.proprietaires || {};
if (proprio.points?.length)
  document.getElementById("proprietaires-points").innerHTML = proprio.points
    .map((p, i) => `<li data-edit="accueil.proprietaires.points.${i}">${enrichi(p)}</li>`)
    .join("");
if (proprio.chiffres?.length)
  document.getElementById("proprietaires-chiffres").innerHTML = proprio.chiffres
    .map((c, i) => `<div><strong data-edit="accueil.proprietaires.chiffres.${i}.valeur">${esc(c.valeur)}</strong><span data-edit="accueil.proprietaires.chiffres.${i}.texte">${esc(c.texte)}</span></div>`)
    .join("");

// --- Hero
const photoAccueil = LOGEMENTS.find((l) => l.photos.length)?.photos[0];
if (photoAccueil) document.querySelector(".hero-bg").src = asset(photoAccueil);

// --- Services
// (data-edit / data-edit-photo : repères de l'éditeur visuel de l'administration, sans effet sur le site)
document.getElementById("services-list").innerHTML = SERVICES.map(
  (s, i) => `
    <div class="service">
      <span class="service-icon" aria-hidden="true" data-edit="accueil.services.liste.${i}.icone">${esc(s.icone || "")}</span>
      <h3 data-edit="accueil.services.liste.${i}.titre">${esc(s.titre)}</h3>
      <p class="muted" data-edit="accueil.services.liste.${i}.texte">${esc(s.texte)}</p>
      ${s.lien ? `<a class="service-lien" href="${esc(s.lien)}">Découvrir →</a>` : ""}
    </div>`
).join("");

// --- Templates : une mini-carte par template, vers sa démo
document.getElementById("templates-mini").innerHTML = TEMPLATES
  .filter((t) => !t.masque)
  .sort((a, b) => TEMPLATE_CATEGORIES.indexOf(a.categorie) - TEMPLATE_CATEGORIES.indexOf(b.categorie))
  .map(
  (t) => `
    <a class="template-mini" href="pages/${t.page}">
      <span class="template-mini-vignette"><img src="${esc(asset(t.vignette))}" alt="" loading="lazy"></span>
      <span class="template-mini-cat" data-texte="visibilite.rubriques.${ancreCategorie(t.categorie)}">${esc(libelleCategorie(t.categorie))}</span>
      <strong data-texte="visibilite.templates.${t.slug}.nom">${esc(t.nom)}</strong>
      <span class="template-mini-demo">Voir la démo →</span>
    </a>`
).join("");

// --- Avant / après en vedette : premier travail du premier logement
(() => {
  const l = LOGEMENTS.find((x) => x.travaux.length);
  const t = l?.travaux[0];
  if (!t) return;
  const chemin = `logements.${l.slug}.travaux.0`;
  document.getElementById("vedette-desc").innerHTML =
    `<strong><span data-edit="logements.${l.slug}.nom">${esc(l.nom)}</span> — <span data-edit="${chemin}.titre">${esc(t.titre)}</span> :</strong> ` +
    `<span data-edit="${chemin}.description">${esc(t.description)}</span>`;
  document.getElementById("vedette-ba").append(createBeforeAfter({ ...t, alt: l.nom, chemin }));
})();

// --- Carrousel
(() => {
  const root = document.getElementById("carousel");
  const track = root.querySelector(".carousel-track");
  const dots = root.querySelector(".carousel-dots");
  const n = LOGEMENTS.length;
  let active = 0;
  let paused = false;

  track.innerHTML = LOGEMENTS.map(carteLogement).join("");

  // Pagination par page visible : 3 cartes par page sur ordinateur, 2 sur tablette, 1 sur mobile.
  // La dernière page est calée sur la fin de la liste (ex. 5 logements par 3 : pages 1–3 puis 3–5).
  const compteur = root.querySelector(".carousel-count");
  let parPage = 1, pages = 1;

  const mesure = () => {
    const carte = track.children[0];
    const pas = track.children[1] ? track.children[1].offsetLeft - carte.offsetLeft : carte.offsetWidth;
    parPage = Math.max(1, Math.round((track.clientWidth + (pas - carte.offsetWidth)) / pas));
    pages = Math.ceil(n / parPage);
    dots.innerHTML = Array.from(
      { length: pages },
      (_, p) => `<button type="button" data-p="${p}" aria-label="Page ${p + 1} sur ${pages}"></button>`
    ).join("");
    root.querySelector(".carousel-controls").hidden = pages < 2;
    majIndicateur();
  };

  // Première carte de la page p (la dernière page montre les dernières cartes)
  const debutPage = (p) => Math.min(p * parPage, n - parPage);

  const allerPage = (p) => {
    const carte = track.children[debutPage(((p % pages) + pages) % pages)];
    track.scrollTo({ left: carte.offsetLeft - track.children[0].offsetLeft, behavior: reduceMotion() ? "auto" : "smooth" });
  };

  const majIndicateur = () => {
    const max = track.scrollWidth - track.clientWidth;
    const pas = track.children[1] ? track.children[1].offsetLeft - track.children[0].offsetLeft : 1;
    const premiere = track.scrollLeft >= max - 4 ? n - parPage : Math.round(track.scrollLeft / pas);
    active = track.scrollLeft >= max - 4 ? pages - 1 : Math.min(pages - 1, Math.round(premiere / parPage));
    [...dots.children].forEach((b, p) => {
      b.classList.toggle("is-active", p === active);
      b.setAttribute("aria-current", p === active ? "true" : "false");
    });
    const de = Math.max(1, premiere + 1), a = Math.min(n, premiere + parPage);
    compteur.textContent = parPage === 1 ? `${de} sur ${n}` : `${de}–${a} sur ${n}`;
  };

  let rafScroll = null;
  track.addEventListener(
    "scroll",
    () => {
      cancelAnimationFrame(rafScroll);
      rafScroll = requestAnimationFrame(majIndicateur);
    },
    { passive: true }
  );
  window.addEventListener("resize", mesure);

  root.querySelector(".prev").addEventListener("click", () => allerPage(active - 1));
  root.querySelector(".next").addEventListener("click", () => allerPage(active + 1));
  dots.addEventListener("click", (e) => e.target.dataset.p && allerPage(Number(e.target.dataset.p)));

  // Défilement automatique de page en page (retour au début après la dernière), en pause au survol ou au focus
  root.addEventListener("mouseenter", () => (paused = true));
  root.addEventListener("mouseleave", () => (paused = false));
  root.addEventListener("focusin", () => (paused = true));
  root.addEventListener("focusout", () => (paused = false));
  if (!reduceMotion()) setInterval(() => !paused && pages > 1 && allerPage(active + 1), 6000);

  mesure();
})();
