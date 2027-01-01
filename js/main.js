/* Fonctions communes à toutes les pages : en-tête, pied de page, comparateur avant/après. */

const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Échappe le texte inséré dans le HTML. */
function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

/** Accorde un mot avec un nombre : pluriel(1, "chambre") → "chambre", pluriel(2, "chambre") → "chambres". */
/** Mise en forme simple des textes modifiables : **gras** et retours à la ligne (le reste est échappé). */
const enrichi = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\n/g, "<br>");

const pluriel = (n, un, plusieurs = un + "s") => (n > 1 ? plusieurs : un);

/**
 * Logo du site : UNE seule image, qui contient le symbole ET le nom. Tous les emplacements (en-tête, pied de page,
 * carte de visite) passent par ici : la changer (administration, site.logo) la change partout.
 */
const logoImage = () => `src="${esc(asset(SITE.logo || "img/logo.png"))}" alt="${esc(SITE.nom)}"`;
const logoMarque = (classe = "") => `<img class="logo-img ${classe}" ${logoImage()} data-edit-photo="site.logo">`;

/** Logo à fond plein (JPEG…) : il porte déjà son propre fond, on ne l'éclaircit pas sur les fonds foncés. */
function verifierFondDuLogo(img) {
  const verifier = () => {
    try {
      const c = Object.assign(document.createElement("canvas"), { width: 40, height: 40 }).getContext("2d");
      c.drawImage(img, 0, 0, 40, 40);
      const coins = [[0, 0], [39, 0], [0, 39], [39, 39]];
      if (coins.every(([x, y]) => c.getImageData(x, y, 1, 1).data[3] > 250)) img.classList.remove("sur-fonce");
    } catch {
      /* page ouverte en file:// : pixels illisibles, on suppose le fond transparent */
    }
  };
  img.complete && img.naturalWidth ? verifier() : img.addEventListener("load", verifier, { once: true });
}

// Vraie offre propriétaires (SITE.offrePrivee, dossier support/ hors dépôt) : uniquement sur cet ordinateur, jamais sur un site en ligne.
// Pas dans l'éditeur visuel (page dans un cadre) : on y modifie l'offre de démonstration, qui est publique.
function chargerOffrePrivee(ensuite) {
  const enLocal = location.protocol === "file:" || ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  if (!SITE.offrePrivee || !enLocal || window.self !== window.top) return;
  const script = document.createElement("script"); // et non fetch : marche aussi en ouvrant le fichier sans serveur
  script.src = asset(SITE.offrePrivee);
  script.onload = () => window.OFFRE_PRIVEE && ensuite?.(window.OFFRE_PRIVEE);
  document.head.append(script);
}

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
      <a href="${ROOT}index.html" class="logo">${logoMarque()}</a>
      <nav class="nav" id="nav-principale">
        <a href="${ROOT}index.html#logements">Logements</a>
        <a href="${ROOT}index.html#transformations">Avant / Après</a>
        <a href="${ROOT}index.html#services">Services</a>
        <a href="${ROOT}index.html#proprietaires">Propriétaires</a>
        <a href="${ROOT}index.html#visibilite">Visibilité</a>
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

// Pictogrammes des coordonnées (pied de page et carte de visite)
const PICTO_LIEU = '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>';
const PICTO_TEL = '<path d="M5 4h3.5l1.7 4.3-2.2 1.4a11 11 0 0 0 6.3 6.3l1.4-2.2L20 15.5V19a2 2 0 0 1-2.2 2A17 17 0 0 1 3 6.2 2 2 0 0 1 5 4z"/>';
const PICTO_MAIL = '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>';

function renderFooter() {
  const el = document.getElementById("footer");
  if (!el) return;
  el.className = "footer";
  // Icônes (trait, couleur d'accent)
  const icone = (d) =>
    `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const LIEU = PICTO_LIEU, TEL = PICTO_TEL, MAIL = PICTO_MAIL;
  // Filtre des fonds foncés : les parties sombres du logo passent en crème, les autres (doré…) gardent leur couleur
  el.innerHTML = `
    <svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="logo-sur-fonce" color-interpolation-filters="sRGB">
      <feColorMatrix values="0 0 0 0 .98  0 0 0 0 .97  0 0 0 0 .95  -1.28 -4.29 -.43 0 3.02"/>
      <feComposite operator="in" in2="SourceAlpha" result="clair"/>
      <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="clair"/></feMerge>
    </filter></svg>
    <div class="container">
      <div class="footer-haut">
        <div class="footer-marque">
          <p class="logo">${logoMarque("sur-fonce")}</p>
          <p class="footer-slogan" data-edit="site.slogan">${esc(SITE.slogan)}</p>
        </div>
        <div class="footer-carte">${carteVisiteSecours()}</div>
        <div class="footer-contact">
          <p class="footer-titre">Contact</p>
          <ul>
            <li>${icone(LIEU)}<span data-edit="site.ville">${esc(SITE.ville)}</span></li>
            <li>${icone(TEL)}<a href="${telHref()}" data-edit="site.telephone">${esc(SITE.telephone)}</a></li>
            <li>${icone(MAIL)}<a href="mailto:${esc(SITE.email)}" data-edit="site.email">${esc(SITE.email)}</a></li>
          </ul>
        </div>
      </div>
      <div class="footer-bas">
        <p>© ${new Date().getFullYear()} <span data-edit="site.nom">${esc(SITE.nom)}</span></p>
        <p class="version" title="Version du site">${esc(SITE.version)}</p>
      </div>
    </div>`;
  verifierFondDuLogo(el.querySelector(".logo-img"));
  const carte = el.querySelector(".carte-visite");
  animerCarteVisite(carte);
  chargerCarteVisite(carte);
}

/* ----- Carte de visite du pied de page ----- */

/** Face de la carte envoyée depuis l'administration (« Coordonnées » : site.carte.recto / .verso) : elle passe avant toutes les autres. */
const faceImage = (face) =>
  SITE.carte?.[face] ? `<img class="cv-image" src="${esc(asset(SITE.carte[face]))}" alt="Carte de visite, ${face}" draggable="false">` : "";

/** Carte de secours (fichier de la carte absent) : logo et rue éclairée au recto ; porte ouverte, coordonnées et premier point fort au verso.
 *  Décors : img/carte/recto.svg et verso.svg (aussi utilisés par l'aperçu de l'administration). */
function carteVisiteSecours() {
  const picto = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const atout = (CONTENU.accueil?.proprietaires?.points?.[0] || "").replace(/\*\*/g, "");
  return `
    <div class="carte-visite" role="group" aria-roledescription="carte de visite" aria-label="Carte de visite">
      <div class="carte-visite-zoom">
      <div class="carte-visite-incline">
      <div class="carte-visite-flip">
        <div class="carte-visite-face carte-visite-recto">
          ${faceImage("recto") || `<div class="cv-recto" style="background-image: url('${esc(asset("img/carte/recto.svg"))}')">
            <img class="cv-logo" ${logoImage()} draggable="false">
            <span class="cv-slogan">${esc(SITE.slogan)}</span>
          </div>`}
          <span class="carte-visite-reflet est-clair" aria-hidden="true"></span>
        </div>
        <div class="carte-visite-face carte-visite-verso">
          ${faceImage("verso") || `<div class="cv-verso" style="background-image: url('${esc(asset("img/carte/verso.svg"))}')">
            <img class="cv-logo" ${logoImage()} draggable="false">
            <span class="cv-filet"></span>
            <span class="cv-ligne">${picto(PICTO_TEL)}${esc(SITE.telephone)}</span>
            <span class="cv-ligne">${picto(PICTO_MAIL)}${esc(SITE.email)}</span>
            <span class="cv-ligne">${picto(PICTO_LIEU)}${esc(SITE.ville)}</span>
            ${atout ? `<span class="cv-atout">${esc(atout)}</span>` : ""}
          </div>`}
          <span class="carte-visite-reflet est-clair" aria-hidden="true"></span>
        </div>
      </div>
      </div>
      </div>
    </div>`;
}

/**
 * Retournement automatique : recto visible 2 s, verso 5 s (plus le temps du retournement), en pause au survol.
 * Un clic retourne la carte (moitié droite : vers la droite, moitié gauche : vers la gauche).
 * Au survol (souris, après un court instant pour ignorer un simple passage), la carte s'agrandit à 75 % de l'écran, la page
 * s'assombrit derrière elle ; elle reprend sa place quand la souris la quitte ou au défilement.
 * Pour rester nette une fois agrandie, la carte est dessinée à sa grande taille (.carte-visite-zoom) et réduite au repos.
 * Sous la souris, elle s'incline légèrement vers le pointeur (.carte-visite-incline) et un reflet brillant le suit.
 * Sur téléphone et tablette, un appui l'ouvre en plein écran (ouvrirPlein) : elle s'y manipule au doigt, la flèche retour la remet à sa place.
 * La carte n'a ni lien ni réaction au survol de son texte : c'est une image à regarder.
 */
function animerCarteVisite(carte) {
  if (!carte) return;
  const [recto, verso] = carte.querySelectorAll(".carte-visite-face");
  const flip = carte.querySelector(".carte-visite-flip");
  const RETOURNEMENT = 800; // ms, comme la transition CSS
  let auVerso = false;
  let angle = 0; // cumulé : chaque retournement ajoute ou retire 180°, la carte tourne donc toujours dans le sens demandé
  let minuteur = null;
  let enPause = false;
  let plein = null; // <dialog> du plein écran (téléphone, tablette), quand il est ouvert
  // sens : 1 = vers la droite (le bord droit s'enfonce), -1 = vers la gauche
  const montrer = (v, sens = 1) => {
    if (v !== auVerso) angle += 180 * sens;
    flip.style.transform = `rotateY(${angle}deg)`;
    auVerso = v;
    carte.classList.toggle("est-verso", v);
    recto.inert = v;
    verso.inert = !v;
  };
  const programmer = () => {
    clearTimeout(minuteur);
    if (enPause || plein) return; // jamais de retournement automatique carte agrandie
    minuteur = setTimeout(() => {
      montrer(!auVerso);
      programmer();
    }, (auVerso ? 5000 : 2000) + RETOURNEMENT);
  };
  const pause = (oui) => {
    enPause = oui;
    oui ? clearTimeout(minuteur) : programmer();
  };
  // Agrandissement à 75 % de l'écran, centré, mais toujours sous la souris (sinon elle « quitterait » aussitôt la carte agrandie)
  const zoom = carte.querySelector(".carte-visite-zoom");
  const souris = matchMedia("(hover: hover) and (pointer: fine)");
  const ecran = () => [document.documentElement.clientWidth, innerHeight];
  let echelle = 1; // taille au repos / grande taille
  const dimensionner = () => {
    const [vw, vh] = ecran();
    const w = carte.offsetWidth, h = carte.offsetHeight;
    const grand = w * Math.max(1, Math.min((0.75 * vw) / w, (0.75 * vh) / h));
    zoom.style.width = grand + "px";
    zoom.style.perspective = grand * 4 + "px";
    echelle = w / grand;
  };
  const reduire = () => {
    if (plein) return; // en plein écran, c'est placerPlein qui décide
    carte.classList.remove("est-agrandie");
    zoom.style.transform = `scale(${echelle})`;
  };
  const agrandir = (e) => {
    if (!souris.matches || echelle >= 1) return;
    const [vw, vh] = ecran();
    const r = carte.getBoundingClientRect(); // place au repos (la carte agrandie ne la change pas)
    const w = r.width / echelle, h = r.height / echelle, marge = 24;
    const borne = (v, min, max) => Math.min(Math.max(v, min), max);
    let cx = borne(vw / 2, e.clientX - w / 2 + marge, e.clientX + w / 2 - marge);
    let cy = borne(vh / 2, e.clientY - h / 2 + marge, e.clientY + h / 2 - marge);
    cx = borne(cx, w / 2, vw - w / 2);
    cy = borne(cy, h / 2, vh - h / 2);
    carte.classList.add("est-agrandie");
    zoom.style.transform = `translate(${cx - w / 2 - r.left}px, ${cy - h / 2 - r.top}px)`;
  };
  dimensionner();
  reduire();

  // Inclinaison (6° au plus) et reflet qui suivent la souris
  const incline = carte.querySelector(".carte-visite-incline");
  const calme = matchMedia("(prefers-reduced-motion: reduce)");
  let image = null;
  // Point (px, py) de la carte, de 0 à 1 ; amplitude : écart total d'inclinaison, en degrés
  const eclairer = (px, py, amplitude = 12) => {
    cancelAnimationFrame(image);
    image = requestAnimationFrame(() => {
      const x = Math.min(Math.max(px, 0), 1);
      const y = Math.min(Math.max(py, 0), 1);
      zoom.style.setProperty("--reflet-x", (x * 100).toFixed(1) + "%");
      zoom.style.setProperty("--reflet-y", (y * 100).toFixed(1) + "%");
      if (!calme.matches) incline.style.transform = `rotateX(${((0.5 - y) * amplitude).toFixed(2)}deg) rotateY(${((x - 0.5) * amplitude).toFixed(2)}deg)`;
    });
  };
  const suivre = (e) => {
    if (!souris.matches) return;
    const r = zoom.getBoundingClientRect();
    eclairer((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  };
  const redresser = () => {
    cancelAnimationFrame(image);
    incline.style.transform = "";
  };

  // Téléphone et tablette : carte en plein écran, couchée le long de l'écran quand il est tenu à la verticale
  const debout = () => plein.clientHeight > plein.clientWidth;
  const placerPlein = () => {
    const L = plein.clientWidth, H = plein.clientHeight, ratio = 85 / 55;
    // On garde la place du bouton et du message : au-dessus et en dessous à la verticale, sur les côtés à l'horizontale
    const w = debout() ? Math.min(H - 176, 0.86 * L * ratio) : Math.min(L - 144, (H - 32) * ratio);
    zoom.style.width = w + "px";
    zoom.style.perspective = w * 4 + "px";
    zoom.style.transform = `translate(-50%, -50%) translate(0px, 0px) rotate(${debout() ? 90 : 0}deg) scale(1)`;
  };
  // Trajet entre la place de la carte dans la page et le plein écran
  const trajet = (retour) => {
    const r = carte.getBoundingClientRect();
    const dx = r.left + r.width / 2 - plein.clientWidth / 2, dy = r.top + r.height / 2 - plein.clientHeight / 2;
    const depart = `translate(-50%, -50%) translate(${dx}px, ${dy}px) rotate(0deg) scale(${r.width / zoom.offsetWidth})`;
    // Au retour, on repart de la position affichée : pas de saut si la carte est refermée pendant son ouverture
    const etapes = retour ? [{ transform: getComputedStyle(zoom).transform }, { transform: depart }] : [{ transform: depart }, { transform: zoom.style.transform }];
    return zoom.animate(etapes, {
      duration: calme.matches ? 0 : retour ? 480 : 650, easing: retour ? "cubic-bezier(0.45, 0, 0.2, 1)" : "cubic-bezier(0.22, 1, 0.36, 1)", fill: retour ? "forwards" : "none",
    });
  };
  // Balancement : sans qu'on y touche, la carte, centrée, se penche doucement dans tous les sens (trajet en 8, sans à-coup).
  // Il passe par « rotate », qui s'ajoute à l'inclinaison au doigt (« transform »).
  let balancement = null;
  const balancer = () => {
    if (calme.matches) return;
    const POINTS = 48;
    const etapes = Array.from({ length: POINTS + 1 }, (_, i) => {
      const t = (i / POINTS) * 2 * Math.PI;
      const rx = 7 * Math.sin(2 * t), ry = 9 * Math.sin(t); // degrés
      const angle = Math.hypot(rx, ry);
      const axe = angle < 0.01 ? "0 1 0" : `${(rx / angle).toFixed(4)} ${(ry / angle).toFixed(4)} 0`;
      return { rotate: `${axe} ${angle.toFixed(3)}deg` };
    });
    balancement = incline.animate(etapes, { duration: 12000, iterations: Infinity });
  };
  // Fermeture : la carte se remet à plat en douceur
  const poser = () => {
    if (!balancement) return;
    const { rotate } = getComputedStyle(incline);
    balancement.cancel();
    balancement = incline.animate([{ rotate }, { rotate: "0 1 0 0deg" }], { duration: 400, easing: "ease-out", fill: "forwards" });
  };
  const fermerPlein = () => {
    if (!plein || plein.classList.contains("se-ferme")) return;
    const d = plein;
    d.classList.add("se-ferme");
    redresser();
    poser();
    trajet(true).onfinish = () => d.ranger();
  };
  const ouvrirPlein = () => {
    const d = document.createElement("dialog");
    d.className = "carte-plein";
    d.setAttribute("aria-label", "Carte de visite agrandie");
    d.innerHTML = `
      <p class="carte-plein-message">
        <svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <g class="carte-plein-tel"><rect x="16" y="10" width="16" height="28" rx="3"/><path d="M22.5 34h3"/></g>
          <path d="M33 4.5A21 21 0 0 1 44.5 19M41 16l3.5 3.5L47 15M15 43.5A21 21 0 0 1 3.5 29M7 32l-3.5-3.5L1 33"/>
        </svg>
        <span>Inclinez votre ${Math.min(innerWidth, innerHeight) > 600 ? "tablette" : "téléphone"} à l'horizontale</span>
      </p>
      <button type="button" class="carte-plein-retour" aria-label="Retour : refermer la carte">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>
      </button>`;
    pause(true);
    document.body.append(d);
    d.append(zoom);
    plein = d;
    d.showModal();
    placerPlein();
    trajet(false);
    balancer();

    // Au doigt : glisser incline la carte, un appui bref la retourne
    let appui = null;
    const locale = (e) => {
      const r = zoom.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      return debout() ? [y, 1 - x] : [x, y]; // carte couchée : sa largeur suit la hauteur de l'écran
    };
    zoom.onpointerdown = (e) => {
      if (!e.isPrimary) return;
      appui = { x: e.clientX, y: e.clientY, glisse: false };
      zoom.setPointerCapture(e.pointerId);
      d.classList.add("est-touchee");
      balancement?.pause(); // le doigt prend la main
      eclairer(...locale(e), 24);
    };
    zoom.onpointermove = (e) => {
      if (!appui || !e.isPrimary) return;
      if (Math.hypot(e.clientX - appui.x, e.clientY - appui.y) > 10) appui.glisse = true;
      eclairer(...locale(e), 24);
    };
    zoom.onpointerup = zoom.onpointercancel = (e) => {
      if (!appui || !e.isPrimary) return;
      if (e.type === "pointerup" && !appui.glisse) montrer(!auVerso, locale(e)[0] >= 0.5 ? 1 : -1);
      appui = null;
      d.classList.remove("est-touchee");
      redresser();
      if (!d.classList.contains("se-ferme")) balancement?.play();
    };
    // Retour : le bouton, un appui à côté de la carte ou la touche Échap
    d.addEventListener("click", (e) => {
      if (!e.target.closest(".carte-visite-zoom")) fermerPlein();
    });
    d.addEventListener("cancel", (e) => {
      e.preventDefault();
      fermerPlein();
    });
    // Remise en place d'un seul coup, avant de fermer la fenêtre : la carte ne disparaît jamais entre les deux
    d.ranger = () => {
      if (!plein) return;
      zoom.onpointerdown = zoom.onpointermove = zoom.onpointerup = zoom.onpointercancel = null;
      zoom.getAnimations().forEach((a) => a.cancel());
      balancement?.cancel();
      balancement = null;
      plein = null;
      zoom.style.transition = "none"; // déjà revenue à sa place : la remettre dans la page ne doit rien animer
      carte.append(zoom);
      d.close();
      d.remove();
      dimensionner();
      reduire();
      zoom.getBoundingClientRect(); // applique la position avant de rétablir la transition
      zoom.style.transition = "";
      redresser();
      pause(false);
    };
    d.addEventListener("close", d.ranger); // fermée autrement (navigateur)
  };

  // Le survol n'agrandit qu'après un court instant, là où se trouve alors la souris
  let intention = null, survol = null;
  carte.addEventListener("mousemove", (e) => {
    survol = e;
    suivre(e);
  });
  addEventListener("scroll", () => {
    clearTimeout(intention);
    reduire();
  }, { passive: true });
  addEventListener("resize", () => {
    if (plein) return placerPlein(); // téléphone tourné
    dimensionner();
    reduire();
  });
  carte.addEventListener("mouseenter", (e) => {
    pause(true);
    survol = e;
    intention = setTimeout(() => agrandir(survol), 110);
  });
  carte.addEventListener("mouseleave", () => {
    clearTimeout(intention);
    pause(false);
    reduire();
    redresser();
  });
  carte.addEventListener("click", (e) => {
    if (!souris.matches) return ouvrirPlein();
    const r = zoom.getBoundingClientRect();
    montrer(!auVerso, e.clientX >= r.left + r.width / 2 ? 1 : -1); // moitié droite : vers la droite, moitié gauche : vers la gauche
    programmer();
  });
  montrer(false);
  programmer();
}

/**
 * Remplace la carte de secours par la vraie carte (SITE.carteVisite) : on reprend ses deux faces (SVG)
 * et ses styles, isolés dans un shadow DOM pour ne pas toucher au reste du site. Ses polices (@font-face)
 * sont ajoutées au document. En cas d'échec (fichier absent, page ouverte sans serveur), la carte de secours reste.
 */
async function chargerCarteVisite(carte) {
  if (!carte || !SITE.carteVisite || location.protocol === "file:" || (SITE.carte?.recto && SITE.carte?.verso)) return;
  try {
    const r = await fetch(asset(SITE.carteVisite), { cache: "no-cache" });
    if (!r.ok) return;
    const doc = new DOMParser().parseFromString(await r.text(), "text/html");
    const faces = [doc.querySelector(".recto svg"), doc.querySelector(".dos svg")];
    if (faces.some((f) => !f)) return;
    // Pas de liens sur la carte du pied de page : chaque <a> devient un simple groupe <g> (même contenu, même rendu)
    faces.forEach((svg) =>
      svg.querySelectorAll("a").forEach((a) => {
        const g = doc.createElementNS("http://www.w3.org/2000/svg", "g");
        g.append(...a.childNodes);
        a.replaceWith(g);
      })
    );
    const css = [...doc.querySelectorAll("style")].map((s) => s.textContent).join("\n");
    const POLICE = /@font-face\s*\{[^}]*\}/g;
    if (!document.getElementById("carte-visite-polices")) {
      const polices = document.createElement("style");
      polices.id = "carte-visite-polices";
      polices.textContent = (css.match(POLICE) || []).join("\n");
      document.head.append(polices);
    }
    const styles = css.replace(POLICE, "").replace(/:root\b/g, ":host");
    carte.querySelectorAll(".carte-visite-face").forEach((face, i) => {
      if (face.querySelector(".cv-image")) return; // face envoyée depuis l'administration
      const hote = document.createElement("div");
      hote.className = "carte-visite-ombre";
      hote.attachShadow({ mode: "open" }).innerHTML =
        `<style>${styles}\n.face{position:absolute!important;inset:0;transform:none!important;border-radius:0!important;box-shadow:none!important}*{pointer-events:none!important}</style>` +
        `<div class="face ${i ? "dos" : "recto"}">${faces[i].outerHTML}</div>`;
      face.querySelector(".cv-recto, .cv-verso").replaceWith(hote); // le reflet reste par-dessus
      // Face claire ou foncée ? (le reflet ne s'y dessine pas de la même façon)
      const fond = getComputedStyle(hote.shadowRoot.querySelector(".face")).backgroundColor.match(/[\d.]+/g)?.map(Number);
      const clair = !fond || fond[3] === 0 || (0.299 * fond[0] + 0.587 * fond[1] + 0.114 * fond[2]) / 255 > 0.6;
      face.querySelector(".carte-visite-reflet")?.classList.toggle("est-clair", clair);
    });
    carte.classList.add("est-chargee");
  } catch {
    /* carte de secours */
  }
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
/** Dessin d'un service (img/services/), sans image envoyée depuis l'administration (s.image) : selon son icône, choisie dans l'administration ; icône inconnue : maison. */
const DESSINS_SERVICES = { "🔑": "cles", "🧺": "menage", "🛠": "travaux", "📈": "tarifs", "📸": "photos", "💬": "messages", "🌐": "visibilite" };

/** Tuile d'un service (accueil, page « Services »), son dessin en arrière-plan. */
function carteService(s, i) {
  const dessin = DESSINS_SERVICES[(s.icone || "").replace(/\uFE0F/g, "").trim()] || "maison"; // \uFE0F : variante « couleur » d'un emoji
  return `
    <div class="service service-dessin">
      <span class="service-image${s.image ? " est-photo" : ""}" style="background-image: url('${esc(asset(s.image || `img/services/${dessin}.svg`))}')" data-edit-photo="accueil.services.liste.${i}.image" aria-hidden="true"></span>
      <h3 data-edit="accueil.services.liste.${i}.titre">${esc(s.titre)}</h3>
      <p class="muted" data-edit="accueil.services.liste.${i}.texte">${esc(s.texte)}</p>
      ${s.lien ? `<a class="service-lien" href="${esc(asset(s.lien))}">Découvrir →</a>` : ""}
    </div>`;
}

/** Carte d'un logement (carrousel de l'accueil, page « Tous les logements »). data-edit : repères de l'éditeur visuel. */
function carteLogement(l) {
  return `
    <article class="card">
      <a href="${ROOT}pages/logement.html?l=${encodeURIComponent(l.slug)}" class="card-link">
        <div class="card-media">
          <img src="${esc(asset(l.photos[0]))}" alt="${esc(l.nom)}" loading="lazy" data-edit-photo="logements.${l.slug}.photos.${l.sansPhoto ? "+" : 0}">
          <span class="card-tag" data-edit="logements.${l.slug}.type">${esc(l.type)}</span>
        </div>
        <div class="card-body">
          <p class="card-place">${esc([l.ville, l.quartier].filter(Boolean).join(" · "))}</p>
          <h3 data-edit="logements.${l.slug}.nom">${esc(l.nom)}</h3>
          <p class="card-pitch" data-edit="logements.${l.slug}.accroche">${esc(l.accroche)}</p>
          <ul class="card-facts">
            ${l.capacite ? `<li>${l.capacite} ${pluriel(l.capacite, "voyageur")}</li>` : ""}
            ${l.chambres ? `<li>${l.chambres} ch.</li>` : ""}
            ${l.surface ? `<li>${l.surface} m²</li>` : ""}
          </ul>
          <div class="card-foot">
            <span>${l.prixIndicatif ? `dès <strong data-edit="logements.${l.slug}.prixIndicatif">${l.prixIndicatif}</strong> <strong>€</strong> / nuit` : "Tarif sur demande"}</span>
            <span class="card-cta">Découvrir →</span>
          </div>
        </div>
      </a>
    </article>`;
}

// chemin (facultatif) : « logements.<slug>.travaux.<n> », pour que l'éditeur de l'administration pose un crayon par photo
function createBeforeAfter({ avant, apres, alt, filtreDemo, chemin }) {
  const root = document.createElement("div");
  root.className = "ba";
  root.innerHTML = `
    <div class="ba-frame">
      <img src="${esc(asset(apres))}" alt="${esc(alt)} — après travaux" class="ba-img"${chemin ? ` data-edit-photo="${esc(chemin)}.apres"` : ""}>
      <img src="${esc(asset(avant))}" alt="${esc(alt)} — avant travaux" class="ba-img ba-before${filtreDemo ? " ba-demo-filter" : ""}"${chemin ? ` data-edit-photo="${esc(chemin)}.avant"` : ""}>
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

/**
 * Textes des pages (« À propos », « Visibilité ») : content/contenu.json, rubrique « pages », modifiables dans l'administration.
 *   data-texte="aPropos.titre"          → remplacé par CONTENU.pages.aPropos.titre
 *   data-texte-liste="aPropos.points"   → une puce par élément de la liste
 * Le HTML garde une version de secours, utilisée si le contenu manque.
 */
function fillPageTexts() {
  const lire = (chemin) => chemin.split(".").reduce((o, k) => o?.[k], CONTENU.pages);
  document.querySelectorAll("[data-texte-liste]").forEach((ul) => {
    const liste = lire(ul.dataset.texteListe);
    if (Array.isArray(liste) && liste.length)
      ul.innerHTML = liste.map((_, i) => `<li data-texte="${ul.dataset.texteListe}.${i}"></li>`).join("");
  });
  document.querySelectorAll("[data-texte]").forEach((el) => {
    const v = lire(el.dataset.texte);
    if (typeof v === "string" && v.trim()) el.innerHTML = enrichi(v);
  });
}

/**
 * Nom et logo partout : l'en-tête, le pied de page et la carte de secours affichent déjà l'image du logo.
 * Restent le titre de l'onglet, écrit dans le HTML de chaque page avec le nom d'origine, et l'icône de l'onglet
 * (remplacée seulement par un logo à peu près carré : un logo avec le nom, tout en largeur, y serait illisible).
 * (Les aperçus de partage, og:title…, sont lus par les réseaux sans JavaScript : ils gardent le nom écrit dans le HTML.)
 */
function appliquerNomEtLogo() {
  const NOM_DES_PAGES = "Maison Clé"; // nom écrit dans les <title> des fichiers HTML
  if (SITE.nom && SITE.nom !== NOM_DES_PAGES) document.title = document.title.split(NOM_DES_PAGES).join(SITE.nom);
  if (!SITE.logo) return;
  const img = new Image();
  img.onload = () => {
    if (Math.max(img.naturalWidth, img.naturalHeight) > 1.35 * Math.min(img.naturalWidth, img.naturalHeight)) return;
    document.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"]').forEach((l) => {
      l.href = img.src;
      l.type = "image/png";
      l.removeAttribute("sizes");
    });
  };
  img.src = asset(SITE.logo);
}

/** Bouton « revenir en haut » (.haut-de-page, sur les pages longues : accueil, Visibilité) : visible une fois le haut de page dépassé. */
function boutonHautDePage() {
  const bouton = document.querySelector(".haut-de-page");
  if (!bouton) return;
  const maj = () => bouton.classList.toggle("est-visible", scrollY > innerHeight * 0.7);
  addEventListener("scroll", maj, { passive: true });
  maj();
  bouton.addEventListener("click", () => {
    scrollTo({ top: 0, behavior: reduceMotion() ? "auto" : "smooth" });
    document.querySelector(".header .logo")?.focus({ preventScroll: true }); // le clavier repart du haut, lui aussi
  });
}

renderHeader();
renderFooter();
appliquerNomEtLogo();
boutonHautDePage();
fillSiteText();
fillPageTexts();
