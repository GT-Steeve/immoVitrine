/* Page d'accueil : carrousel des logements et avant/après en vedette. */

const SERVICES = [
  { icon: "🔑", titre: "Accueil & remise des clés", texte: "Check-in personnalisé ou arrivée autonome, 7j/7." },
  { icon: "🧺", titre: "Ménage & linge hôtelier", texte: "Un logement impeccable entre chaque séjour." },
  { icon: "🛠️", titre: "Travaux de valorisation", texte: "Rénovation et décoration pour augmenter vos revenus." },
  { icon: "📈", titre: "Tarification optimisée", texte: "Prix ajustés selon la saison et la demande." },
  { icon: "📸", titre: "Photos & visite 3D", texte: "Une mise en valeur professionnelle de votre bien." },
  { icon: "💬", titre: "Relation voyageurs", texte: "Réponses rapides, avis soignés, assistance pendant le séjour." },
];

// --- Hero
document.querySelector(".hero-bg").src = asset((LOGEMENTS[1] || LOGEMENTS[0]).photos[0]);

// --- Services
document.getElementById("services-list").innerHTML = SERVICES.map(
  (s) => `
    <div class="service">
      <span class="service-icon" aria-hidden="true">${s.icon}</span>
      <h3>${esc(s.titre)}</h3>
      <p class="muted">${esc(s.texte)}</p>
    </div>`
).join("");

// --- Avant / après en vedette : premier travail du premier logement
(() => {
  const l = LOGEMENTS[0];
  const t = l.travaux[0];
  if (!t) return;
  document.getElementById("vedette-desc").innerHTML = `<strong>${esc(l.nom)} — ${esc(t.titre)} :</strong> ${esc(t.description)}`;
  document.getElementById("vedette-lien").href = `pages/logement.html?l=${encodeURIComponent(l.slug)}#travaux`;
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
            <li>${l.capacite} voyageurs</li>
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

  dots.innerHTML = LOGEMENTS.map(
    (l, i) => `<button type="button" data-i="${i}" aria-label="Aller à ${esc(l.nom)}"></button>`
  ).join("");

  const goTo = (i) => {
    const card = track.children[((i % n) + n) % n];
    if (card) track.scrollTo({ left: card.offsetLeft - track.offsetLeft, behavior: "smooth" });
  };

  const updateDots = () => {
    [...dots.children].forEach((b, i) => {
      b.classList.toggle("is-active", i === active);
      b.setAttribute("aria-current", i === active);
    });
  };

  // Met à jour le point actif selon le défilement
  track.addEventListener(
    "scroll",
    () => {
      let min = Infinity;
      [...track.children].forEach((c, i) => {
        const d = Math.abs(c.offsetLeft - track.offsetLeft - track.scrollLeft);
        if (d < min) (min = d), (active = i);
      });
      updateDots();
    },
    { passive: true }
  );

  root.querySelector(".prev").addEventListener("click", () => goTo(active - 1));
  root.querySelector(".next").addEventListener("click", () => goTo(active + 1));
  dots.addEventListener("click", (e) => e.target.dataset.i && goTo(Number(e.target.dataset.i)));

  // Défilement automatique, en pause au survol ou au focus
  root.addEventListener("mouseenter", () => (paused = true));
  root.addEventListener("mouseleave", () => (paused = false));
  root.addEventListener("focusin", () => (paused = true));
  root.addEventListener("focusout", () => (paused = false));
  if (!reduceMotion()) setInterval(() => !paused && goTo(active + 1), 6000);

  updateDots();
})();
