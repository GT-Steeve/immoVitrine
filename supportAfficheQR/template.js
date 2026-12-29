/* Template « affiche QR » : affiche AFFICHE aux couleurs d'AGENCE (config.js), prête à imprimer en A4. */

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}
const pluriel = (n, un, plusieurs = un + "s") => (n > 1 ? plusieurs : un);
const A = AGENCE;
const F = AFFICHE;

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
  document.title = `Affiche — ${F.logement} · ${A.nom}`;
})();

/* ----- Contenu ----- */
const marque = A.logo ? `<img src="${esc(A.logo)}" alt="${esc(A.nom)}" class="marque-logo">` : esc(A.nom);
const chiffres = [
  F.voyageurs && `${F.voyageurs} ${pluriel(F.voyageurs, "voyageur")}`,
  F.chambres && `${F.chambres} ${pluriel(F.chambres, "chambre")}`,
  F.surface && `${F.surface} m²`,
].filter(Boolean);

let qr;
try {
  qr = qrSvg(F.lien, "#111");
} catch (e) {
  qr = `<p class="qr-erreur">${esc(e.message)}</p>`;
}
const lienCourt = String(F.lien).replace(/^https?:\/\/(www\.)?/, "").replace(/\/(index\.html)?$/, "");

document.getElementById("affiche").innerHTML = `
  <div class="outils">
    <p>Aperçu de l'affiche au format A4 : modifiez <code>config.js</code>, puis imprimez ou enregistrez en PDF.</p>
    <button type="button" class="btn" id="imprimer">Imprimer l'affiche</button>
  </div>

  <article class="feuille" aria-label="Affiche A4">
    <div class="feuille-photo">
      <img src="${esc(F.photo)}" alt="">
      <span class="feuille-marque">${marque}</span>
    </div>

    <div class="feuille-corps">
      <p class="feuille-accroche">${esc(F.accroche)}</p>
      <h1>${esc(F.logement)}</h1>
      <p class="feuille-ville">${esc(F.ville)}</p>
      ${chiffres.length ? `<p class="feuille-chiffres">${chiffres.map((c) => `<span>${esc(c)}</span>`).join("")}</p>` : ""}
      ${(F.atouts || []).length ? `<ul class="feuille-atouts">${F.atouts.map((a) => `<li>${esc(a)}</li>`).join("")}</ul>` : ""}

      <div class="feuille-qr">
        <div class="qr">${qr}</div>
        <div class="qr-texte">
          <p class="qr-appel">${esc(F.appel)}</p>
          ${F.prix ? `<p class="qr-prix">À partir de <strong>${esc(F.prix)} €</strong> / nuit</p>` : ""}
          <p class="qr-lien">${esc(lienCourt).replace(/\//g, "/<wbr>")}</p>
        </div>
      </div>
    </div>

    <footer class="feuille-pied">
      <strong>${esc(A.nom)}</strong>
      ${[A.telephone, A.email, A.site].filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join("")}
    </footer>
  </article>
`;

document.getElementById("imprimer").addEventListener("click", () => window.print());
