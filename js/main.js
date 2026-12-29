/* Fonctions communes à toutes les pages : en-tête, pied de page, comparateur avant/après. */

const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Échappe le texte inséré dans le HTML. */
function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

/** Accorde un mot avec un nombre : pluriel(1, "chambre") → "chambre", pluriel(2, "chambre") → "chambres". */
const pluriel = (n, un, plusieurs = un + "s") => (n > 1 ? plusieurs : un);

const telHref = () => "tel:" + SITE.telephone.replace(/\s/g, "");

/** Préfixe vers la racine du site : "../" depuis les pages du dossier pages/, "" depuis l'accueil. */
const ROOT = /\/pages\//.test(location.pathname) ? "../" : "";

/** Chemin d'une ressource locale (ex. "img/loft.jpg") valable depuis n'importe quelle page. Les URL complètes restent inchangées. */
const asset = (p) => (/^([a-z]+:|\/|#)/i.test(p) ? p : ROOT + p);

/*
 * Photos locales (dossier support/, jamais publié en ligne).
 * En local uniquement, chaque photo est d'abord cherchée dans support/<slug>/ :
 *   photo-1.jpg, photo-2.jpg…   → photos du logement (dans l'ordre de data.js)
 *   avant-1.jpg / apres-1.jpg…  → travaux (dans l'ordre de data.js)
 * Si le fichier est absent (ou en ligne), la photo par défaut de data.js s'affiche.
 */
const EN_LOCAL =
  location.protocol === "file:" ||
  /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[::1\]$)|\.local$/.test(location.hostname);

const PHOTO_PAR_DEFAUT = new Map(); // chemin local (tel qu'affiché) → photo par défaut

if (EN_LOCAL) {
  const local = (slug, fichier, defaut) => {
    const p = `support/${slug}/${fichier}.jpg`;
    PHOTO_PAR_DEFAUT.set(asset(p), defaut);
    return p;
  };
  LOGEMENTS.forEach((l) => {
    l.photos = l.photos.map((p, i) => local(l.slug, `photo-${i + 1}`, p));
    l.travaux.forEach((t, i) => {
      t.avant = local(l.slug, `avant-${i + 1}`, t.avant);
      t.apres = local(l.slug, `apres-${i + 1}`, t.apres);
    });
  });

  // Photo locale absente → photo par défaut
  document.addEventListener(
    "error",
    (e) => {
      const img = e.target;
      const defaut = img.tagName === "IMG" && PHOTO_PAR_DEFAUT.get(img.getAttribute("src"));
      if (defaut) img.src = asset(defaut);
    },
    true
  );
  // Vraie photo "avant" trouvée → on retire le filtre de démonstration
  document.addEventListener(
    "load",
    (e) => {
      const img = e.target;
      if (img.tagName === "IMG" && PHOTO_PAR_DEFAUT.has(img.getAttribute("src"))) img.classList.remove("ba-demo-filter");
    },
    true
  );
}

function renderHeader() {
  const el = document.getElementById("header");
  if (!el) return;
  el.className = "header";
  el.innerHTML = `
    <div class="container header-inner">
      <button class="nav-toggle" type="button" aria-label="Ouvrir le menu" aria-expanded="false" aria-controls="nav-principale">
        <span></span><span></span><span></span>
      </button>
      <a href="${ROOT}index.html" class="logo"><span class="logo-mark">◆</span> ${esc(SITE.nom)}</a>
      <nav class="nav" id="nav-principale">
        <a href="${ROOT}index.html#logements">Logements</a>
        <a href="${ROOT}index.html#transformations">Avant / Après</a>
        <a href="${ROOT}index.html#services">Services</a>
        <a href="${ROOT}index.html#proprietaires">Propriétaires</a>
        <a href="${ROOT}pages/visibilite.html">Visibilité</a>
        <a href="${ROOT}pages/a-propos.html">À propos</a>
        <a href="${ROOT}index.html#contact" class="btn btn-small">Contact</a>
      </nav>
      <a href="${ROOT}index.html#contact" class="btn btn-small header-contact">Contact</a>
    </div>`;

  // Menu hamburger (mobile) : ouvre / ferme le panneau des onglets.
  const toggle = el.querySelector(".nav-toggle");
  const ouvrir = (oui) => {
    el.classList.toggle("is-menu-open", oui);
    toggle.setAttribute("aria-expanded", String(oui));
    toggle.setAttribute("aria-label", oui ? "Fermer le menu" : "Ouvrir le menu");
  };
  toggle.addEventListener("click", () => ouvrir(!el.classList.contains("is-menu-open")));
  el.querySelectorAll(".nav a").forEach((a) => a.addEventListener("click", () => ouvrir(false)));
  document.addEventListener("click", (e) => { if (!el.contains(e.target)) ouvrir(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") ouvrir(false); });
  matchMedia("(min-width: 1001px)").addEventListener("change", (m) => { if (m.matches) ouvrir(false); });
}

function renderFooter() {
  const el = document.getElementById("footer");
  if (!el) return;
  el.className = "footer";
  el.innerHTML = `
    <div class="container footer-inner">
      <div>
        <p class="logo"><span class="logo-mark">◆</span> ${esc(SITE.nom)}</p>
        <p class="muted">${esc(SITE.slogan)}</p>
        <p class="muted"><a href="${ROOT}pages/a-propos.html">À propos</a> · <a href="${ROOT}pages/visibilite.html">Visibilité</a></p>
      </div>
      <div class="muted">
        <p>${esc(SITE.ville)}</p>
        <p><a href="${telHref()}">${esc(SITE.telephone)}</a> · <a href="mailto:${esc(SITE.email)}">${esc(SITE.email)}</a></p>
        <p>© ${new Date().getFullYear()} ${esc(SITE.nom)} · <span class="version">${esc(SITE.version)}</span></p>
      </div>
    </div>`;
}

/** Remplit les éléments marqués data-site="nom|slogan|email|..." avec la config SITE. */
function fillSiteText() {
  document.querySelectorAll("[data-site]").forEach((el) => {
    el.textContent = SITE[el.dataset.site] ?? "";
  });
  document.querySelectorAll("[data-site-href='email']").forEach((a) => (a.href = "mailto:" + SITE.email));
  document.querySelectorAll("[data-site-href='tel']").forEach((a) => (a.href = telHref()));
}

/**
 * Comparateur avant / après.
 * À l'apparition à l'écran, une ligne de scan balaie la photo de droite à gauche et révèle le "après".
 * Le visiteur peut ensuite faire glisser la ligne (souris, doigt, clavier).
 * Renvoie l'élément créé.
 */
function createBeforeAfter({ avant, apres, alt, filtreDemo }) {
  const root = document.createElement("div");
  root.className = "ba";
  root.innerHTML = `
    <div class="ba-frame">
      <img src="${esc(asset(apres))}" alt="${esc(alt)} — après travaux" class="ba-img">
      <img src="${esc(asset(avant))}" alt="${esc(alt)} — avant travaux" class="ba-img ba-before${filtreDemo ? " ba-demo-filter" : ""}">
      <span class="ba-label ba-label-left">Avant</span>
      <span class="ba-label ba-label-right">Après</span>
      <div class="ba-line" aria-hidden="true">
        <span class="ba-handle">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 6l-6 6 6 6M15 6l6 6-6 6"/></svg>
        </span>
      </div>
      <input type="range" min="0" max="100" step="0.5" value="100" class="ba-range" aria-label="Comparer avant et après travaux">
      <button type="button" class="ba-lecture" aria-label="Lire le scan en boucle" title="Lire le scan en boucle" aria-pressed="false"></button>
    </div>`;

  const frame = root.querySelector(".ba-frame");
  const before = root.querySelector(".ba-before");
  const line = root.querySelector(".ba-line");
  const labelL = root.querySelector(".ba-label-left");
  const labelR = root.querySelector(".ba-label-right");
  const range = root.querySelector(".ba-range");
  const lecture = root.querySelector(".ba-lecture");
  const ICONE_LECTURE = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>';
  const ICONE_STOP = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="1.5" fill="currentColor"/></svg>';
  let raf = null;
  let enBoucle = false;
  const majLecture = () => {
    const texte = enBoucle ? "Arrêter le scan" : "Lire le scan en boucle";
    lecture.innerHTML = enBoucle ? ICONE_STOP : ICONE_LECTURE;
    lecture.setAttribute("aria-label", texte);
    lecture.title = texte;
    lecture.setAttribute("aria-pressed", enBoucle);
  };

  // pos = % depuis la gauche : 100 = tout "avant", 0 = tout "après"
  const setPos = (pos) => {
    before.style.clipPath = `inset(0 ${100 - pos}% 0 0)`;
    line.style.left = pos + "%";
    labelL.style.opacity = pos > 12 ? 1 : 0;
    labelR.style.opacity = pos < 88 ? 1 : 0;
    range.value = pos;
  };

  const stop = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = null;
    frame.classList.remove("is-scanning");
    if (enBoucle) (enBoucle = false), majLecture();
  };

  // Lecture en boucle : aller-retour avant ↔ après jusqu'à l'appui sur « stop »
  const boucle = () => {
    stop();
    enBoucle = true;
    majLecture();
    frame.classList.add("is-scanning");
    const depart = Number(range.value);
    const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
    const d = 2200; // durée d'un aller (ms)
    // On reprend là où se trouve le curseur : on part vers le bord le plus éloigné
    let de = depart, vers = depart > 50 ? 0 : 100, t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / Math.max(1, (d * Math.abs(vers - de)) / 100)); // trajet partiel = plus court
      setPos(de + (vers - de) * ease(k));
      if (k >= 1) [de, vers, t0] = [vers, 100 - vers, now];
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };

  const scan = () => {
    stop();
    if (reduceMotion()) return setPos(50);
    frame.classList.add("is-scanning");
    // Phase 1 : 100 → 0 (révélation complète), phase 2 : 0 → 50 (position d'équilibre)
    const d1 = 2200, d2 = 900;
    const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
    const start = performance.now();
    const step = (now) => {
      const t = now - start;
      if (t < d1) setPos(100 - 100 * ease(t / d1));
      else if (t < d1 + d2) setPos(50 * ease((t - d1) / d2));
      else return (setPos(50), stop());
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };

  setPos(100);
  range.addEventListener("pointerdown", stop);
  range.addEventListener("input", () => setPos(Number(range.value)));
  majLecture();
  lecture.addEventListener("click", () => (enBoucle ? stop() : reduceMotion() ? setPos(50) : boucle()));

  // Lance le scan une seule fois, quand la moitié du comparateur est visible
  const io = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting) {
        io.disconnect();
        setTimeout(scan, 300);
      }
    },
    { threshold: 0.5 }
  );
  io.observe(frame);

  return root;
}

renderHeader();
renderFooter();
fillSiteText();
