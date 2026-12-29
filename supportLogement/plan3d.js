/*
 * Plan du logement : un plan vu de dessus (2D) qui se redessine en 3D.
 * Dessiné en SVG à partir des pièces décrites dans js/data.js (champ "plan"), sans bibliothèque.
 *
 * La même scène sert aux deux vues : en 2D on la regarde à la verticale (les murs ne sont que leur trait),
 * en 3D on l'incline et on la fait tourner : les murs prennent leur hauteur.
 */

const PLAN_SOLS = {
  sejour: "#ead9bd", chambre: "#f0e3cb", bureau: "#f0e3cb", cuisine: "#e5e3dd", sdb: "#dce7e7", wc: "#dce7e7",
  entree: "#ece6db", circulation: "#ece6db", terrasse: "#cfdcb4", autre: "#ece6db",
};
const PLAN_EPAISSEUR = 0.16; // épaisseur des murs (m)
const PLAN_ALLEGE = 0.9; // hauteur sous les fenêtres (m)
const PLAN_LINTEAU = 2.15; // haut des fenêtres (m)
const PLAN_COUPE = 1.45; // murs coupés à cette hauteur (vue « en coupe ») pour voir l'intérieur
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
  const H = Math.min(plan.hauteur || 2.6, PLAN_COUPE);
  const haut = Math.min(PLAN_LINTEAU, H);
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
      if (PLAN_LINTEAU < H) boite(PLAN_LINTEAU, H, "fenetre");
      vitres.push(
        s.sens === "h"
          ? [[a, s.c, PLAN_ALLEGE], [b, s.c, PLAN_ALLEGE], [b, s.c, haut], [a, s.c, haut]]
          : [[s.c, a, PLAN_ALLEGE], [s.c, b, PLAN_ALLEGE], [s.c, b, haut], [s.c, a, haut]]
      );
    }
  }
  return { paves, vitres };
}

/* ===== Mobilier et jardin =====
 * Chaque meuble est un petit modèle fait de pavés (B) et de boules (S), décrit dans un repère local :
 * u le long du mur, v vers l'intérieur de la pièce, z en hauteur. Les meubles sont posés automatiquement
 * contre les murs (ou au centre), sans gêner portes et passages, et sans masquer les fenêtres quand ils sont hauts.
 */
const MOB = {
  bois: "#c8a57a", boisFonce: "#8a6a4b", tissu: "#8c9e90", coussin: "#c98a68", coussin2: "#e1c48f",
  lin: "#f6f1e6", blanc: "#fdfcf9", plaid: "#c9a25e", abatJour: "#f4e6c6", metal: "#55524d",
  tapis: "#dcc7a6", ecran: "#2e3233", facade: "#ece7dd", planTravail: "#6b655d", inox: "#d3d8da", inox2: "#e0e4e6",
  ceramique: "#fbfbf9", eau: "#bfdbe3", pot: "#b97a5c", feuille: "#6f9160", feuilleClaire: "#93b277",
  chaise: "#3f5a50", chaisePied: "#2f453d", armoire: "#ebe2d2", verre: "verre",
};
const FLEURS = ["#e7a9a0", "#f2d27c", "#d9a3c4", "#f0b98a"];
const B = (u0, u1, v0, v1, z0, z1, c) => ({ u0, u1, v0, v1, z0, z1, c });
const S = (u, v, z, r, c) => ({ u, v, z, r, c, boule: true });

function modeleLit(l, chevets) {
  const c = chevets ? 0.48 : 0;
  const w = l + 2 * c;
  const el = [
    B(c, c + l, 0, 0.08, 0, 0.85, MOB.boisFonce), // tête de lit
    B(c, c + l, 0.08, 2.05, 0, 0.28, MOB.bois), // sommier
    B(c + 0.02, c + l - 0.02, 0.1, 2.03, 0.28, 0.5, MOB.lin), // couette
    B(c, c + l, 1.45, 1.9, 0.5, 0.53, MOB.plaid), // plaid
  ];
  const n = l > 1.1 ? 2 : 1, lo = (l - 0.16 - (n - 1) * 0.08) / n;
  for (let i = 0; i < n; i++) {
    const a = c + 0.08 + i * (lo + 0.08);
    el.push(B(a, a + lo, 0.14, 0.5, 0.5, 0.62, MOB.blanc)); // oreillers
  }
  if (chevets) {
    for (const a of [0.02, w - 0.44]) {
      el.push(B(a, a + 0.42, 0.04, 0.44, 0, 0.5, MOB.bois));
      el.push(B(a + 0.15, a + 0.27, 0.18, 0.3, 0.5, 0.58, MOB.metal));
      el.push(B(a + 0.09, a + 0.33, 0.12, 0.36, 0.58, 0.78, MOB.abatJour));
    }
  }
  return { w, d: 2.05, el };
}

function modeleSalon(W) {
  const t = W / 2;
  return {
    w: W, d: 2.45,
    el: [
      B(0, W, 0, 0.22, 0, 0.82, MOB.tissu), // dossier
      B(0, W, 0.22, 0.95, 0, 0.42, MOB.tissu), // assise
      B(0, 0.2, 0.22, 0.95, 0.42, 0.62, MOB.tissu), // accoudoirs
      B(W - 0.2, W, 0.22, 0.95, 0.42, 0.62, MOB.tissu),
      B(0.3, 0.75, 0.22, 0.36, 0.42, 0.72, MOB.coussin), // coussins
      B(W - 0.75, W - 0.3, 0.22, 0.36, 0.42, 0.72, MOB.coussin2),
      B(0.05, W - 0.05, 0.95, 2.45, 0, 0.012, MOB.tapis), // tapis
      B(t - 0.45, t + 0.45, 1.45, 1.9, 0.012, 0.3, MOB.boisFonce), // table basse
      B(t - 0.5, t + 0.5, 1.4, 1.95, 0.3, 0.36, MOB.bois),
      B(t - 0.35, t - 0.05, 1.55, 1.78, 0.36, 0.4, MOB.coussin), // livres
      S(t + 0.22, 1.67, 0.43, 0.07, MOB.feuille), // petit bouquet
    ],
  };
}

const modeleMeubleTV = () => ({
  w: 1.5, d: 0.42, haut: true,
  el: [
    B(0, 1.5, 0, 0.4, 0, 0.45, MOB.bois),
    B(0.68, 0.82, 0.12, 0.26, 0.45, 0.47, MOB.metal),
    B(0.3, 1.2, 0.16, 0.2, 0.47, 1.02, MOB.ecran),
    S(1.35, 0.2, 0.56, 0.09, MOB.feuilleClaire),
  ],
});

function modeleTable(L, chaisesParCote) {
  const el = [B(0, L, 0.5, 1.3, 0.7, 0.75, MOB.bois)];
  for (const u of [0.06, L - 0.12]) for (const v of [0.56, 1.18]) el.push(B(u, u + 0.06, v, v + 0.06, 0, 0.7, MOB.boisFonce));
  const pos = chaisesParCote === 1 ? [L / 2] : [L * 0.27, L * 0.73];
  for (const uc of pos) {
    for (const loin of [false, true]) {
      const v0 = loin ? 1.34 : 0.06, v1 = v0 + 0.4;
      el.push(B(uc - 0.14, uc + 0.14, v0 + 0.06, v1 - 0.06, 0, 0.42, MOB.chaisePied));
      el.push(B(uc - 0.2, uc + 0.2, v0, v1, 0.42, 0.47, MOB.chaise));
      el.push(loin ? B(uc - 0.2, uc + 0.2, v1 - 0.05, v1, 0.47, 0.88, MOB.chaise) : B(uc - 0.2, uc + 0.2, v0, v0 + 0.05, 0.47, 0.88, MOB.chaise));
    }
  }
  el.push(S(L / 2, 0.9, 0.82, 0.07, FLEURS[0])); // bouquet
  return { w: L, d: 1.8, el };
}

const modeleCuisine = (L) => ({
  w: L, d: 0.62,
  el: [
    B(0, L, 0, 0.6, 0, 0.86, MOB.facade),
    B(0, L, 0, 0.62, 0.86, 0.9, MOB.planTravail),
    B(L * 0.22, L * 0.22 + 0.5, 0.1, 0.48, 0.9, 0.905, MOB.inox), // évier
    B(L * 0.6, L * 0.6 + 0.55, 0.06, 0.54, 0.9, 0.905, MOB.ecran), // plaques
    S(0.16, 0.2, 0.99, 0.08, MOB.feuilleClaire), // pot d'herbes
  ],
});
const modeleFrigo = () => ({ w: 0.62, d: 0.65, haut: true, el: [B(0, 0.62, 0, 0.65, 0, 1.2, MOB.inox), B(0, 0.62, 0, 0.65, 1.2, 1.9, MOB.inox2)] });
const modeleBaignoire = () => ({ w: 1.7, d: 0.75, el: [B(0, 1.7, 0, 0.75, 0, 0.55, MOB.ceramique), B(0.1, 1.6, 0.1, 0.65, 0.55, 0.556, MOB.eau)] });
const modeleDouche = () => ({ w: 0.9, d: 0.9, haut: true, el: [B(0, 0.9, 0, 0.9, 0, 0.05, MOB.ceramique), B(0, 0.6, 0.9, 0.9, 0.05, 2, MOB.verre)] });
const modeleLavabo = () => ({ w: 0.6, d: 0.45, el: [B(0, 0.6, 0, 0.45, 0, 0.8, MOB.bois), B(0.1, 0.5, 0.06, 0.4, 0.8, 0.86, MOB.ceramique)] });
const modeleWC = () => ({ w: 0.4, d: 0.68, el: [B(0.02, 0.38, 0, 0.18, 0, 0.8, MOB.ceramique), B(0.06, 0.34, 0.18, 0.66, 0, 0.4, MOB.ceramique)] });
const modeleArmoire = () => ({ w: 1, d: 0.58, haut: true, el: [B(0, 0.49, 0, 0.58, 0, 2, MOB.armoire), B(0.51, 1, 0, 0.58, 0, 2, MOB.armoire)] });
const modeleCommode = () => ({ w: 0.8, d: 0.45, el: [B(0, 0.8, 0, 0.45, 0, 0.75, MOB.bois), S(0.6, 0.22, 0.84, 0.09, MOB.feuilleClaire)] });
const modelePlante = () => ({
  w: 0.42, d: 0.42,
  el: [B(0.08, 0.34, 0.08, 0.34, 0, 0.32, MOB.pot), S(0.21, 0.21, 0.6, 0.27, MOB.feuille), S(0.26, 0.16, 0.86, 0.15, MOB.feuilleClaire)],
});
const modeleLampadaire = () => ({
  w: 0.36, d: 0.36, haut: true,
  el: [B(0.1, 0.26, 0.1, 0.26, 0, 0.03, MOB.metal), B(0.165, 0.195, 0.165, 0.195, 0.03, 1.45, MOB.metal), B(0.04, 0.32, 0.04, 0.32, 1.45, 1.72, MOB.abatJour)],
});
const modeleConsole = () => ({
  w: 0.9, d: 0.32,
  el: [
    B(0.03, 0.07, 0.03, 0.29, 0, 0.72, MOB.boisFonce), B(0.83, 0.87, 0.03, 0.29, 0, 0.72, MOB.boisFonce),
    B(0, 0.9, 0, 0.32, 0.72, 0.78, MOB.bois), S(0.22, 0.16, 0.87, 0.09, MOB.feuilleClaire), B(0.5, 0.74, 0.08, 0.24, 0.78, 0.81, MOB.coussin),
  ],
});
const modeleBureau = () => ({
  w: 1.1, d: 1.1,
  el: [
    B(0.03, 0.08, 0.05, 0.55, 0, 0.72, MOB.boisFonce), B(1.02, 1.07, 0.05, 0.55, 0, 0.72, MOB.boisFonce), B(0, 1.1, 0, 0.6, 0.72, 0.76, MOB.bois),
    B(0.41, 0.69, 0.72, 0.98, 0, 0.42, MOB.chaisePied), B(0.35, 0.75, 0.66, 1.04, 0.42, 0.47, MOB.chaise), B(0.35, 0.75, 0.99, 1.04, 0.47, 0.9, MOB.chaise),
  ],
});
const modeleTransat = () => ({ w: 0.65, d: 1.8, el: [B(0, 0.65, 0, 0.45, 0, 0.7, MOB.lin), B(0, 0.65, 0.45, 1.8, 0, 0.32, MOB.blanc), B(0.1, 0.55, 0.55, 0.85, 0.32, 0.4, MOB.coussin2)] });
const modeleMassif = () => ({
  w: 1.3, d: 0.6,
  el: [
    S(0.28, 0.3, 0.24, 0.26, MOB.feuille), S(0.65, 0.3, 0.3, 0.3, MOB.feuilleClaire), S(1.02, 0.3, 0.24, 0.26, MOB.feuille),
    S(0.5, 0.22, 0.55, 0.06, FLEURS[0]), S(0.8, 0.36, 0.6, 0.06, FLEURS[1]), S(1.08, 0.26, 0.5, 0.05, FLEURS[2]),
  ],
});

const OPPOSE = { n: "s", s: "n", o: "e", e: "o" };
const chevauche = (a, b, m = 0) => a.x0 < b.x1 + m && b.x0 < a.x1 + m && a.y0 < b.y1 + m && b.y0 < a.y1 + m;

/** Ouvertures (portes, passages ou fenêtres) situées sur un côté d'une pièce : intervalles le long du mur. */
function planOuverturesCote(plan, p, cote, types) {
  const h = cote === "n" || cote === "s";
  const ligne = { n: p.y, s: p.y + p.p, o: p.x, e: p.x + p.l }[cote];
  const [d0, d1] = h ? [p.x, p.x + p.l] : [p.y, p.y + p.p];
  return (plan.ouvertures || [])
    .filter((o) => types.includes(o.type) && o.sens === (h ? "h" : "v") && Math.abs((h ? o.y : o.x) - ligne) < 0.01)
    .map((o) => (h ? [o.x, o.x + o.l] : [o.y, o.y + o.l]))
    .filter(([a, b]) => b > d0 && a < d1);
}

/** Meubles de tout le logement : pavés et boules dans le repère du plan, et ombres portées au sol. */
function planMobilier(plan) {
  const objets = [];
  const ombres = [];
  // Zones à laisser libres : devant les portes (avec leur débattement) et les passages
  const zones = [];
  for (const o of plan.ouvertures || []) {
    if (o.type === "fenetre") continue;
    const pr = o.type === "porte" ? 0.5 : 0.7;
    const v = o.vers || 1;
    if (o.sens === "h") {
      zones.push({ x0: o.x, x1: o.x + o.l, y0: o.y - pr, y1: o.y + pr });
      if (o.type === "porte") zones.push({ x0: o.x, x1: o.x + o.l, y0: Math.min(o.y, o.y + v * o.l), y1: Math.max(o.y, o.y + v * o.l) });
    } else {
      zones.push({ x0: o.x - pr, x1: o.x + pr, y0: o.y, y1: o.y + o.l });
      if (o.type === "porte") zones.push({ x0: Math.min(o.x, o.x + v * o.l), x1: Math.max(o.x, o.x + v * o.l), y0: o.y, y1: o.y + o.l });
    }
  }
  const occupes = [];

  for (const p of plan.pieces) {
    const infos = ["n", "s", "o", "e"].map((c) => ({
      c,
      long: c === "n" || c === "s" ? p.l : p.p,
      porte: planOuverturesCote(plan, p, c, ["porte", "passage"]).length > 0,
      fenetre: planOuverturesCote(plan, p, c, ["fenetre"]).length > 0,
    }));
    const SCORES = {
      calme: (i) => (i.porte ? 4 : 0) + (i.fenetre ? 1 : 0) - i.long * 0.1, // mur plein de préférence
      long: (i) => (i.porte ? 4 : 0) - i.long, // le plus long mur sans porte
      fenetre: (i) => (i.fenetre ? 0 : 2) + (i.porte ? 3 : 0) - i.long * 0.1, // près d'une fenêtre
    };
    const cotesTries = (tri) => [...infos].sort((a, b) => SCORES[tri](a) - SCORES[tri](b)).map((i) => i.c);

    const poser = (m, o = {}) => {
      for (const cote of o.cotes || cotesTries(o.tri || "calme")) {
        const h = cote === "n" || cote === "s";
        const long = h ? p.l : p.p, prof = h ? p.p : p.l, debut = h ? p.x : p.y;
        const libreU = long - m.w - 0.14;
        if (libreU < 0 || prof - m.d - 0.14 < 0) continue;
        const viseU = o.axe != null ? o.axe - debut - m.w / 2 : 0.07 + (o.cible ?? 0.5) * libreU;
        const us = [];
        for (let U = 0.07; U <= 0.07 + libreU + 1e-6; U += 0.05) us.push(U);
        us.sort((a, b) => Math.abs(a - viseU) - Math.abs(b - viseU));
        let ecarts = [o.ecart ?? 0.1];
        if (o.centre) {
          ecarts = [];
          for (let g = 0.1; g <= prof - m.d - 0.07 + 1e-6; g += 0.05) ecarts.push(g);
          const mil = (prof - m.d) / 2;
          ecarts.sort((a, b) => Math.abs(a - mil) - Math.abs(b - mil));
        }
        const fenetres = m.haut ? planOuverturesCote(plan, p, cote, ["fenetre"]) : [];
        for (const g of ecarts) {
          for (const U of us) {
            const f = {
              n: (u, v) => [p.x + U + u, p.y + g + v],
              s: (u, v) => [p.x + U + m.w - u, p.y + p.p - g - v],
              o: (u, v) => [p.x + g + v, p.y + U + m.w - u],
              e: (u, v) => [p.x + p.l - g - v, p.y + U + u],
            }[cote];
            const [ax, ay] = f(0, 0), [bx, by] = f(m.w, m.d);
            const r = { x0: Math.min(ax, bx), x1: Math.max(ax, bx), y0: Math.min(ay, by), y1: Math.max(ay, by) };
            if (r.x0 < p.x + 0.07 || r.x1 > p.x + p.l - 0.07 || r.y0 < p.y + 0.07 || r.y1 > p.y + p.p - 0.07) continue;
            if (zones.some((z) => chevauche(r, z)) || occupes.some((z) => chevauche(r, z, 0.04))) continue;
            const [a, b] = h ? [r.x0, r.x1] : [r.y0, r.y1];
            if (g < 0.3 && fenetres.some(([fa, fb]) => a < fb && fa < b)) continue; // meuble haut devant une fenêtre
            occupes.push(r);
            for (const e of m.el) {
              if (e.boule) {
                const [x, y] = f(e.u, e.v);
                objets.push({ boule: true, x, y, z: e.z, r: e.r, c: e.c });
                continue;
              }
              const [x0, y0] = f(e.u0, e.v0), [x1, y1] = f(e.u1, e.v1);
              const box = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), y0: Math.min(y0, y1), y1: Math.max(y0, y1), z0: e.z0, z1: e.z1, c: e.c };
              objets.push(box);
              if (e.z0 < 0.05 && e.z1 > 0.2 && e.c !== MOB.verre) ombres.push(box);
            }
            return { cote, axe: h ? (r.x0 + r.x1) / 2 : (r.y0 + r.y1) / 2 };
          }
        }
      }
      return null;
    };
    const premier = (...essais) => {
      for (const [m, o] of essais) {
        const r = poser(m, o);
        if (r) return r;
      }
      return null;
    };

    const nom = p.nom.toLowerCase();
    const surface = p.l * p.p;
    switch (p.type) {
      case "chambre":
        premier([modeleLit(1.4, true), { tri: "calme" }], [modeleLit(1.4, false), { tri: "calme" }], [modeleLit(0.9, true), { tri: "calme" }], [modeleLit(0.9, false), { tri: "calme" }]);
        premier([modeleArmoire(), { tri: "calme", cible: 0 }], [modeleCommode(), { tri: "calme", cible: 0 }]);
        poser(modelePlante(), { tri: "fenetre", cible: 1 });
        break;
      case "sejour": {
        const salon = premier([modeleSalon(2.2), { tri: "calme" }], [modeleSalon(1.8), { tri: "calme" }]);
        if (salon) poser(modeleMeubleTV(), { cotes: [OPPOSE[salon.cote]], axe: salon.axe });
        if (nom.includes("cuisine")) {
          const cuis = premier([modeleCuisine(2.4), { tri: "long", cible: 1 }], [modeleCuisine(1.8), { tri: "long", cible: 1 }]);
          if (cuis) poser(modeleFrigo(), { cotes: [cuis.cote], cible: 0 });
        }
        if (surface >= 14) premier([modeleTable(1.2, 2), { tri: "fenetre", ecart: 0.35 }], [modeleTable(0.8, 1), { tri: "fenetre", ecart: 0.3 }]);
        poser(modelePlante(), { tri: "fenetre", cible: 0 });
        poser(modeleLampadaire(), { tri: "calme", cible: 1 });
        poser(modelePlante(), { tri: "calme", cible: 0 });
        break;
      }
      case "cuisine": {
        const cuis = premier([modeleCuisine(2.8), { tri: "long", cible: 0 }], [modeleCuisine(2.2), { tri: "long", cible: 0 }], [modeleCuisine(1.6), { tri: "long", cible: 0 }]);
        if (cuis) premier([modeleFrigo(), { cotes: [cuis.cote], cible: 1 }], [modeleFrigo(), { tri: "calme" }]);
        premier([modeleTable(1.2, 2), { centre: true }], [modeleTable(0.8, 1), { centre: true }]);
        poser(modelePlante(), { tri: "fenetre", cible: 1 });
        break;
      }
      case "sdb":
        premier([modeleBaignoire(), { tri: "calme", cible: 0 }], [modeleDouche(), { tri: "calme", cible: 0 }]);
        poser(modeleLavabo(), { tri: "calme", cible: 1 });
        poser(modeleWC(), { tri: "calme", cible: 1 });
        break;
      case "wc":
        poser(modeleWC(), { tri: "calme" });
        break;
      case "bureau":
        poser(modeleBureau(), { tri: "fenetre" });
        poser(modelePlante(), { tri: "calme", cible: 1 });
        break;
      case "terrasse":
        premier([modeleTable(0.8, 1), { centre: true }]);
        poser(modeleTransat(), { tri: "long", cible: 1 });
        poser(modeleMassif(), { tri: "long", cible: 0 });
        poser(modeleMassif(), { tri: "calme", cible: 1 });
        poser(modelePlante(), { tri: "calme", cible: 0 });
        break;
      case "entree":
        poser(modeleConsole(), { tri: "calme" });
        poser(modelePlante(), { tri: "calme", cible: 1 });
        break;
      default:
        poser(modelePlante(), { tri: "calme", cible: 1 });
    }
  }
  return { objets, ombres };
}

/** Socle en gazon façon maquette, avec arbres et massifs tout autour du logement. */
function planJardin(plan) {
  const xs = plan.pieces.flatMap((p) => [p.x, p.x + p.l]);
  const ys = plan.pieces.flatMap((p) => [p.y, p.y + p.p]);
  const [bx0, bx1, by0, by1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const M = 1.4;
  const socle = { x0: bx0 - M, x1: bx1 + M, y0: by0 - M, y1: by1 + M, z0: -0.22, z1: 0, c: "#cbb998", dessus: "#e1e8d1" };
  // Tirage pseudo-aléatoire stable : le même plan donne toujours le même jardin
  let graine = Math.round((bx1 - bx0) * 97 + (by1 - by0) * 131 + plan.pieces.length * 17);
  const alea = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
  const libre = (x, y, r) => !plan.pieces.some((p) => x + r > p.x - 0.12 && x - r < p.x + p.l + 0.12 && y + r > p.y - 0.12 && y - r < p.y + p.p + 0.12);
  const objets = [];
  const ombres = [];
  const coins = [[bx0 - M / 2, by0 - M / 2], [bx1 + M / 2, by0 - M / 2], [bx1 + M / 2, by1 + M / 2], [bx0 - M / 2, by1 + M / 2]];
  coins.forEach(([ax, ay], i) => {
    const [bx, by] = coins[(i + 1) % 4];
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 1.7));
    for (let k = 0; k < n; k++) {
      const x = ax + ((bx - ax) * k) / n, y = ay + ((by - ay) * k) / n;
      const tirage = k === 0 ? 0 : alea();
      if (tirage < 0.32) {
        const r = k === 0 ? 0.5 : 0.4 + alea() * 0.1;
        if (!libre(x, y, r)) continue;
        objets.push({ x0: x - 0.05, x1: x + 0.05, y0: y - 0.05, y1: y + 0.05, z0: 0, z1: 0.6, c: MOB.boisFonce });
        objets.push({ boule: true, x, y, z: 0.6 + r * 0.75, r, c: MOB.feuille });
        objets.push({ boule: true, x: x + r * 0.3, y: y - r * 0.25, z: 0.6 + r * 1.3, r: r * 0.6, c: MOB.feuilleClaire });
        ombres.push({ x, y, r: r * 1.05 });
      } else if (tirage < 0.82) {
        const r = 0.24 + alea() * 0.1;
        if (!libre(x, y, r)) continue;
        objets.push({ boule: true, x, y, z: r * 0.85, r, c: alea() < 0.5 ? MOB.feuille : MOB.feuilleClaire });
        if (alea() < 0.6) objets.push({ boule: true, x: x - r * 0.3, y: y - r * 0.2, z: r * 1.6, r: 0.06, c: FLEURS[Math.floor(alea() * FLEURS.length)] });
        ombres.push({ x, y, r });
      }
    }
  });
  return { socle, objets, ombres };
}

/** Ordre d'affichage (du plus loin au plus proche) d'objets en pavés englobants, pour une direction de vue g. */
function planOrdre(objs, g) {
  const n = objs.length;
  const succ = Array.from({ length: n }, () => []);
  const deg = new Int32Array(n);
  const AXES = [["x0", "x1", 0], ["y0", "y1", 1], ["z0", "z1", 2]];
  const devant = (A, B) => {
    let separes = false;
    for (const [lo, hi, k] of AXES) {
      const ab = A[hi] <= B[lo] + 1e-6, ba = B[hi] <= A[lo] + 1e-6;
      if (!ab && !ba) continue;
      if (Math.abs(g[k]) < 1e-9) { separes = true; continue; }
      // Un plan perpendiculaire à l'axe k les sépare : celui du côté de l'observateur passe devant
      return ab === g[k] > 0 ? -1 : 1;
    }
    return separes ? 0 : A.prof < B.prof ? -1 : 1; // pavés imbriqués (angles de murs) : profondeur du centre
  };
  for (let i = 0; i < n; i++) {
    const A = objs[i];
    for (let j = i + 1; j < n; j++) {
      const B = objs[j];
      if (A.sx1 <= B.sx0 || B.sx1 <= A.sx0 || A.sy1 <= B.sy0 || B.sy1 <= A.sy0) continue;
      const o = devant(A, B);
      if (o < 0) { succ[i].push(j); deg[j]++; } else if (o > 0) { succ[j].push(i); deg[i]++; }
    }
  }
  const fait = new Uint8Array(n);
  const ordre = [];
  for (let k = 0; k < n; k++) {
    let m = -1;
    for (let i = 0; i < n; i++) if (!fait[i] && deg[i] <= 0 && (m < 0 || objs[i].prof < objs[m].prof)) m = i;
    if (m < 0) for (let i = 0; i < n; i++) if (!fait[i] && (m < 0 || objs[i].prof < objs[m].prof)) m = i; // cycle : on tranche
    fait[m] = 1;
    ordre.push(objs[m]);
    for (const j of succ[m]) deg[j]--;
  }
  return ordre;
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
  const mobilier = planMobilier(plan);
  const jardin = planJardin(plan);
  // Tout ce qui a du volume, trié à chaque image : murs (dessus vert sapin), vitres, meubles, arbres
  const objets = [
    ...paves.map((b) => ({ ...b, c: b.type === "fenetre" ? "#e9eef0" : "#f6f1e8", dessus: b.type === "fenetre" ? "#8fb3bd" : "murs" })),
    ...vitres.map((v) => {
      const xs = v.map((q) => q[0]), ys = v.map((q) => q[1]), zs = v.map((q) => q[2]);
      return { vitre: v, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys), z0: Math.min(...zs), z1: Math.max(...zs) };
    }),
    ...mobilier.objets.map((o) => (o.boule ? { ...o, x0: o.x - o.r, x1: o.x + o.r, y0: o.y - o.r, y1: o.y + o.r, z0: o.z - o.r, z1: o.z + o.r } : o)),
    ...jardin.objets.map((o) => (o.boule ? { ...o, x0: o.x - o.r, x1: o.x + o.r, y0: o.y - o.r, y1: o.y + o.r, z0: o.z - o.r, z1: o.z + o.r } : o)),
  ];
  // Texture des sols : lames de parquet dans le sens de la pièce, carrelage dans les pièces d'eau
  const textures = [];
  for (const p of plan.pieces) {
    if (p.type === "terrasse") continue;
    const carreaux = ["sdb", "wc", "cuisine"].includes(p.type);
    const pas = carreaux ? (p.type === "cuisine" ? 0.45 : 0.3) : 0.2;
    const sensX = carreaux || p.l >= p.p; // lames parallèles au grand côté
    if (sensX || carreaux) for (let y = p.y + pas; y < p.y + p.p - 0.01; y += pas) textures.push([[p.x, y, 0.002], [p.x + p.l, y, 0.002]]);
    if (!sensX || carreaux) for (let x = p.x + pas; x < p.x + p.l - 0.01; x += pas) textures.push([[x, p.y, 0.002], [x, p.y + p.p, 0.002]]);
  }
  // Dégradés des boules (feuillages, fleurs) : reflet en haut à gauche
  const prefixe = `pl${Math.random().toString(36).slice(2, 7)}`;
  const couleursBoules = [...new Set(objets.filter((o) => o.boule).map((o) => o.c))];
  const idDegrade = (c) => `${prefixe}-${couleursBoules.indexOf(c)}`;
  const eclaircir = (hex, k) => {
    const v = parseInt(hex.slice(1), 16);
    return `rgb(${[(v >> 16) & 255, (v >> 8) & 255, v & 255].map((x) => Math.round(k > 1 ? x + (255 - x) * (k - 1) : x * k)).join(",")})`;
  };
  const degrades = `<defs>${couleursBoules.map((c) => `<radialGradient id="${idDegrade(c)}" cx="0.38" cy="0.34" r="0.7"><stop offset="0" stop-color="${eclaircir(c, 1.28)}"/><stop offset="0.65" stop-color="${c}"/><stop offset="1" stop-color="${eclaircir(c, 0.78)}"/></radialGradient>`).join("")}</defs>`;
  const xs = plan.pieces.flatMap((p) => [p.x, p.x + p.l]);
  const ys = plan.pieces.flatMap((p) => [p.y, p.y + p.p]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const surface = plan.pieces.filter((p) => p.type !== "terrasse").reduce((s, p) => s + p.l * p.p, 0);

  const root = document.createElement("div");
  // Dessus des murs : couleur principale de la charte (variable CSS --brand), lue une fois la page affichée
  let teinteMurs = null;
  const couleurMurs = () => {
    if (!teinteMurs && root.isConnected) teinteMurs = getComputedStyle(root).getPropertyValue("--brand").trim() || "#1e3d34";
    return teinteMurs || "#1e3d34";
  };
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
      <div class="plan3d-boussole" aria-hidden="true">
        <svg viewBox="-20 -20 40 40" width="42" height="42"><circle r="19" fill="rgba(255,255,255,0.9)" stroke="#e2d9cb"/><g class="plan3d-aiguille"><text y="-10" text-anchor="middle" font-size="8" font-weight="700" fill="currentColor">N</text><path d="M0 -8 L4 2 L0 0 L-4 2 Z" fill="currentColor"/><path d="M0 12 L4 2 L0 4 L-4 2 Z" fill="#c9b99c"/></g></svg>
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
  const boussole = root.querySelector(".plan3d-aiguille");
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
    const g = [sa * st, ca * st, ct]; // direction de l'observateur (profondeur croissante vers lui)
    const visible = (n) => n[0] * g[0] + n[1] * g[1] + n[2] * g[2] > 1e-4;
    const pts = (l) => l.map(([X, Y]) => `${X.toFixed(3)},${Y.toFixed(3)}`).join(" ");
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    const borne = ([X, Y]) => {
      minX = Math.min(minX, X); maxX = Math.max(maxX, X); minY = Math.min(minY, Y); maxY = Math.max(maxY, Y);
    };
    const out = [];
    const faces = (b) => [
      { n: [0, -1, 0], q: [[b.x0, b.y0, b.z0], [b.x1, b.y0, b.z0], [b.x1, b.y0, b.z1], [b.x0, b.y0, b.z1]] },
      { n: [0, 1, 0], q: [[b.x0, b.y1, b.z0], [b.x1, b.y1, b.z0], [b.x1, b.y1, b.z1], [b.x0, b.y1, b.z1]] },
      { n: [-1, 0, 0], q: [[b.x0, b.y0, b.z0], [b.x0, b.y1, b.z0], [b.x0, b.y1, b.z1], [b.x0, b.y0, b.z1]] },
      { n: [1, 0, 0], q: [[b.x1, b.y0, b.z0], [b.x1, b.y1, b.z0], [b.x1, b.y1, b.z1], [b.x1, b.y0, b.z1]] },
      { n: [0, 0, 1], q: [[b.x0, b.y0, b.z1], [b.x1, b.y0, b.z1], [b.x1, b.y1, b.z1], [b.x0, b.y1, b.z1]], dessus: true },
    ];
    const pave = (b) => {
      for (const f of faces(b)) {
        if (!visible(f.n)) continue;
        const c = f.q.map((q) => P(...q));
        c.forEach(borne);
        if (b.c === MOB.verre) {
          out.push(`<polygon points="${pts(c)}" fill="rgba(170,205,215,0.32)" stroke="#9cbcc6" stroke-width="0.02"/>`);
          continue;
        }
        const couleur = f.dessus && b.dessus ? (b.dessus === "murs" ? couleurMurs() : b.dessus) : planOmbre(b.c, f.n);
        out.push(`<polygon points="${pts(c)}" fill="${couleur}" stroke="${couleur}" stroke-width="0.012" stroke-linejoin="round"/>`);
      }
    };

    // 0. Socle en gazon (sous tout le reste)
    pave(jardin.socle);

    // 1. Sols, puis leur texture (lames de parquet ou carrelage)
    for (const p of plan.pieces) {
      const c = [P(p.x, p.y, 0), P(p.x + p.l, p.y, 0), P(p.x + p.l, p.y + p.p, 0), P(p.x, p.y + p.p, 0)];
      c.forEach(borne);
      const terr = p.type === "terrasse";
      out.push(`<polygon points="${pts(c)}" fill="${PLAN_SOLS[p.type] || PLAN_SOLS.autre}" stroke="${terr ? "#a9b48f" : "none"}" stroke-width="0.04"${terr ? ' stroke-dasharray="0.15 0.1"' : ""}/>`);
    }
    out.push(`<path d="${textures.map(([a, b]) => `M${pts([P(...a)])}L${pts([P(...b)])}`).join("")}" stroke="rgba(120,90,50,0.13)" stroke-width="0.012" fill="none"/>`);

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

    // 3. Ombres douces au sol (lumière du nord-ouest : ombres décalées vers le sud-est)
    const ombre = [];
    for (const b of mobilier.ombres) {
      const d = 0.05 + b.z1 * 0.06;
      ombre.push(`M${pts([P(b.x0 + d, b.y0 + d, 0.003), P(b.x1 + d, b.y0 + d, 0.003), P(b.x1 + d, b.y1 + d, 0.003), P(b.x0 + d, b.y1 + d, 0.003)])}Z`);
    }
    for (const o of jardin.ombres) {
      const l = [];
      for (let i = 0; i < 16; i++) l.push(P(o.x + 0.2 + o.r * Math.cos((i / 16) * 2 * Math.PI), o.y + 0.25 + o.r * Math.sin((i / 16) * 2 * Math.PI), 0.003));
      ombre.push(`M${pts(l)}Z`);
    }
    out.push(`<path d="${ombre.join("")}" fill="rgba(70,55,35,0.11)"/>`);

    // 4. Murs, mobilier, arbres et vitres, du plus loin au plus proche
    for (const o of objets) {
      if (o.boule) {
        const [X, Y, Z] = P(o.x, o.y, o.z);
        Object.assign(o, { sx0: X - o.r, sx1: X + o.r, sy0: Y - o.r, sy1: Y + o.r, prof: Z });
        borne([X - o.r, Y - o.r]);
        borne([X + o.r, Y + o.r]);
        continue;
      }
      let sx0 = Infinity, sx1 = -Infinity, sy0 = Infinity, sy1 = -Infinity;
      for (const x of [o.x0, o.x1]) for (const y of [o.y0, o.y1]) for (const z of [o.z0, o.z1]) {
        const [X, Y] = P(x, y, z);
        sx0 = Math.min(sx0, X); sx1 = Math.max(sx1, X); sy0 = Math.min(sy0, Y); sy1 = Math.max(sy1, Y);
      }
      Object.assign(o, { sx0, sx1, sy0, sy1, prof: P((o.x0 + o.x1) / 2, (o.y0 + o.y1) / 2, (o.z0 + o.z1) / 2)[2] });
    }
    for (const o of planOrdre(objets, g)) {
      if (o.vitre) {
        out.push(`<polygon points="${pts(o.vitre.map((q) => P(...q)))}" fill="rgba(150,196,214,0.38)" stroke="#7fa9b8" stroke-width="0.025"/>`);
      } else if (o.boule) {
        const [X, Y] = P(o.x, o.y, o.z);
        out.push(`<circle cx="${X.toFixed(3)}" cy="${Y.toFixed(3)}" r="${o.r}" fill="url(#${idDegrade(o.c)})"/>`);
      } else pave(o);
    }

    // 5. Noms des pièces
    for (const p of plan.pieces) {
      // Taille du texte adaptée à la largeur de la pièce (nom masqué si la pièce est trop étroite)
      const fs = Math.min(0.34, (p.l - 0.3) / (p.nom.length * 0.56));
      if (fs < 0.17) continue;
      const [X, Y] = P(p.x + p.l / 2, p.y + p.p / 2, 0);
      out.push(`<text x="${X.toFixed(3)}" y="${Y.toFixed(3)}" font-size="${fs}" text-anchor="middle" class="plan3d-nom">${esc(p.nom)}<tspan x="${X.toFixed(3)}" dy="${fs * 1.25}" class="plan3d-m2">${fmtM2(p.l * p.p)}</tspan></text>`);
    }

    // Cadrage : tout le plan à zoom 1, puis zoom centré sur le milieu du plan
    const pad = 0.4;
    const w = (maxX - minX + 2 * pad) / vue.z, h = (maxY - minY + 2 * pad) / vue.z;
    const mx = (minX + maxX) / 2, my = (minY + maxY) / 2;
    svg.setAttribute("viewBox", `${(mx - w / 2).toFixed(3)} ${(my - h / 2).toFixed(3)} ${w.toFixed(3)} ${h.toFixed(3)}`);
    svg.innerHTML = degrades + out.join("");
    boussole.setAttribute("transform", `rotate(${((Math.atan2(sa, ca * ct) * 180) / Math.PI).toFixed(1)})`);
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
  requestAnimationFrame(() => !teinteMurs && dessine()); // la couleur de la charte n'est lisible qu'une fois le plan dans la page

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
