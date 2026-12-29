/* Page d'accueil : carrousel des logements et avant/après en vedette. */

const SERVICES = [
  { icon: "🔑", titre: "Accueil & remise des clés", texte: "Check-in personnalisé ou arrivée autonome, 7j/7." },
  { icon: "🧺", titre: "Ménage & linge hôtelier", texte: "Un logement impeccable entre chaque séjour." },
  { icon: "🛠️", titre: "Travaux de valorisation", texte: "Rénovation et décoration pour augmenter vos revenus." },
  { icon: "📈", titre: "Tarification optimisée", texte: "Prix ajustés selon la saison et la demande." },
  { icon: "📸", titre: "Photos & plan 3D", texte: "Une mise en valeur professionnelle de votre bien." },
  { icon: "💬", titre: "Relation voyageurs", texte: "Réponses rapides, avis soignés, assistance pendant le séjour." },
  {
    icon: "🌐",
    titre: "Visibilité en ligne",
    texte: "Propriétaires, gagnez en visibilité pour mieux remplir votre bien : mini-site, livret d’accueil ou affiche QR à vos couleurs.",
    lien: "pages/visibilite.html",
  },
];

// --- Hero
document.querySelector(".hero-bg").src = asset(LOGEMENTS[0].photos[0]);

// --- Services
document.getElementById("services-list").innerHTML = SERVICES.map(
  (s) => `
    <div class="service">
      <span class="service-icon" aria-hidden="true">${s.icon}</span>
      <h3>${esc(s.titre)}</h3>
      <p class="muted">${esc(s.texte)}</p>
      ${s.lien ? `<a class="service-lien" href="${s.lien}">Découvrir →</a>` : ""}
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
      <span class="template-mini-cat">${esc(t.categorie)}</span>
      <strong>${esc(t.nom)}</strong>
      <span class="template-mini-demo">Voir la démo →</span>
    </a>`
).join("");

// --- Avant / après en vedette : premier travail du premier logement
(() => {
  const l = LOGEMENTS[0];
  const t = l.travaux[0];
  if (!t) return;
  document.getElementById("vedette-desc").innerHTML = `<strong>${esc(l.nom)} — ${esc(t.titre)} :</strong> ${esc(t.description)}`;
  document.getElementById("vedette-lien").href = `pages/travaux.html?l=${encodeURIComponent(l.slug)}&t=1`;
  document.getElementById("vedette-ba").append(createBeforeAfter({ ...t, alt: l.nom }));
})();

// --- Carrousel
(() => {
  const root = document.getElementById("carousel");
  const track = root.querySelector(".carousel-track");
  const dots = root.querySelector(".carousel-dots");
  const n = LOGEMENTS.length;
  let active = 0;
  let paused = false;

  track.innerHTML = LOGEMENTS.map(
    (l) => `
    <article class="card">
      <a href="pages/logement.html?l=${encodeURIComponent(l.slug)}" class="card-link">
        <div class="card-media">
          <img src="${esc(asset(l.photos[0]))}" alt="${esc(l.nom)}" loading="lazy">
          <span class="card-tag">${esc(l.type)}</span>
        </div>
        <div class="card-body">
          <p class="card-place">${esc(l.ville)} · ${esc(l.quartier)}</p>
          <h3>${esc(l.nom)}</h3>
          <p class="card-pitch">${esc(l.accroche)}</p>
          <ul class="card-facts">
            <li>${l.capacite} ${pluriel(l.capacite, "voyageur")}</li>
            <li>${l.chambres} ch.</li>
            <li>${l.surface} m²</li>
          </ul>
          <div class="card-foot">
            <span>dès <strong>${l.prixIndicatif} €</strong> / nuit</span>
            <span class="card-cta">Découvrir →</span>
          </div>
        </div>
      </a>
    </article>`
  ).join("");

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
