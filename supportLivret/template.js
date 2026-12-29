/* Template « livret d'accueil » : affiche LIVRET aux couleurs d'AGENCE (config.js). */

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}
const tel = (n) => "tel:" + String(n).replace(/\s/g, "");
const ICONES = {
  restaurant: "🍽️", cafe: "☕", marche: "🧺", boulangerie: "🥖", supermarche: "🛒",
  parc: "🌳", culture: "🏛️", sante: "💊", transport: "🚇",
};

const A = AGENCE;
const L = LIVRET;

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
    lien.href = `https://fonts.googleapis.com/css2?${familles.map((f) => `family=${encodeURIComponent(f).replace(/%20/g, "+")}:wght@400;500;600;700`).join("&")}&display=swap`;
    document.head.append(lien);
  }
  const theme = document.createElement("meta");
  theme.name = "theme-color";
  theme.content = c.principale || "#3d5a4a";
  document.head.append(theme);
  document.title = `Livret d'accueil — ${L.logement}`;
})();

/* ----- Contenu ----- */
const SECTIONS = [
  ["arrivee", "Arrivée"],
  ["wifi", "Wi-Fi"],
  ["pratique", "Infos pratiques"],
  ["regles", "Règles"],
  ["adresses", "Bonnes adresses"],
  ["urgences", "Urgences"],
];
const marque = A.logo ? `<img src="${esc(A.logo)}" alt="${esc(A.nom)}" class="marque-logo">` : esc(A.nom);

document.getElementById("livret").innerHTML = `
  <header class="couverture">
    <img class="couverture-photo" src="${esc(L.photo)}" alt="">
    <div class="couverture-voile"></div>
    <div class="couverture-texte">
      <p class="marque">${marque}</p>
      <p class="surtitre">Livret d'accueil</p>
      <h1>${esc(L.logement)}</h1>
      <p class="ville">${esc(L.ville)}</p>
    </div>
  </header>

  <nav class="sommaire" aria-label="Sommaire du livret">
    <div class="sommaire-defile">${SECTIONS.map(([id, nom]) => `<a href="#${id}">${nom}</a>`).join("")}</div>
  </nav>

  <div class="page">
    <section class="bienvenue">
      <h2>Bienvenue !</h2>
      <p>${esc(L.bienvenue)}</p>
      <div class="horaires">
        <div><span>Arrivée</span><strong>${esc(L.arrivee)}</strong></div>
        <div><span>Départ</span><strong>${esc(L.depart)}</strong></div>
      </div>
    </section>

    <section id="arrivee" class="bloc">
      <h2><span aria-hidden="true">🔑</span> Arrivée et départ</h2>
      <ol class="etapes">${L.acces.map((e) => `<li>${esc(e)}</li>`).join("")}</ol>
    </section>

    <section id="wifi" class="bloc">
      <h2><span aria-hidden="true">📶</span> Wi-Fi</h2>
      <div class="wifi">
        <div><span>Réseau</span><strong>${esc(L.wifi.reseau)}</strong></div>
        <div><span>Mot de passe</span><strong class="mdp">${esc(L.wifi.motDePasse)}</strong></div>
        <button type="button" class="copier" data-copie="${esc(L.wifi.motDePasse)}">Copier le mot de passe</button>
      </div>
    </section>

    <section id="pratique" class="bloc">
      <h2><span aria-hidden="true">🛋️</span> Infos pratiques</h2>
      <div class="questions">
        ${L.pratique.map((q) => `<details><summary>${esc(q.titre)}</summary><p>${esc(q.texte)}</p></details>`).join("")}
      </div>
    </section>

    <section id="regles" class="bloc">
      <h2><span aria-hidden="true">📋</span> Règles de la maison</h2>
      <ul class="regles">${L.regles.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>
    </section>

    <section id="adresses" class="bloc">
      <h2><span aria-hidden="true">📍</span> Nos bonnes adresses</h2>
      <ul class="adresses">
        ${L.adresses
          .map((a) => `<li><span class="adresse-icone" aria-hidden="true">${ICONES[a.type] || "📍"}</span><div><strong>${esc(a.nom)}</strong><span>${esc(a.detail)}</span></div></li>`)
          .join("")}
      </ul>
    </section>

    <section id="urgences" class="bloc">
      <h2><span aria-hidden="true">🆘</span> Numéros utiles</h2>
      <ul class="urgences">
        ${L.urgences.map((u) => `<li><span>${esc(u.nom)}</span><a href="${esc(tel(u.numero))}">${esc(u.numero)}</a></li>`).join("")}
      </ul>
    </section>

    <section class="contact">
      <p>Une question pendant votre séjour ?</p>
      <div class="contact-boutons">
        <a class="btn" href="${esc(tel(A.telephone))}">Appeler ${esc(A.nom)}</a>
        <a class="btn btn-clair" href="mailto:${esc(A.email)}?subject=${encodeURIComponent(`Séjour — ${L.logement}`)}">Écrire un e-mail</a>
      </div>
      <p class="bon-sejour">Bon séjour !</p>
    </section>
  </div>`;

/* ----- Copier le mot de passe Wi-Fi ----- */
document.querySelectorAll("[data-copie]").forEach((b) =>
  b.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(b.dataset.copie);
      b.textContent = "Mot de passe copié ✓";
    } catch {
      b.textContent = "Copie impossible : sélectionnez le mot de passe";
    }
    setTimeout(() => (b.textContent = "Copier le mot de passe"), 2500);
  })
);

/* ----- Sommaire : onglet de la section en cours de lecture ----- */
(() => {
  const liens = [...document.querySelectorAll(".sommaire a")];
  const vues = new Map();
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => vues.set(e.target.id, e.isIntersecting));
      const actif = SECTIONS.find(([id]) => vues.get(id))?.[0];
      liens.forEach((a) => {
        const oui = a.getAttribute("href") === `#${actif}`;
        a.classList.toggle("is-actif", oui);
        // Fait défiler la barre du sommaire seule (jamais la page) pour garder l'onglet visible
        if (oui) a.parentElement.scrollTo({ left: a.offsetLeft - 16, behavior: "smooth" });
      });
    },
    { rootMargin: "-90px 0px -55% 0px" }
  );
  SECTIONS.forEach(([id]) => io.observe(document.getElementById(id)));
})();
