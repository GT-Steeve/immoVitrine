/* Template « mini-site propriétaire » : présente le logement de SITE_CLIENT pièce par pièce, aux couleurs d'AGENCE (config.js). */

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
  theme.content = c.principale || "#8a4b2f";
  document.head.append(theme);
  document.title = `${L.nom} — ${A.nom}`;
  document.querySelector('meta[name="description"]').content = S.accroche;
})();

/* ----- Contenu ----- */
const marque = A.logo ? `<img src="${esc(A.logo)}" alt="${esc(A.nom)}" class="marque-logo">` : esc(A.nom);
const demande = (nom) => `mailto:${A.email}?subject=${encodeURIComponent(`Demande de réservation — ${nom}`)}`;

document.getElementById("site").innerHTML = `
  <header class="entete">
    <div class="conteneur entete-inner">
      <a href="#haut" class="marque">${marque}</a>
      <nav class="menu" aria-label="Menu">
        <a href="#pieces">Les pièces</a>
        <a href="#direct">Réserver en direct</a>
        <a href="#contact" class="btn btn-petit">Contact</a>
      </nav>
    </div>
  </header>

  <main id="haut">
    <section class="accueil">
      <img src="${esc(S.photo)}" alt="" class="accueil-photo">
      <div class="accueil-voile"></div>
      <div class="conteneur accueil-texte">
        <h1>${esc(S.accroche)}</h1>
        <a href="#pieces" class="btn">Voir les pièces</a>
      </div>
    </section>

    <section id="pieces" class="conteneur section">
      <header class="section-tete">
        <h2>Les pièces</h2>
        <p>${esc(S.presentation)}</p>
      </header>
      <div class="grille">
        ${S.pieces
          .map(
            (p) => `<article class="piece">
              <div class="piece-photo"><img src="${esc(p.photo)}" alt="${esc(p.nom)}" loading="lazy"></div>
              <div class="piece-corps">
                <h3>${esc(p.nom)}</h3>
                <p>${esc(p.description)}</p>
                <ul class="atouts">${(p.details || []).map((a) => `<li>${esc(a)}</li>`).join("")}</ul>
              </div>
            </article>`
          )
          .join("")}
      </div>
      <div class="resa">
        <div>
          <p class="resa-ville">${esc(L.ville)}</p>
          <h3>${esc(L.nom)}</h3>
          <p class="resa-infos">${L.voyageurs} ${pluriel(L.voyageurs, "voyageur")} · ${L.chambres} ${pluriel(L.chambres, "chambre")} · ${L.surface} m²</p>
        </div>
        <div class="resa-action">
          <p class="resa-prix"><strong>${L.prix} €</strong> / nuit</p>
          <a class="btn" href="${esc(L.lien || demande(L.nom))}"${/^https?:/.test(L.lien) ? ' target="_blank" rel="noopener noreferrer"' : ""}>${L.lien ? "Voir et réserver" : "Demander les disponibilités"}</a>
        </div>
      </div>
    </section>

    <section id="direct" class="direct">
      <div class="conteneur">
        <h2>Pourquoi réserver en direct ?</h2>
        <div class="arguments">
          ${S.arguments.map((a) => `<div class="argument"><span aria-hidden="true">${a.icone}</span><h3>${esc(a.titre)}</h3><p>${esc(a.texte)}</p></div>`).join("")}
        </div>
      </div>
    </section>

    <section id="contact" class="conteneur section contact">
      <h2>Une question, une réservation ?</h2>
      <p>Écrivez-moi ou appelez-moi : je réponds rapidement.</p>
      <div class="contact-boutons">
        <a class="btn" href="mailto:${esc(A.email)}">${esc(A.email)}</a>
        <a class="btn btn-contour" href="tel:${esc(A.telephone.replace(/\s/g, ""))}">${esc(A.telephone)}</a>
      </div>
    </section>
  </main>

  <footer class="pied">
    <div class="conteneur">© ${new Date().getFullYear()} ${esc(A.nom)}</div>
  </footer>`;

/* ----- En-tête : fond plein une fois la photo d'accueil dépassée ----- */
(() => {
  const entete = document.querySelector(".entete");
  const maj = () => entete.classList.toggle("is-plein", scrollY > 40);
  addEventListener("scroll", maj, { passive: true });
  maj();
})();
