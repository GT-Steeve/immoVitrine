/*
 * Plan du logement : un plan vu de dessus (2D) qui se redessine en 3D.
 * Dessiné en SVG à partir des pièces décrites dans js/data.js (champ "plan"), sans bibliothèque.
 *
 * La même scène sert aux deux vues : en 2D on la regarde à la verticale (les murs ne sont que leur trait),
 * en 3D on l'incline et on la fait tourner : les murs prennent leur hauteur.
 */

const PLAN_SOLS = {
  sejour: "#ead9bd", chambre: "#f0e3cb", bureau: "#f0e3cb", cuisine: "#e5e3dd", sdb: "#dce7e7", wc: "#dce7e7",
  entree: "#ece6db", circulation: "#ece6db", terrasse: "#dfe2d1", autre: "#ece6db",
};
const PLAN_EPAISSEUR = 0.16; // épaisseur des murs (m)
const PLAN_ALLEGE = 0.9; // hauteur sous les fenêtres (m)
const PLAN_LINTEAU = 2.15; // haut des fenêtres (m)
const VUE_2D = { a: 0, t: 0, z: 1 };
const VUE_3D = { a: -0.55, t: 0.6, z: 1 };
const INCLINAISON_MAX = 1.25; // ~72° : au-delà, on ne voit plus les sols
const ZOOM_MIN = 0.7, ZOOM_MAX = 3;
const borner = (v, min, max) => Math.min(max, Math.max(min, v));
const ICONE_PLEIN_ECRAN = '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>';
const ICONE_QUITTER_PLEIN_ECRAN = '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>';
const ICONE = (d) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

/** Murs à partir des pièces : bords fusionnés, découpés par les portes, passages et fenêtres. */
function planMurs(plan) {
  const lignes = { h: new Map(), v: new Map() };
  const ajoute = (sens, c, a, b) => {
    const k = Math.round(c * 1000) / 1000;
    if (!lignes[sens].has(k)) lignes[sens].set(k, []);
    lignes[sens].get(k).push([a, b]);
  };
  for (const p of plan.pieces) {
    if (p.murs === false) continue;
    ajoute("h", p.y, p.x, p.x + p.l);
    ajoute("h", p.y + p.p, p.x, p.x + p.l);
    ajoute("v", p.x, p.y, p.y + p.p);
    ajoute("v", p.x + p.l, p.y, p.y + p.p);
  }

  const segments = [];
  for (const sens of ["h", "v"]) {
    for (const [c, intervalles] of lignes[sens]) {
      intervalles.sort((i, j) => i[0] - j[0]);
      const fusion = [];
      for (const [a, b] of intervalles) {
        const der = fusion[fusion.length - 1];
        if (der && a <= der[1] + 1e-6) der[1] = Math.max(der[1], b);
        else fusion.push([a, b]);
      }
      const ouvertures = (plan.ouvertures || [])
        .filter((o) => o.sens === sens && Math.abs((sens === "h" ? o.y : o.x) - c) < 0.01)
        .map((o) => ({ ...o, a: sens === "h" ? o.x : o.y, b: (sens === "h" ? o.x : o.y) + o.l }))
        .sort((i, j) => i.a - j.a);

      for (const [a, b] of fusion) {
        let cur = a;
        let prolongeDebut = true; // les extrémités libres sont prolongées pour fermer les angles
        for (const o of ouvertures) {
          if (o.b <= a || o.a >= b) continue;
          if (o.a > cur) segments.push({ sens, c, a: cur, b: o.a, type: "mur", d: prolongeDebut, f: false });
          if (o.type === "fenetre") segments.push({ sens, c, a: Math.max(o.a, a), b: Math.min(o.b, b), type: "fenetre" });
          cur = Math.max(cur, o.b);
          prolongeDebut = false;
        }
        if (cur < b) segments.push({ sens, c, a: cur, b, type: "mur", d: prolongeDebut, f: true });
      }
    }
  }
  return segments;
}

/** Pavés 3D (x0, x1, y0, y1, z0, z1) des murs, allèges et linteaux, et vitres des fenêtres. */
function planVolumes(plan) {
  const H = plan.hauteur || 2.6;
  const e = PLAN_EPAISSEUR / 2;
  const paves = [];
  const vitres = [];
  for (const s of planMurs(plan)) {
    const a = s.a - (s.d ? e : 0);
    const b = s.b + (s.f ? e : 0);
    const boite = (z0, z1, type) =>
      paves.push(
        s.sens === "h"
          ? { x0: a, x1: b, y0: s.c - e, y1: s.c + e, z0, z1, type }
          : { x0: s.c - e, x1: s.c + e, y0: a, y1: b, z0, z1, type }
      );
    if (s.type === "mur") boite(0, H, "mur");
    else {
      boite(0, PLAN_ALLEGE, "fenetre");
      boite(PLAN_LINTEAU, H, "fenetre");
      vitres.push(
        s.sens === "h"
          ? [[a, s.c, PLAN_ALLEGE], [b, s.c, PLAN_ALLEGE], [b, s.c, PLAN_LINTEAU], [a, s.c, PLAN_LINTEAU]]
          : [[s.c, a, PLAN_ALLEGE], [s.c, b, PLAN_ALLEGE], [s.c, b, PLAN_LINTEAU], [s.c, a, PLAN_LINTEAU]]
      );
    }
  }
  return { paves, vitres };
}

/** Teinte d'une face selon son orientation (lumière venant du nord-ouest, en hauteur). */
function planOmbre(hex, n) {
  const L = [-0.45, -0.6, 0.66];
  const k = 0.8 + 0.2 * Math.max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]);
  const v = parseInt(hex.slice(1), 16);
  const c = [(v >> 16) & 255, (v >> 8) & 255, v & 255].map((x) => Math.round(x * k));
  return `rgb(${c.join(",")})`;
}

/** Crée le plan interactif d'un logement. Renvoie l'élément. */
function createPlan3D(plan, nom) {
  const H = plan.hauteur || 2.6;
  const { paves, vitres } = planVolumes(plan);
  const xs = plan.pieces.flatMap((p) => [p.x, p.x + p.l]);
  const ys = plan.pieces.flatMap((p) => [p.y, p.y + p.p]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const surface = plan.pieces.filter((p) => p.type !== "terrasse").reduce((s, p) => s + p.l * p.p, 0);

  const root = document.createElement("div");
  root.className = "plan3d";
  root.innerHTML = `
    <div class="plan3d-bar">
      <div class="plan3d-modes" role="group" aria-label="Type de vue">
        <button type="button" data-vue="2d">Plan 2D</button>
        <button type="button" data-vue="3d">Vue 3D</button>
      </div>
    </div>
    <div class="plan3d-vue">
      <div class="plan3d-stage" tabindex="0" role="img" aria-label="Plan de ${esc(nom)}, ${plan.pieces.length} pièces, environ ${Math.round(surface)} m². Flèches du clavier pour tourner et incliner, + et - pour zoomer.">
        <svg preserveAspectRatio="xMidYMid meet"></svg>
      </div>
      <div class="plan3d-nav" role="toolbar" aria-label="Navigation dans le plan">
        <div class="plan3d-nav-groupe" aria-label="Orientation">
          <button type="button" data-nav="gauche" title="Tourner à gauche" aria-label="Tourner à gauche">${ICONE('<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>')}</button>
          <button type="button" data-nav="droite" title="Tourner à droite" aria-label="Tourner à droite">${ICONE('<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/>')}</button>
        </div>
        <div class="plan3d-nav-groupe" aria-label="Inclinaison">
          <button type="button" data-nav="incliner" title="Incliner (plus de relief)" aria-label="Incliner">${ICONE('<path d="M12 5v14"/><path d="m6 13 6 6 6-6"/>')}</button>
          <button type="button" data-nav="redresser" title="Redresser (vers la vue de dessus)" aria-label="Redresser">${ICONE('<path d="M12 19V5"/><path d="m6 11 6-6 6 6"/>')}</button>
        </div>
        <div class="plan3d-nav-groupe" aria-label="Zoom">
          <button type="button" data-nav="zoom-moins" title="Dézoomer" aria-label="Dézoomer">${ICONE('<path d="M5 12h14"/>')}</button>
          <button type="button" data-nav="zoom-plus" title="Zoomer" aria-label="Zoomer">${ICONE('<path d="M12 5v14M5 12h14"/>')}</button>
        </div>
        <button type="button" data-nav="recentrer" title="Revenir à la vue de départ" aria-label="Revenir à la vue de départ">${ICONE('<path d="M3 12 12 4l9 8"/><path d="M5 10v10h14V10"/>')}</button>
        <button type="button" data-plein-ecran title="Plein écran" aria-label="Plein écran">${ICONE(ICONE_PLEIN_ECRAN)}</button>
      </div>
    </div>
`;

  const svg = root.querySelector("svg");
  const stage = root.querySelector(".plan3d-stage");
  const boutons = [...root.querySelectorAll("[data-vue]")];
  const nav = Object.fromEntries([...root.querySelectorAll("[data-nav]")].map((b) => [b.dataset.nav, b]));
  const vue = { ...VUE_2D };
  let cible = null; // vue visée par l'animation en cours
  let manipule = false; // le visiteur a pris la main : on ne lance plus l'animation d'arrivée
  let anim = null;

  const dessine = () => {
    const ca = Math.cos(vue.a), sa = Math.sin(vue.a), ct = Math.cos(vue.t), st = Math.sin(vue.t);
    // Projection orthographique : rotation autour de la verticale (a), puis inclinaison (t)
    const P = (x, y, z) => {
      const X = (x - cx) * ca - (y - cy) * sa;
      const Y = (x - cx) * sa + (y - cy) * ca;
      return [X, Y * ct - z * st, Y * st + z * ct];
    };
    const visible = (n) => (n[0] * sa + n[1] * ca) * st + n[2] * ct > 1e-4;
    const pts = (l) => l.map(([X, Y]) => `${X.toFixed(3)},${Y.toFixed(3)}`).join(" ");
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    const borne = ([X, Y]) => {
      minX = Math.min(minX, X); maxX = Math.max(maxX, X); minY = Math.min(minY, Y); maxY = Math.max(maxY, Y);
    };
    const out = [];

    // 1. Sols
    for (const p of plan.pieces) {
      const c = [P(p.x, p.y, 0), P(p.x + p.l, p.y, 0), P(p.x + p.l, p.y + p.p, 0), P(p.x, p.y + p.p, 0)];
      c.forEach(borne);
      const terr = p.type === "terrasse";
      out.push(`<polygon points="${pts(c)}" fill="${PLAN_SOLS[p.type] || PLAN_SOLS.autre}" stroke="${terr ? "#b9bea6" : "none"}" stroke-width="0.04"${terr ? ' stroke-dasharray="0.15 0.1"' : ""}/>`);
    }

    // 2. Portes : vantail et arc d'ouverture, au sol
    for (const o of plan.ouvertures || []) {
      if (o.type !== "porte") continue;
      const v = o.vers || 1;
      const arc = [];
      for (let i = 0; i <= 12; i++) {
        const ang = (i / 12) * (Math.PI / 2);
        arc.push(o.sens === "h"
          ? P(o.x + o.l * Math.cos(ang), o.y + v * o.l * Math.sin(ang), 0.01)
          : P(o.x + v * o.l * Math.sin(ang), o.y + o.l * Math.cos(ang), 0.01));
      }
      const charniere = P(o.x, o.y, 0.01);
      out.push(`<polyline points="${pts(arc)}" fill="none" stroke="#9a8f7e" stroke-width="0.03" stroke-dasharray="0.08 0.06"/>`);
      out.push(`<polyline points="${pts([charniere, arc[arc.length - 1]])}" fill="none" stroke="#6f665a" stroke-width="0.05"/>`);
    }

    // 3. Murs, allèges, linteaux et vitres, du plus loin au plus proche (algorithme du peintre)
    const elements = paves.map((b) => ({ b, prof: P((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2)[2] }));
    vitres.forEach((v) => {
      const m = v.reduce((s, q) => [s[0] + q[0] / 4, s[1] + q[1] / 4, s[2] + q[2] / 4], [0, 0, 0]);
      elements.push({ v, prof: P(...m)[2] });
    });
    elements.sort((i, j) => i.prof - j.prof);

    for (const el of elements) {
      if (el.v) {
        out.push(`<polygon points="${pts(el.v.map((q) => P(...q)))}" fill="rgba(150,196,214,0.38)" stroke="#7fa9b8" stroke-width="0.025"/>`);
        continue;
      }
      const { x0, x1, y0, y1, z0, z1, type } = el.b;
      const coin = (x, y, z) => P(x, y, z);
      const faces = [
        { n: [0, -1, 0], q: [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]] },
        { n: [0, 1, 0], q: [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]] },
        { n: [-1, 0, 0], q: [[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]] },
        { n: [1, 0, 0], q: [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]] },
        { n: [0, 0, 1], q: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], dessus: true },
      ];
      for (const f of faces) {
        if (!visible(f.n)) continue;
        const c = f.q.map((q) => coin(...q));
        c.forEach(borne);
        const couleur = f.dessus ? (type === "fenetre" ? "#8fb3bd" : "#1e3d34") : planOmbre(type === "fenetre" ? "#e9eef0" : "#f6f1e8", f.n);
        out.push(`<polygon points="${pts(c)}" fill="${couleur}" stroke="${couleur}" stroke-width="0.012" stroke-linejoin="round"/>`);
      }
    }

    // 4. Noms des pièces
    for (const p of plan.pieces) {
      // Taille du texte adaptée à la largeur de la pièce (nom masqué si la pièce est trop étroite)
      const fs = Math.min(0.34, (p.l - 0.3) / (p.nom.length * 0.56));
      if (fs < 0.17) continue;
      const [X, Y] = P(p.x + p.l / 2, p.y + p.p / 2, 0);
      out.push(`<text x="${X.toFixed(3)}" y="${Y.toFixed(3)}" font-size="${fs}" text-anchor="middle" class="plan3d-nom">${esc(p.nom)}<tspan x="${X.toFixed(3)}" dy="${fs * 1.25}" class="plan3d-m2">${fmtM2(p.l * p.p)}</tspan></text>`);
    }

    // Cadrage : tout le plan à zoom 1, puis zoom centré sur le milieu du plan
    const pad = 0.6;
    const w = (maxX - minX + 2 * pad) / vue.z, h = (maxY - minY + 2 * pad) / vue.z;
    const mx = (minX + maxX) / 2, my = (minY + maxY) / 2;
    svg.setAttribute("viewBox", `${(mx - w / 2).toFixed(3)} ${(my - h / 2).toFixed(3)} ${w.toFixed(3)} ${h.toFixed(3)}`);
    svg.innerHTML = out.join("");
    const en3d = vue.t > 0.05;
    boutons.forEach((b) => b.setAttribute("aria-pressed", (b.dataset.vue === "3d") === en3d));
    nav.incliner.disabled = vue.t >= INCLINAISON_MAX - 1e-3;
    nav.redresser.disabled = vue.t <= 1e-3;
    nav["zoom-plus"].disabled = vue.z >= ZOOM_MAX - 1e-3;
    nav["zoom-moins"].disabled = vue.z <= ZOOM_MIN + 1e-3;
  };

  const stop = () => {
    if (anim) cancelAnimationFrame(anim);
    anim = null;
  };

  // Passage animé d'une vue à l'autre : les murs « montent » quand le plan s'incline
  const vers = (cible, duree = 1400) => {
    stop();
    if (reduceMotion()) return Object.assign(vue, cible), dessine();
    const depart = { ...vue };
    const t0 = performance.now();
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const pas = (now) => {
      const k = ease(Math.min(1, (now - t0) / duree));
      vue.a = depart.a + (cible.a - depart.a) * k;
      vue.t = depart.t + (cible.t - depart.t) * k;
      vue.z = depart.z + (cible.z - depart.z) * k;
      dessine();
      anim = k < 1 ? requestAnimationFrame(pas) : null;
    };
    anim = requestAnimationFrame(pas);
  };

  boutons.forEach((b) =>
    b.addEventListener("click", () => {
      manipule = true;
      cible = null;
      vers(b.dataset.vue === "3d" ? VUE_3D : VUE_2D, 1000);
    })
  );

  // Boutons de navigation : chaque clic fait un pas animé depuis la vue actuelle (ou la cible en cours)
  const pas = (da, dt, fz) => {
    manipule = true;
    const base = anim && cible ? cible : vue;
    cible = {
      a: base.a + da,
      t: borner(base.t + dt, 0, INCLINAISON_MAX),
      z: borner(base.z * fz, ZOOM_MIN, ZOOM_MAX),
    };
    vers(cible, 350);
  };
  const ACTIONS = {
    gauche: () => pas(-Math.PI / 8, 0, 1),
    droite: () => pas(Math.PI / 8, 0, 1),
    incliner: () => pas(0, 0.15, 1),
    redresser: () => pas(0, -0.15, 1),
    "zoom-plus": () => pas(0, 0, 1.25),
    "zoom-moins": () => pas(0, 0, 1 / 1.25),
    recentrer: () => ((manipule = true), (cible = null), vers(VUE_3D, 700)),
  };
  // Bouton maintenu : un pas tout de suite, puis l'action continue tant qu'on reste appuyé
  const VITESSES = {
    gauche: [-1.4, 0, 0], droite: [1.4, 0, 0], // rad/s
    incliner: [0, 0.7, 0], redresser: [0, -0.7, 0], // rad/s
    "zoom-plus": [0, 0, Math.LN2], "zoom-moins": [0, 0, -Math.LN2], // x2 par seconde
  };
  let maintien = null;
  const relacher = () => {
    if (!maintien) return;
    clearTimeout(maintien.delai);
    cancelAnimationFrame(maintien.raf);
    maintien = null;
  };
  const maintenir = (nom) => {
    const [va, vt, vz] = VITESSES[nom];
    let t0 = performance.now();
    const boucle = (now) => {
      if (!maintien) return;
      const dt = Math.min(0.05, (now - t0) / 1000);
      t0 = now;
      vue.a += va * dt;
      vue.t = borner(vue.t + vt * dt, 0, INCLINAISON_MAX);
      vue.z = borner(vue.z * Math.exp(vz * dt), ZOOM_MIN, ZOOM_MAX);
      dessine();
      if (nav[nom].disabled) return relacher(); // butée atteinte
      maintien.raf = requestAnimationFrame(boucle);
    };
    stop();
    cible = null;
    maintien.raf = requestAnimationFrame(boucle);
  };

  for (const [nom, b] of Object.entries(nav)) {
    // Clavier (Entrée / Espace) : un pas par appui. Souris et doigt passent par pointerdown.
    b.addEventListener("click", (e) => e.detail === 0 && ACTIONS[nom]());
    b.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || b.disabled) return;
      e.preventDefault();
      relacher();
      ACTIONS[nom]();
      if (VITESSES[nom]) maintien = { delai: setTimeout(() => maintenir(nom), 300) };
    });
    b.addEventListener("pointerleave", relacher);
    b.addEventListener("contextmenu", (e) => e.preventDefault()); // appui long sur mobile
  }
  window.addEventListener("pointerup", relacher);
  window.addEventListener("pointercancel", relacher);
  window.addEventListener("blur", relacher);

  // Plein écran : API du navigateur, sinon (iPhone) le plan recouvre la page
  const cadre = root.querySelector(".plan3d-vue");
  const btnPleinEcran = root.querySelector("[data-plein-ecran]");
  const ecranNatif = () => document.fullscreenElement || document.webkitFullscreenElement;
  const enPleinEcran = () => ecranNatif() === cadre || cadre.classList.contains("is-plein-ecran");
  const majPleinEcran = () => {
    const actif = enPleinEcran();
    const texte = actif ? "Quitter le plein écran" : "Plein écran";
    btnPleinEcran.innerHTML = ICONE(actif ? ICONE_QUITTER_PLEIN_ECRAN : ICONE_PLEIN_ECRAN);
    btnPleinEcran.title = texte;
    btnPleinEcran.setAttribute("aria-label", texte);
    btnPleinEcran.setAttribute("aria-pressed", actif);
    dessine();
  };
  const pleinEcranSimule = (actif) => {
    cadre.classList.toggle("is-plein-ecran", actif);
    document.documentElement.classList.toggle("plan3d-page-figee", actif);
    majPleinEcran();
  };
  btnPleinEcran.addEventListener("click", () => {
    if (ecranNatif() === cadre) return (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    if (cadre.classList.contains("is-plein-ecran")) return pleinEcranSimule(false);
    const demande = cadre.requestFullscreen || cadre.webkitRequestFullscreen;
    if (!demande) return pleinEcranSimule(true);
    Promise.resolve(demande.call(cadre)).catch(() => pleinEcranSimule(true));
    stage.focus({ preventScroll: true });
  });
  document.addEventListener("fullscreenchange", majPleinEcran);
  document.addEventListener("webkitfullscreenchange", majPleinEcran);
  document.addEventListener("keydown", (e) => e.key === "Escape" && cadre.classList.contains("is-plein-ecran") && pleinEcranSimule(false));

  // Rotation à la souris / au doigt : horizontal = tourner, vertical = incliner
  let glisse = null;
  stage.addEventListener("pointerdown", (e) => {
    stop();
    manipule = true;
    glisse = { x: e.clientX, y: e.clientY, a: vue.a, t: vue.t };
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener("pointermove", (e) => {
    if (!glisse) return;
    vue.a = glisse.a + (e.clientX - glisse.x) * 0.008;
    vue.t = borner(glisse.t + (e.clientY - glisse.y) * 0.006, 0, INCLINAISON_MAX);
    dessine();
  });
  const lache = () => (glisse = null);
  stage.addEventListener("pointerup", lache);
  stage.addEventListener("pointercancel", lache);

  // Clavier : flèches = tourner / incliner, + et - = zoom, 0 = vue de départ
  const TOUCHES = { ArrowLeft: "gauche", ArrowRight: "droite", ArrowDown: "incliner", ArrowUp: "redresser", "+": "zoom-plus", "=": "zoom-plus", "-": "zoom-moins", "0": "recentrer" };
  stage.addEventListener("keydown", (e) => {
    const action = TOUCHES[e.key];
    if (!action) return;
    e.preventDefault();
    ACTIONS[action]();
  });

  dessine();

  // Le plan apparaît en 2D, puis se redessine en 3D quand il est visible à l'écran
  const io = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting) {
        io.disconnect();
        setTimeout(() => !manipule && vers(VUE_3D), 500);
      }
    },
    { threshold: 0.5 }
  );
  io.observe(stage);

  return root;
}

function fmtM2(m2) {
  return `${(Math.round(m2 * 10) / 10).toLocaleString("fr-FR")} m²`;
}
