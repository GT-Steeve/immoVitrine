/* Template « mini-site Nature » : présente le logement de SITE_CLIENT pièce par pièce, aux couleurs d'AGENCE (config.js). */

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
  theme.content = c.principale || "#4f6146";
  document.head.append(theme);
  document.title = `${L.nom} — ${S.surtitre}`;
  document.querySelector('meta[name="description"]').content = S.accroche;
})();

/* ----- Contenu ----- */
const marque = A.logo ? `<img src="${esc(A.logo)}" alt="${esc(A.nom)}" class="marque-logo">` : esc(A.nom);
const lienResa = esc(L.lien || `mailto:${A.email}?subject=${encodeURIComponent(`Demande de réservation — ${L.nom}`)}`);
const cible = /^https?:/.test(L.lien) ? ' target="_blank" rel="noopener noreferrer"' : "";
const texteResa = L.lien ? "Voir et réserver" : "Demander les disponibilités";
const chiffres = [
  [L.voyageurs, pluriel(L.voyageurs, "voyageur")],
  [L.chambres, pluriel(L.chambres, "chambre")],
  [L.surface, "m²"],
].filter(([n]) => n);

document.getElementById("site").innerHTML = `
  <header class="entete">
    <a href="#haut" class="marque">${marque}</a>
    <nav class="menu" aria-label="Menu">
      <a href="#maison">La maison</a>
      <a href="#pieces">Les pièces</a>
      <a href="#environs">Les environs</a>
      <a href="#reserver">Réserver</a>
    </nav>
  </header>

  <main id="haut">
    <section class="accueil conteneur">
      <div class="accueil-texte">
        <p class="surtitre">${esc(S.surtitre)}</p>
        <h1>${esc(S.accroche)}</h1>
        <a href="#pieces" class="btn">Visiter la maison</a>
      </div>
      <div class="arche"><img src="${esc(S.photo)}" alt="${esc(L.nom)}"></div>
    </section>

    <section id="maison" class="maison conteneur">
      <p class="maison-texte">${esc(S.presentation)}</p>
      <ul class="chiffres">${chiffres.map(([n, t]) => `<li><strong>${esc(n)}</strong><span>${esc(t)}</span></li>`).join("")}</ul>
    </section>

    <section id="pieces" class="pieces conteneur">
      <h2>Les pièces</h2>
      ${S.pieces
        .map(
          (p, i) => `<article class="piece">
            <div class="piece-photo"><img src="${esc(p.photo)}" alt="${esc(p.nom)}" loading="lazy"></div>
            <div class="piece-texte">
              <span class="piece-num">${String(i + 1).padStart(2, "0")}</span>
              <h3>${esc(p.nom)}</h3>
              <p>${esc(p.description)}</p>
              <ul>${(p.details || []).map((d) => `<li>${esc(d)}</li>`).join("")}</ul>
            </div>
          </article>`
        )
        .join("")}
    </section>

    <section id="environs" class="environs">
      <div class="conteneur">
        <h2>Les environs</h2>
        <ul class="environs-liste">${S.environs.map((e) => `<li><strong>${esc(e.titre)}</strong><span>${esc(e.detail)}</span></li>`).join("")}</ul>
      </div>
    </section>

    <section id="reserver" class="reserver conteneur">
      <h2>Venez séjourner à ${esc(L.nom)}</h2>
      <p>À partir de <strong>${esc(L.prix)} €</strong> la nuit. Réservez en direct, sans frais de plateforme.</p>
      <div class="reserver-boutons">
        <a class="btn" href="${lienResa}"${cible}>${texteResa}</a>
        <a class="btn btn-contour" href="tel:${esc(A.telephone.replace(/\s/g, ""))}">${esc(A.telephone)}</a>
      </div>
    </section>
  </main>

  <footer class="pied">
    <span class="pied-marque">${esc(A.nom)}</span>
    <a href="mailto:${esc(A.email)}">${esc(A.email)}</a>
    <span>© ${new Date().getFullYear()}</span>
  </footer>`;
