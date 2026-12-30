/* Template « fiche logement » : affiche LOGEMENT aux couleurs d'AGENCE (config.js). */

const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}
const pluriel = (n, un, plusieurs = un + "s") => (n > 1 ? plusieurs : un);

// Accès et alentours : une image par type (lieux/<type>.svg) ; type inconnu : lieu.svg
const TYPES_LIEUX = ["train", "metro", "bus", "voiture", "avion", "pied", "parking", "restaurant", "cafe", "marche", "commerces",
  "supermarche", "boulangerie", "parc", "culture", "sport", "sante", "plage"];
const imageLieu = (type) => `<img class="acces-image" src="${`lieux/${TYPES_LIEUX.includes(type) ? type : "lieu"}.svg`}" alt="">`;

const A = AGENCE;
const L = LOGEMENT;

/* ----- Charte du client : couleurs, polices, onglet du navigateur ----- */
(() => {
  const r = document.documentElement.style;
  const c = A.couleurs || {};
  if (c.principale) r.setProperty("--brand", c.principale);
  if (c.accent) r.setProperty("--accent", c.accent);
  if (c.fond) r.setProperty("--bg", c.fond);
  const p = A.polices || {};
  if (p.titres) r.setProperty("--font-serif", `"${p.titres}"`);
  if (p.texte) r.setProperty("--font-sans", `"${p.texte}"`);
  const familles = [...new Set([p.titres, p.texte].filter(Boolean))];
  if (familles.length) {
    const lien = document.createElement("link");
    lien.rel = "stylesheet";
    lien.href = `https://fonts.googleapis.com/css2?${familles.map((f) => `family=${encodeURIComponent(f).replace(/%20/g, "+")}:wght@400;500;600;700`).join("&")}&display=swap`;
    document.head.append(lien);
  }
  const theme = document.createElement("meta");
  theme.name = "theme-color";
  theme.content = c.principale || "#1e3d34";
  document.head.append(theme);
  document.title = `${L.nom} — ${L.ville} · ${A.nom}`;
  document.querySelector('meta[name="description"]').content = L.accroche;
})();

/* ----- Contenu ----- */
const main = document.getElementById("fiche");
const telHref = "tel:" + String(A.telephone || "").replace(/\s/g, "");
const sujet = encodeURIComponent(`Demande — ${L.nom}`);
const lienResa = A.reservation?.lien || `mailto:${A.email}?subject=${sujet}`;
const externe = /^https?:/.test(lienResa) ? ' target="_blank" rel="noopener noreferrer"' : "";
const texteResa = A.reservation?.texte || "Demander les disponibilités";
const prix = L.prixIndicatif ? `<p class="prix">à partir de <strong>${L.prixIndicatif} €</strong> / nuit</p>` : "";
const marque = A.logo
  ? `<img src="${esc(A.logo)}" alt="${esc(A.nom)}" class="marque-logo">`
  : `<span class="marque-nom">${esc(A.nom)}</span>`;

const { lat, lng } = L.position || {};
const carte = L.position
  ? {
      src: `https://www.openstreetmap.org/export/embed.html?bbox=${[lng - 0.014, lat - 0.008, lng + 0.014, lat + 0.008].join(",")}&layer=mapnik`,
      lien: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=15/${lat}/${lng}`,
    }
  : null;

const photos = L.photos || [];
const visibles = photos.slice(0, photos.length >= 5 ? 5 : Math.min(3, photos.length));
const liste = (items) =>
  items
    .map(
      (a) => `<li>
        ${imageLieu(a.type)}
        <div><strong>${esc(a.titre)}</strong><span>${esc(a.detail)}</span></div>
      </li>`
    )
    .join("");

main.innerHTML = `
  <section class="container detail-head">
    <p class="eyebrow">${esc(L.type)} · ${esc(L.ville)}, ${esc(L.quartier)}</p>
    <h1>${esc(L.nom)}</h1>
    <p class="muted">${esc(L.accroche)}</p>
  </section>

  ${
    visibles.length
      ? `<section class="container gallery" data-n="${visibles.length}">
          ${visibles
            .map(
              (p, i) => `<button type="button" class="gallery-item${i === 0 ? " gallery-main" : ""}" data-i="${i}" aria-label="Agrandir la photo ${i + 1}">
                <img src="${esc(p)}" alt="${esc(L.nom)} — photo ${i + 1}"${i ? ' loading="lazy"' : ""}>
              </button>`
            )
            .join("")}
          ${photos.length > 1 ? `<button type="button" class="gallery-tout" data-i="0">Voir les ${photos.length} photos</button>` : ""}
        </section>`
      : ""
  }

  <section class="container detail-body">
    <div>
      <ul class="facts">
        <li><strong>${L.capacite}</strong> ${pluriel(L.capacite, "voyageur")}</li>
        <li><strong>${L.chambres}</strong> ${pluriel(L.chambres, "chambre")}</li>
        <li><strong>${L.sallesDeBain}</strong> ${pluriel(L.sallesDeBain, "salle de bain", "salles de bain")}</li>
        <li><strong>${L.surface}</strong> m²</li>
      </ul>
      <p>${esc(L.description)}</p>
      ${L.equipements?.length ? `<h3>Équipements</h3><ul class="equipements">${L.equipements.map((e) => `<li>${esc(e)}</li>`).join("")}</ul>` : ""}
    </div>
    <aside class="booking-card" id="reserver">
      <div class="marque">${A.site ? `<a href="${esc(A.site)}" target="_blank" rel="noopener noreferrer">${marque}</a>` : marque}</div>
      ${prix}
      <p class="muted small">Disponibilités et réservation :</p>
      <a class="btn btn-block" href="${esc(lienResa)}"${externe}>${esc(texteResa)}</a>
      ${A.telephone ? `<a class="btn btn-outline btn-block" href="${esc(telHref)}">${esc(A.telephone)}</a>` : ""}
      ${A.email && A.reservation?.lien ? `<a class="booking-mail" href="mailto:${esc(A.email)}?subject=${sujet}">${esc(A.email)}</a>` : ""}
      ${A.mentionMaisonCle ? `<p class="mention">Fiche réalisée avec Maison Clé</p>` : ""}
    </aside>
  </section>

  ${
    L.plan
      ? `<section class="section section-alt">
          <div class="container">
            <header class="section-head">
              <p class="eyebrow">Plan en 3D</p>
              <h2>Le logement, pièce par pièce</h2>
              <p class="muted">Le plan vu de dessus se redessine en 3D. Faites-le tourner pour découvrir chaque pièce.</p>
            </header>
            <div id="plan-3d"></div>
          </div>
        </section>`
      : ""
  }

  ${
    carte || L.acces?.length || L.alentours?.length
      ? `<section class="section">
          <div class="container">
            <header class="section-head">
              <p class="eyebrow">Localisation</p>
              <h2>Accès & alentours</h2>
            </header>
            <div class="map-grid">
              ${
                carte
                  ? `<div class="map-frame">
                      <iframe src="${carte.src}" title="Plan du quartier — ${esc(L.nom)}" loading="lazy"></iframe>
                      <span class="map-zone" aria-hidden="true"></span>
                      <a class="map-open" href="${carte.lien}" target="_blank" rel="noopener noreferrer">Agrandir la carte ↗</a>
                    </div>`
                  : ""
              }
              <div>
                <p class="map-note">📍 ${esc(L.quartier)}, ${esc(L.ville)} — zone approximative. L'adresse exacte vous est transmise après confirmation de la réservation.</p>
                ${L.acces?.length ? `<h3 class="acces-titre">Se rendre au logement</h3><ul class="acces-list">${liste(L.acces)}</ul>` : ""}
              </div>
            </div>
            ${L.alentours?.length ? `<h3 class="acces-titre alentours-titre">À proximité</h3><ul class="alentours">${liste(L.alentours)}</ul>` : ""}
          </div>
        </section>`
      : ""
  }

  <div class="barre-resa" aria-hidden="true">
    <div>${L.prixIndicatif ? `<strong>${L.prixIndicatif} €</strong> / nuit` : esc(L.nom)}</div>
    <a class="btn btn-small" href="${esc(lienResa)}"${externe} tabindex="-1">${esc(texteResa)}</a>
  </div>`;

/* ----- Plan 2D / 3D ----- */
if (L.plan) document.getElementById("plan-3d").append(createPlan3D(L.plan, L.nom));

/* ----- Photos en grand : flèches, clavier, glisser sur mobile ----- */
if (photos.length) {
  const visio = document.createElement("div");
  visio.className = "visio";
  visio.hidden = true;
  visio.setAttribute("role", "dialog");
  visio.setAttribute("aria-modal", "true");
  visio.setAttribute("aria-label", `Photos — ${L.nom}`);
  visio.innerHTML = `
    <button type="button" class="visio-fermer" aria-label="Fermer">✕</button>
    <button type="button" class="visio-nav visio-prec" aria-label="Photo précédente">‹</button>
    <figure><img alt=""><figcaption></figcaption></figure>
    <button type="button" class="visio-nav visio-suiv" aria-label="Photo suivante">›</button>`;
  document.body.append(visio);
  const img = visio.querySelector("img");
  const legende = visio.querySelector("figcaption");
  let n = 0;
  let retour = null;
  const montrer = (i) => {
    n = (i + photos.length) % photos.length;
    img.src = photos[n];
    img.alt = `${L.nom} — photo ${n + 1}`;
    legende.textContent = `${n + 1} / ${photos.length}`;
  };
  const ouvrir = (i, depuis) => {
    retour = depuis;
    montrer(i);
    visio.hidden = false;
    document.documentElement.classList.add("page-figee");
    visio.querySelector(".visio-fermer").focus();
  };
  const fermer = () => {
    visio.hidden = true;
    document.documentElement.classList.remove("page-figee");
    retour?.focus();
  };
  main.querySelectorAll("[data-i]").forEach((b) => b.addEventListener("click", () => ouvrir(Number(b.dataset.i), b)));
  visio.querySelector(".visio-fermer").addEventListener("click", fermer);
  visio.querySelector(".visio-prec").addEventListener("click", () => montrer(n - 1));
  visio.querySelector(".visio-suiv").addEventListener("click", () => montrer(n + 1));
  visio.addEventListener("click", (e) => e.target === visio && fermer());
  document.addEventListener("keydown", (e) => {
    if (visio.hidden) return;
    if (e.key === "Escape") fermer();
    else if (e.key === "ArrowLeft") montrer(n - 1);
    else if (e.key === "ArrowRight") montrer(n + 1);
  });
  let x0 = null;
  visio.addEventListener("pointerdown", (e) => (x0 = e.clientX));
  visio.addEventListener("pointerup", (e) => {
    if (x0 !== null && Math.abs(e.clientX - x0) > 50) montrer(n + (e.clientX < x0 ? 1 : -1));
    x0 = null;
  });
  if (photos.length < 2) visio.querySelectorAll(".visio-nav").forEach((b) => (b.hidden = true));
}

/* ----- Mobile : barre de réservation en bas d'écran tant que la carte de réservation n'est pas visible ----- */
(() => {
  const barre = main.querySelector(".barre-resa");
  const carteResa = document.getElementById("reserver");
  let carteVue = false;
  const maj = () => barre.classList.toggle("is-visible", !carteVue && scrollY > 300);
  new IntersectionObserver(([e]) => ((carteVue = e.isIntersecting), maj())).observe(carteResa);
  addEventListener("scroll", maj, { passive: true });
})();
