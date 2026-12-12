/* Fonctions communes à toutes les pages : en-tête, pied de page, comparateur avant/après. */

const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Échappe le texte inséré dans le HTML. */
function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

const telHref = () => "tel:" + SITE.telephone.replace(/\s/g, "");

/** Préfixe vers la racine du site : "../" depuis les pages du dossier pages/, "" depuis l'accueil. */
const ROOT = /\/pages\//.test(location.pathname) ? "../" : "";

/** Chemin d'une ressource locale (ex. "img/loft.jpg") valable depuis n'importe quelle page. Les URL complètes restent inchangées. */
const asset = (p) => (/^([a-z]+:|\/|#)/i.test(p) ? p : ROOT + p);

function renderHeader() {
  const el = document.getElementById("header");
  if (!el) return;
  el.className = "header";
  el.innerHTML = `
    <div class="container header-inner">
      <a href="${ROOT}index.html" class="logo"><span class="logo-mark">◆</span> ${esc(SITE.nom)}</a>
      <nav class="nav">
        <a href="${ROOT}index.html#logements">Logements</a>
        <a href="${ROOT}index.html#transformations">Avant / Après</a>
        <a href="${ROOT}index.html#services">Services</a>
        <a href="${ROOT}index.html#proprietaires">Propriétaires</a>
        <a href="${ROOT}index.html#contact" class="btn btn-small">Contact</a>
      </nav>
    </div>`;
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
      </div>
      <div class="muted">
        <p>${esc(SITE.ville)}</p>
        <p><a href="${telHref()}">${esc(SITE.telephone)}</a> · <a href="mailto:${esc(SITE.email)}">${esc(SITE.email)}</a></p>
        <p>© ${new Date().getFullYear()} ${esc(SITE.nom)}</p>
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
    </div>
    <button type="button" class="ba-replay">↻ Rejouer le scan</button>`;

  const frame = root.querySelector(".ba-frame");
  const before = root.querySelector(".ba-before");
  const line = root.querySelector(".ba-line");
  const labelL = root.querySelector(".ba-label-left");
  const labelR = root.querySelector(".ba-label-right");
  const range = root.querySelector(".ba-range");
  let raf = null;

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
  root.querySelector(".ba-replay").addEventListener("click", scan);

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
