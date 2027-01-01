/* Écran d'attente « Chargement… » : petits dessins animés (Histoire) et logo. Chargé dans le <head> de chaque page, juste après style.css.
 * - Changement de page : toujours affiché, avec le dessin qui suit le dernier vu (pour varier) ; une fois la page et ses photos visibles chargées, le dessin en cours se termine
 *   puis l'écran s'efface en fondu. Au-delà de MAXIMUM, on n'attend plus : les photos et la carte encore en route portent alors un sablier (Sablier, plus bas).
 *   Pas sur l'accueil (attribut data-sans-arrivee de la balise script) : la pop-up s'ouvre directement.
 * - Choix dans la pop-up de l'accueil (js/intro.js → Attente.tour) : un tour complet des dessins, qui continue sur la page d'arrivée.
 * Rien dans un cadre (éditeur de l'administration, démos) ; sans JavaScript, rien n'est masqué. */

/* Les dessins : leurs traits (DESSINS) et leurs mouvements (MOUVEMENTS : [repère, images clés, début ms, durée ms, allure]). */
const Histoire = (() => {
  // Chaque parcours finit sur la clé ; « reprise » : où la boucle recommence ensuite
  const PARCOURS = {
    proprietaire: { suite: ["cle", "valise", "etoiles", "menage", "argent", "cle"], reprise: 1 },
    client: { suite: ["avion", "cle", "valise", "cocktail", "assiette", "photos", "sommeil", "etoiles", "cle"], reprise: 0 },
  };
  const DUREE = 1350, ENTREE = 220;

  const V = "#1e3d34", O = "#c9a25e", C = "#fffdf8", P = "#e9c9a8";
  const etoile = (x, y, r) => `M${Array.from({ length: 10 }, (_, i) => {
    const a = (i * Math.PI) / 5 - Math.PI / 2, k = i % 2 ? r * 0.45 : r;
    return `${(x + k * Math.cos(a)).toFixed(1)} ${(y + k * Math.sin(a)).toFixed(1)}`;
  }).join("L")}Z`;
  const eclat = (x, y, r, n) => `<path class="e${n}" d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="${O}" stroke="none"/>`;
  const polaroid = (n, x, y, paysage) => `<g class="${n}"><rect x="${x}" y="${y}" width="72" height="84" rx="4" fill="${C}"/><rect x="${x + 8}" y="${y + 8}" width="56" height="50" fill="${P}" stroke-width="3"/>${paysage}</g>`;

  // Trois piles de pièces qui montent : [gauche, nombre de pièces]
  const PIECES = [[32, 2], [79, 3], [126, 5]].flatMap(([x, n]) => Array.from({ length: n }, (_, k) => [x, 149 - k * 12]));

  const DESSINS = {
    cle: `<circle cx="100" cy="48" r="17" fill="none" stroke="${O}" stroke-width="6"/>
      <g class="maison"><path d="M100 65V80" stroke-width="3"/><path d="M76 102 100 80l24 22h-6v26H82v-26z" fill="${V}"/><path d="M95 128v-13h10v13" fill="${O}" stroke="none"/></g>
      <g class="clef"><path d="M93 98h14v60l-7 7-7-7z" fill="${O}"/><path d="M107 128h12v9h-12M107 144h9v8h-9" fill="${O}"/><path fill-rule="evenodd" d="M100 60a21 21 0 1 0 0 42 21 21 0 1 0 0-42zm0 8a6 6 0 1 1 0 12 6 6 0 1 1 0-12z" fill="${O}"/></g>${eclat(150, 66, 13, 1)}`,
    valise: `<g class="tout"><g class="poignee"><path d="M80 80V42q0-5 5-5h30q5 0 5 5v38" fill="none" stroke-width="6"/></g>
      <circle cx="68" cy="160" r="7" fill="${O}"/><circle cx="132" cy="160" r="7" fill="${O}"/>
      <rect x="48" y="70" width="104" height="86" rx="13" fill="${V}"/><path d="M70 72v82M130 72v82" stroke="${O}" stroke-width="8" stroke-linecap="butt"/>
      <g class="etiquette"><path d="M100 72v16" stroke="${C}" stroke-width="3"/><rect x="88" y="88" width="24" height="32" rx="4" fill="${C}"/><path d="M95 98h10M95 107h10" stroke-width="3"/></g></g>`,
    sommeil: `<path d="M34 82v80M172 130v32" stroke-width="9"/><rect x="36" y="130" width="134" height="18" rx="5" fill="${C}"/>
      <rect x="44" y="108" width="46" height="24" rx="11" fill="${C}"/><circle cx="76" cy="103" r="17" fill="${P}"/><path d="M60 100q2-17 19-15 12 1 14 12-14 3-20-5-4 8-13 8z" fill="${V}"/><path d="M78 105q4 4 8 0" fill="none" stroke-width="3"/>
      <path class="couette" d="M90 132v-8q0-16 18-16h42q20 0 20 18v6z" fill="${O}"/>
      ${[[104, 78, 12], [124, 56, 16], [149, 28, 21]].map(([x, y, t], i) => `<path class="z z${i + 1}" d="M${x} ${y}h${t}l-${t} ${t}h${t}" fill="none" stroke-width="5"/>`).join("")}`,
    argent: `<g class="billet"><rect x="36" y="38" width="128" height="68" rx="7" fill="${V}"/><rect x="45" y="47" width="110" height="50" rx="3" fill="none" stroke="${O}" stroke-width="3"/><circle cx="100" cy="72" r="18" fill="${C}" stroke="none"/><path d="M107 64a9.5 9.5 0 1 0 0 16M88 69h13M88 75h13" stroke-width="3.5"/></g>
      ${PIECES.map(([x, y], i) => `<rect class="m${i}" x="${x}" y="${y}" width="42" height="12" rx="5" fill="${O}"/>`).join("")}`,
    etoiles: [[38, 112], [79, 88], [121, 88], [162, 112]].map(([x, y], i) => `<path class="s${i + 1}" d="${etoile(x, y, 23)}" fill="${O}"/>`).join(""),
    menage: `<g class="balai"><path d="M100 30v76" stroke-width="7"/><path d="M84 104h32l12 50H72z" fill="${O}"/><path d="M84 104h32" stroke-width="8"/><path d="M90 126l-3 26M100 126v26M110 126l3 26" stroke-width="3"/></g>
      <g fill="${V}" stroke="none"><circle class="p1" cx="146" cy="156" r="5"/><circle class="p2" cx="158" cy="148" r="4"/><circle class="p3" cx="166" cy="158" r="3"/></g>${eclat(42, 84, 14, 1)}${eclat(158, 62, 16, 2)}${eclat(56, 44, 9, 3)}`,
    avion: `<circle cx="100" cy="112" r="45" fill="${V}"/><g fill="none" stroke="${O}" stroke-width="3"><ellipse class="meridien" cx="100" cy="112" rx="19" ry="45"/><path d="M55 112h90M62 90h76M62 134h76"/></g>
      <path class="trace" d="M43 69A71 71 0 0 1 157 69" pathLength="100" fill="none" stroke="${O}" stroke-width="4" stroke-dasharray="100"/>
      <g class="vol"><g transform="translate(100 41) rotate(90) scale(1.9) translate(-11.5 -12)"><path stroke-width="1.6" fill="${C}" d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/></g></g>`,
    cocktail: `<g class="tout"><path d="M100 112v48M76 162h48" stroke-width="6"/><path d="M52 58h96l-48 56z" fill="${C}"/><path class="liquide" d="M66 74h68l-34 39z" fill="${O}" stroke="none"/><path d="M52 58h96l-48 56z" fill="none"/>
      <g class="paille"><path d="M96 92 120 32l16-6" fill="none" stroke-width="5"/></g><g class="tranche"><circle cx="62" cy="52" r="17" fill="${O}"/><path d="M62 37v30M47 52h30" stroke="${C}" stroke-width="3"/></g></g>
      <circle class="b1" cx="94" cy="92" r="3.5" fill="${C}" stroke="none"/><circle class="b2" cx="107" cy="88" r="3" fill="${C}" stroke="none"/>`,
    assiette: `<g class="plat"><circle cx="100" cy="112" r="44" fill="${C}"/><circle cx="100" cy="112" r="28" fill="none" stroke="${O}"/></g>
      <g class="fourchette"><path d="M34 68v20q0 9 9 9t9-9V68M43 68v90" fill="none" stroke-width="5"/></g><g class="couteau"><path d="M157 158V68q14 8 14 38 0 8-14 8" fill="${O}" stroke-width="5"/></g>
      ${[86, 100, 114].map((x, i) => `<path class="v${i + 1}" d="M${x} 58q-6-8 0-15t0-15" fill="none" stroke="${O}"/>`).join("")}`,
    photos: polaroid("ph1", 34, 66, `<path d="M42 124l18-24 13 15 9-9 16 18z" fill="${V}" stroke="none"/><circle cx="90" cy="86" r="6" fill="${O}" stroke="none"/>`)
      + polaroid("ph2", 92, 58, `<path d="M102 108h52" stroke="${O}" stroke-width="6"/><path d="M126 108V80M126 80q-15-4-18 8M126 80q15-4 18 8M126 80q-2-10-12-11M126 80q4-9 13-9" fill="none" stroke-width="4"/>`)
      + `<rect class="flash" x="0" y="0" width="200" height="200" fill="#fff" stroke="none"/>`,
  };

  const tourne = (...a) => a.map((d) => ({ transform: `rotate(${d}deg)` }));
  const surgit = [{ transform: "scale(0) rotate(-50deg)" }, { transform: "scale(1.25) rotate(8deg)", offset: 0.65 }, { transform: "none" }];
  const scintille = [{ transform: "scale(0)" }, { transform: "scale(1)" }, { transform: "scale(0)" }];
  const monte = (y) => [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, offset: 0.4 }, { opacity: 0, transform: `translateY(${y}px)` }];
  const MOUVEMENTS = {
    cle: [[".clef", tourne(-46, 30, -4, 20, 12), 0, 1150], [".maison", tourne(40, -42, -10, -30, -22), 0, 1150], [".e1", scintille, 600, 600]],
    valise: [[".poignee", [{ transform: "translateY(32px)" }, { transform: "translateY(-5px)", offset: 0.7 }, { transform: "none" }], 250, 380], [".etiquette", tourne(34, -24, 12, 0), 100, 1000], [".tout", tourne(0, -5, 4, 0), 640, 420]],
    sommeil: [[".couette", [{ transform: "none" }, { transform: "scaleY(1.16)" }, { transform: "none" }], 150, 1000],
      ...[1, 2, 3].map((n) => [`.z${n}`, [{ opacity: 0, transform: "translate(-8px, 12px) scale(.4)" }, { opacity: 1, transform: "none" }], 120 + n * 190, 320])],
    argent: [[".billet", [{ transform: "translateY(46px) rotate(10deg)" }, { transform: "translateY(-5px) rotate(-8deg)", offset: 0.7 }, { transform: "rotate(-5deg)" }], 60, 560],
      ...PIECES.map((_, i) => [`.m${i}`, [{ opacity: 0, transform: "translateY(-60px)" }, { opacity: 1, offset: 0.4 }, { opacity: 1, transform: "none" }], 220 + i * 70, 260, "ease-in"])],
    etoiles: [1, 2, 3, 4].map((n) => [`.s${n}`, surgit, 60 + n * 130, 380]),
    menage: [[".balai", tourne(14, -20, 18, -16, 6), 80, 1100], ...[1, 2, 3].map((n) => [`.p${n}`, [{ opacity: 1, transform: "translate(-34px, 0)" }, { opacity: 0, transform: `translate(${10 + n * 6}px, -${n * 9}px)` }], 340, 480]), ...[1, 2, 3].map((n) => [`.e${n}`, scintille, 420 + n * 130, 560])],
    avion: [[".vol", tourne(-64, 62), 60, 1150], [".trace", [{ strokeDashoffset: 100 }, { strokeDashoffset: 0 }], 120, 1060], [".meridien", [{ transform: "scaleX(1)" }, { transform: "scaleX(-1)" }], 0, 1300]],
    cocktail: [[".liquide", [{ transform: "scale(0)" }, { transform: "scale(1)" }], 200, 420], [".paille", [{ opacity: 0, transform: "translateY(-36px)" }, { opacity: 1, transform: "none" }], 420, 260], [".tranche", surgit, 540, 340], [".tout", tourne(0, -8, 7, 0), 820, 420], [".b1", monte(-16), 560, 560], [".b2", monte(-14), 720, 520]],
    assiette: [[".plat", tourne(-90, 0), 0, 420], [".fourchette", [{ opacity: 0, transform: "translateX(-30px)" }, { opacity: 1, transform: "none" }], 280, 320], [".couteau", [{ opacity: 0, transform: "translateX(30px)" }, { opacity: 1, transform: "none" }], 400, 320], ...[1, 2, 3].map((n) => [`.v${n}`, monte(-12), 480 + n * 90, 600])],
    photos: [[".ph1", [{ opacity: 0, transform: "translateY(-50px) rotate(14deg)" }, { opacity: 1, transform: "rotate(-9deg)" }], 120, 380], [".ph2", [{ opacity: 0, transform: "translateY(-60px) rotate(-16deg)" }, { opacity: 1, transform: "rotate(8deg)" }], 480, 380], [".flash", [{ opacity: 0 }, { opacity: 0.75, offset: 0.25 }, { opacity: 0 }], 860, 320]],
  };
  // Points d'appui des mouvements (par défaut : centre du trait)
  const APPUIS = { cle: { ".clef": "100px 48px", ".maison": "100px 48px" }, valise: { ".etiquette": "100px 72px", ".tout": "100px 165px" }, sommeil: { ".couette": "130px 132px" }, menage: { ".balai": "100px 30px" }, avion: { ".vol": "100px 112px" }, cocktail: { ".liquide": "100px 113px", ".tout": "100px 162px" }, assiette: { ".plat": "100px 112px" } };

  return class {
    /** reprise (facultative) : etat() d'une autre page, pour continuer l'animation là où elle en était. Sinon, on part du dessin n° « depart ».
     *  surDessin(suivant) : appelé à chaque dessin, avec le numéro de celui qui viendra après. */
    constructor(el, parcours, { reprise, depart = 0, surDessin } = {}) {
      Object.assign(this, PARCOURS[parcours], { surDessin });
      const noms = [...new Set(this.suite)];
      el.innerHTML = `<svg viewBox="0 0 200 200" aria-hidden="true" fill="none" stroke="${V}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${noms.map((n) => `<g class="dessin" data-nom="${n}" style="opacity:0">${DESSINS[n]}</g>`).join("")}</svg>`;
      this.svg = el.firstChild;
      this.g = Object.fromEntries(noms.map((n) => [n, this.svg.querySelector(`[data-nom="${n}"]`)]));
      for (const n of noms) for (const [s, , ] of MOUVEMENTS[n]) {
        const cible = this.g[n].querySelector(s), appui = APPUIS[n]?.[s];
        cible.style.transformBox = appui ? "view-box" : "fill-box";
        cible.style.transformOrigin = appui || "center";
      }
      for (const n of noms) Object.assign(this.g[n].style, { transformBox: "view-box", transformOrigin: "100px 165px" });
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) { this.fixe = true; this.g.cle.style.opacity = 1; return; }
      if (!reprise || Date.now() - reprise.debut > 30000) return void this.#jouer(this.suite[depart] ? depart : 0);
      this.tourFait = reprise.tourFait;
      this.#jouer(Math.min(reprise.i, this.suite.length - 1));
      this.debut = reprise.debut;
      const t = Math.min(Date.now() - reprise.debut, DUREE - 50);
      this.svg.getAnimations({ subtree: true }).forEach((a) => (a.currentTime = t));
    }

    #animer(cible, cles, delay, duration, easing = "ease-in-out") {
      return cible.animate(cles, { delay, duration, easing, fill: "both" });
    }

    #jouer(i) {
      if (this.detruite) return;
      this.i = i;
      this.debut = Date.now();
      const suivant = i === this.suite.length - 1 ? this.reprise : i + 1;
      this.surDessin?.(suivant);
      const derniere = this.suite.length - 1, avant = this.actuel;
      // Le dessin précédent sort à gauche pendant que le suivant arrive de la droite
      if (avant) {
        const sortie = this.#animer(avant.g, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateX(-80px) scale(.6)" }], 0, ENTREE * 0.7, "ease-in");
        sortie.finished.then(() => { avant.anims.forEach((a) => a.cancel()); sortie.cancel(); }, () => {});
      }
      const nom = this.suite[i], g = this.g[nom];
      const anims = [
        this.#animer(g, [{ opacity: 0, transform: "translateX(80px) scale(.6)" }, { opacity: 1, transform: "translateX(-3px) scale(1.05, .95)", offset: 0.75 }, { opacity: 1, transform: "none" }], 0, ENTREE, "ease-out"),
        ...MOUVEMENTS[nom].map(([s, cles, debut, duree, allure]) => this.#animer(g.querySelector(s), cles, debut, duree, allure)),
      ];
      this.actuel = { g, anims };
      this.#animer(this.svg, [], 0, DUREE).finished.then(() => {
        if (this.arret) return this.arret(); // on s'arrête sur ce dessin, terminé
        if (i === derniere) {
          this.tourFait = true;
          if (this.fini) return this.fini(); // page déjà prête : on s'arrête sur la clé
        }
        this.#jouer(suivant);
      }, () => {});
    }

    etat() {
      return { i: this.i, debut: this.debut, tourFait: this.tourFait };
    }

    /** Page prête : promesse tenue à la fin du premier tour complet (tout de suite s'il est déjà fait). */
    terminer() {
      if (this.fixe || this.tourFait) return Promise.resolve();
      return (this.promesse ??= new Promise((ok) => (this.fini = ok)));
    }

    /** Page prête : promesse tenue dès que le dessin en cours est terminé. */
    finirDessin() {
      return this.fixe ? Promise.resolve() : new Promise((ok) => (this.arret = ok));
    }

    detruire() {
      this.detruite = true;
      this.svg.getAnimations({ subtree: true }).forEach((a) => a.cancel());
      this.svg.remove();
    }
  };
})();

const Attente = (() => {
  const MAXIMUM = 4000; // ms : au-delà, la page s'affiche, avec un sablier sur ce qui manque encore
  const FONDU = 350; // ms, comme la transition CSS
  // Bouton « Passer » : pendant le tour complet qui suit le choix dans la pop-up, et en version de démo seulement (GitHub Pages, ou site ouvert sur cet ordinateur ou son réseau local), jamais sur l'hébergement définitif
  const DEMO = location.protocol === "file:" || /(^|\.)github\.io$|^(localhost|127\.0\.0\.1|\[::1\])$|^(192\.168|10\.\d+|172\.(1[6-9]|2\d|3[01]))\.\d+\.\d+$/.test(location.hostname);
  const RACINE = new URL("../", document.currentScript.src).href;
  const SANS_ARRIVEE = "sansArrivee" in document.currentScript.dataset;
  const html = document.documentElement;
  const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));

  // Mémoire du navigateur (elle peut être bloquée : le site marche sans)
  const memoire = (type) => ({
    lire: (cle) => { try { return JSON.parse(window[type].getItem(cle)); } catch { return null; } },
    ecrire: (cle, v) => { try { v == null ? window[type].removeItem(cle) : window[type].setItem(cle, JSON.stringify(v)); } catch { /* bloquée */ } },
  });
  const visiteur = memoire("localStorage"); // mc-parcours : dernier choix dans la pop-up, "client" ou "proprietaire" ; mc-suivant : prochain dessin à montrer ; mc-logo
  const visite = memoire("sessionStorage"); // mc-tour : animation à poursuivre sur la page suivante
  const parcours = () => visiteur.lire("mc-parcours");
  const choisir = (p) => visiteur.ecrire("mc-parcours", p);

  if (window.self !== window.top) return { enCadre: true, prete: Promise.resolve(), parcours, choisir };

  let ecran = null, histoire = null;
  let passe = false, passer; // clic sur « Passer »
  let passee = new Promise(() => {});
  const afficher = (p, { tourComplet = false, reprise, depart } = {}) => {
    ecran = document.createElement("div");
    ecran.className = "attente";
    ecran.setAttribute("role", "status");
    ecran.innerHTML = `<div class="attente-dessin"></div><p>Chargement<span class="attente-points" aria-hidden="true">...</span></p>${DEMO && tourComplet ? '<button type="button" class="attente-passer">Passer</button>' : ""}<img class="attente-logo" alt="">`;
    passe = false;
    passee = new Promise((ok) => (passer = ok));
    ecran.querySelector("button")?.addEventListener("click", () => { passe = true; passer(); });
    ecran.querySelector("img").src = visiteur.lire("mc-logo") || RACINE + "img/logo.png";
    html.append(ecran); // à côté de <body>, qui est masqué (et peut ne pas exister encore)
    histoire = new Histoire(ecran.firstChild, p === "proprietaire" ? p : "client", { reprise, depart, surDessin: (i) => visiteur.ecrire("mc-suivant", i) });
  };
  const enlever = () => {
    html.classList.remove("en-attente");
    histoire?.detruire();
    ecran?.remove();
    ecran = histoire = null;
  };
  const effacer = async () => {
    html.classList.remove("en-attente");
    if (!ecran) return;
    ecran.classList.add("sort");
    await pause(FONDU);
    enlever();
  };

  /** Choix dans la pop-up : un tour complet, puis la page demandée (url) ou l'action sur la page en cours. */
  const tour = async (p, { url, action }) => {
    afficher(p, { tourComplet: true });
    ecran.classList.add("entre");
    await pause(200);
    html.classList.add("en-attente");
    if (url) {
      addEventListener("pagehide", () => histoire && !passe && visite.ecrire("mc-tour", { p, ...histoire.etat() }), { once: true });
      location.href = url;
      return;
    }
    await Promise.race([histoire.terminer(), passee]);
    action();
    await effacer();
  };

  /* Arrivée sur la page */
  const suite = visite.lire("mc-tour");
  visite.ecrire("mc-tour", null);
  const htmlPret = new Promise((ok) => document.addEventListener("DOMContentLoaded", ok, { once: true }));
  // Tout est chargé : la page, puis les photos « loading=lazy » déjà à l'écran (le navigateur ne les compte pas)
  const aLEcran = (img) => { const r = img.getBoundingClientRect(); return r.width && r.top < innerHeight && r.bottom > 0 && r.left < innerWidth && r.right > 0; };
  const chargee = new Promise((ok) => addEventListener("load", ok, { once: true }))
    .then(() => pause(100)) // le temps qu'elles démarrent : avant, le navigateur les dit déjà « complètes »
    .then(() => Promise.all(
    [...document.images].filter((img) => !img.complete && aLEcran(img)).map((img) => new Promise((ok) => { img.addEventListener("load", ok); img.addEventListener("error", ok); }))));
  const toutPret = Promise.race([chargee, pause(MAXIMUM)]);
  if (!SANS_ARRIVEE) html.classList.add("en-attente");
  const prete = (async () => {
    if (SANS_ARRIVEE) return;
    if (suite) {
      afficher(suite.p, { tourComplet: true, reprise: suite });
      await Promise.race([toutPret.then(() => histoire?.terminer()), passee]);
    } else {
      afficher(parcours(), { depart: visiteur.lire("mc-suivant") ?? 1 });
      await toutPret;
      await histoire?.finirDessin();
    }
    await effacer();
  })();

  // Logo choisi dans l'administration : retenu pour s'afficher tout de suite aux prochaines pages
  htmlPret.then(() => {
    if (typeof SITE === "undefined") return;
    const logo = SITE.logo ? new URL(asset(SITE.logo), location.href).href : null;
    visiteur.ecrire("mc-logo", logo);
    if (logo && ecran) ecran.querySelector(".attente-logo").src = logo;
  });
  // Retour arrière : le navigateur ressort la page telle qu'on l'a quittée, animation comprise
  addEventListener("pageshow", (e) => e.persisted && enlever());

  return { prete, parcours, choisir, tour };
})();

/* Sablier sur les photos et la carte qui tardent : le sable coule, puis le sablier se retourne, en boucle.
 * Dessiné ici (et non dans un fichier image) pour s'afficher même quand la connexion est lente. Classe « en-chargement » : voir css/style.css. */
(() => {
  if (window.self !== window.top) return;
  const RETARD = 300; // ms avant de montrer le sablier
  const ABANDON = 20000; // ms : carte qui ne répond pas, on rend la main
  const dessin = (texte) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 190 130"><style>
    .t{animation:t 4s infinite}.h{transform-origin:95px 50px;animation:h 4s linear infinite}.b{transform-origin:95px 82px;animation:b 4s linear infinite}.f{animation:f 4s infinite}
    .t{transform-origin:95px 50px;animation-timing-function:ease-in-out}
    @keyframes h{0%{transform:scale(1)}74%,100%{transform:scale(0)}}@keyframes b{0%{transform:scaleY(0)}74%,100%{transform:scaleY(1)}}
    @keyframes f{0%,72%{opacity:1}74%,100%{opacity:0}}@keyframes t{0%,78%{transform:rotate(0)}96%,100%{transform:rotate(180deg)}}
    @media (prefers-reduced-motion:reduce){.t,.h,.b,.f{animation:none}.h{transform:scale(.7)}.b{transform:scaleY(.5)}}</style>
    <g class="t"><g fill="#c9a25e"><path class="h" d="M77 18H113V24C113 37 97 42 95 50C93 42 77 37 77 24Z"/><path class="b" d="M113 82H77V76C77 63 93 58 95 50C97 58 113 63 113 76Z"/><path class="f" d="M94 48h2v34h-2z"/></g>
    <path d="M74 15V24C74 39 91 42 91 50S74 61 74 76V85M116 15V24C116 39 99 42 99 50S116 61 116 76V85M67 14H123M67 86H123" fill="none" stroke="#1e3d34" stroke-width="5" stroke-linecap="round"/></g>
    <text x="95" y="119" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="600" fill="#1e3d34">${texte}</text></svg>`;
  for (const [nom, texte] of [["photo", "Photo en cours de chargement"], ["carte", "Carte en cours de chargement"]])
    document.documentElement.style.setProperty(`--sablier-${nom}`, `url("data:image/svg+xml,${encodeURIComponent(dessin(texte))}")`);

  const CIBLES = "img:not(.hero-bg), .map-frame iframe"; // pas la grande photo d'accueil : du texte est posé dessus
  const finis = new WeakSet();
  const fini = (e) => {
    if (!e.target.matches?.("img, iframe")) return;
    finis.add(e.target);
    e.target.classList.remove("en-chargement");
  };
  // (une photo « lazy » pas encore démarrée se dit « complète » : on vérifie aussi qu'elle a une taille)
  const pret = (el) => finis.has(el) || (el.tagName === "IMG" && (!el.getAttribute("src") || (el.complete && el.naturalWidth > 0)));
  const suivre = (el) => setTimeout(() => {
    if (pret(el) || el.offsetWidth < 130 || el.offsetHeight < 100) return; // ni logos ni pictogrammes
    el.classList.add("en-chargement");
    if (el.tagName === "IFRAME" && el.loading !== "lazy") setTimeout(() => el.classList.remove("en-chargement"), ABANDON);
  }, RETARD);
  // « load » et « error » ne remontent pas : écoutés à la descente
  document.addEventListener("load", fini, true);
  document.addEventListener("error", fini, true);
  new MutationObserver((liste) => {
    for (const m of liste) {
      if (m.type === "attributes") {
        if (m.target.matches(CIBLES)) { finis.delete(m.target); suivre(m.target); }
      } else for (const n of m.addedNodes) {
        if (n.nodeType !== 1) continue;
        if (n.matches(CIBLES)) suivre(n);
        n.querySelectorAll(CIBLES).forEach(suivre);
      }
    }
  }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["src"] });
})();
