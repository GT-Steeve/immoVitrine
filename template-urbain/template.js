/* Template « mini-site Urbain » : présente le logement de SITE_CLIENT pièce par pièce (onglets), aux couleurs d'AGENCE (config.js). */

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}
const pluriel = (n, un, plusieurs = un + "s") => (n > 1 ? plusieurs : un);
const A = AGENCE;
const S = SITE_CLIENT;
const L = S.logement;

/* ----- Charte du client ----- */
(() => {
  const r = document.documentElement.style;
  const c = A.couleurs || {};
  if (c.principale) r.setProperty("--brand", c.principale);
  if (c.accent) r.setProperty("--accent", c.accent);
  if (c.fond) r.setProperty("--bg", c.fond);
  const p = A.polices || {};
  if (p.titres) r.setProperty("--font-titres", `"${p.titres}"`);
  if (p.texte) r.setProperty("--font-texte", `"${p.texte}"`);
  const familles = [...new Set([p.titres, p.texte].filter(Boolean))];
  if (familles.length) {
    const lien = document.createElement("link");
    lien.rel = "stylesheet";
    lien.href = `https://fonts.googleapis.com/css2?${familles
      .map((f) => `family=${encodeURIComponent(f).replace(/%20/g, "+")}${/Display$/.test(f) ? "" : ":wght@400;500;600;700"}`)
      .join("&")}&display=swap`;
    document.head.append(lien);
  }
  const theme = document.createElement("meta");
  theme.name = "theme-color";
  theme.content = c.principale || "#17191e";
  document.head.append(theme);
  document.title = `${L.nom} — ${L.ville}`;
  document.querySelector('meta[name="description"]').content = S.sousTitre;
})();

/* ----- Contenu ----- */
const marque = A.logo ? `<img src="${esc(A.logo)}" alt="${esc(A.nom)}" class="marque-logo">` : esc(A.nom);
const lienResa = esc(L.lien || `mailto:${A.email}?subject=${encodeURIComponent(`Demande de réservation — ${L.nom}`)}`);
const cible = /^https?:/.test(L.lien) ? ' target="_blank" rel="noopener noreferrer"' : "";
const texteResa = L.lien ? "Voir et réserver" : "Demander les disponibilités";
const chiffres = [
  L.voyageurs && `${L.voyageurs} ${pluriel(L.voyageurs, "voyageur")}`,
  L.chambres && `${L.chambres} ${pluriel(L.chambres, "chambre")}`,
  L.surface && `${L.surface} m²`,
  L.ville,
].filter(Boolean);

document.getElementById("site").innerHTML = `
  <header class="entete">
    <a href="#haut" class="marque">${marque}</a>
    <nav class="menu" aria-label="Menu">
      <a href="#pieces">Pièces</a>
      <a href="#quartier">Quartier</a>
      <a href="#reserver" class="menu-resa">Réserver</a>
    </nav>
  </header>

  <main id="haut">
    <section class="accueil">
      <div class="conteneur">
        <h1>${esc(S.accroche)}</h1>
        <p class="accueil-sous">${esc(S.sousTitre)}</p>
      </div>
      <div class="accueil-photo"><img src="${esc(S.photo)}" alt="${esc(L.nom)}"></div>
      <ul class="bandeau conteneur">${chiffres.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
    </section>

    <section id="pieces" class="pieces conteneur">
      <div class="pieces-tete">
        <h2>Pièce par pièce</h2>
        <div class="onglets" role="tablist" aria-label="Pièces">
          ${S.pieces.map((p, i) => `<button type="button" role="tab" id="onglet-${i}" aria-controls="piece-${i}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${esc(p.nom)}</button>`).join("")}
        </div>
      </div>
      ${S.pieces
        .map(
          (p, i) => `<article class="piece" role="tabpanel" id="piece-${i}" aria-labelledby="onglet-${i}"${i ? " hidden" : ""}>
            <div class="piece-photo"><img src="${esc(p.photo)}" alt="${esc(p.nom)}"${i ? ' loading="lazy"' : ""}></div>
            <div class="piece-texte">
              <span class="piece-num">${String(i + 1).padStart(2, "0")} / ${String(S.pieces.length).padStart(2, "0")}</span>
              <h3>${esc(p.nom)}</h3>
              <p>${esc(p.description)}</p>
              <ul>${(p.details || []).map((d) => `<li>${esc(d)}</li>`).join("")}</ul>
            </div>
          </article>`
        )
        .join("")}
    </section>

    <section id="quartier" class="quartier">
      <div class="conteneur">
        <h2>Le quartier, à pied</h2>
        <ul class="quartier-liste">${S.quartier.map((q) => `<li><span class="quartier-temps">${esc(q.temps)}</span><strong>${esc(q.titre)}</strong></li>`).join("")}</ul>
      </div>
    </section>

    <section id="reserver" class="reserver conteneur">
      <div>
        <h2>${esc(L.nom)}, en direct.</h2>
        <p>À partir de <strong>${esc(L.prix)} €</strong> / nuit · sans frais de plateforme</p>
      </div>
      <div class="reserver-boutons">
        <a class="btn" href="${lienResa}"${cible}>${texteResa} →</a>
        <a class="btn btn-contour" href="tel:${esc(A.telephone.replace(/\s/g, ""))}">${esc(A.telephone)}</a>
      </div>
    </section>
  </main>

  <footer class="pied conteneur">
    <span>${esc(A.nom)}</span>
    <a href="mailto:${esc(A.email)}">${esc(A.email)}</a>
    <span>© ${new Date().getFullYear()}</span>
  </footer>`;

/* ----- Onglets des pièces (clic et flèches du clavier) ----- */
(() => {
  const onglets = [...document.querySelectorAll('[role="tab"]')];
  const panneaux = [...document.querySelectorAll('[role="tabpanel"]')];
  const choisir = (i, focus) => {
    onglets.forEach((o, k) => {
      o.setAttribute("aria-selected", k === i);
      o.tabIndex = k === i ? 0 : -1;
      panneaux[k].hidden = k !== i;
    });
    if (focus) onglets[i].focus();
  };
  onglets.forEach((o, i) => {
    o.addEventListener("click", () => choisir(i));
    o.addEventListener("keydown", (e) => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (d) choisir((i + d + onglets.length) % onglets.length, true);
    });
  });
})();
