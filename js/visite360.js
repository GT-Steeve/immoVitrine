/* Visite 360° : une photo panoramique par point de vue, reliées par des flèches (sans bibliothèque, WebGL).
 *
 * Photo attendue : panorama équirectangulaire, deux fois plus large que haut, en deux tailles dans img/visite360/ :
 *   <photo>-6k.webp (6144 × 3072, ordinateur) et <photo>-4k.webp (4096 × 2048, téléphone).
 *
 * Angles en degrés. cap : 0 = centre de la photo, positif vers la droite (bord droit = 180).
 *   Pour placer une flèche : cap = (position horizontale dans la photo / largeur - 0,5) × 360.
 * nord : à ajouter au cap pour obtenir la direction sur le plan (0 = haut du plan, 90 = droite).
 */
const VISITE360 = {
  depart: "salon",
  points: {
    salon: {
      nom: "Salon", photo: "salon", cap: -35, nord: -66, plan: [0, 0, 74, 42],
      vers: [{ id: "cuisine", cap: 151 }, { id: "chambre", cap: -155 }],
      credit: { titre: "Brown Photostudio 04", auteur: "Sergej Majboroda", page: "brown_photostudio_04" },
    },
    cuisine: {
      nom: "Cuisine", photo: "cuisine", cap: 175, nord: 25, plan: [74, 0, 46, 42],
      vers: [{ id: "salon", cap: -115 }],
      credit: { titre: "Brown Photostudio 02", auteur: "Sergej Majboroda", page: "brown_photostudio_02" },
    },
    chambre: {
      nom: "Chambre", photo: "chambre", cap: 80, nord: 94, plan: [38, 42, 82, 38],
      vers: [{ id: "salon", cap: -133 }, { id: "bain", cap: 169 }],
      credit: { titre: "Hotel Room", auteur: "Greg Zaal", page: "hotel_room" },
    },
    bain: {
      nom: "Salle de bain", court: "Bain", photo: "salle-de-bain", cap: -10, nord: -31, plan: [0, 42, 38, 38],
      vers: [{ id: "chambre", cap: 121 }],
      credit: { titre: "Modern Bathroom", auteur: "Adrian Kubasa", page: "modern_bathroom" },
    },
  },
};

(function () {
  const hote = document.getElementById("visite360");
  if (!hote) return;
  const { points, depart } = VISITE360;
  const RAD = Math.PI / 180;
  const borne = (v, min, max) => Math.min(Math.max(v, min), max);
  const tour = (a) => ((((a + 180) % 360) + 360) % 360) - 180; // ramène un angle entre -180 et 180

  /* ----- Page ----- */
  const icone = (d) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  hote.innerHTML = `
    <div class="v360-vue">
      <canvas tabindex="0" role="application" aria-label="Photo 360°. Flèches du clavier pour regarder autour de soi, + et - pour zoomer."></canvas>
      <div class="v360-fleches"></div>
      <p class="v360-piece" aria-live="polite"></p>
      <div class="v360-plan" aria-hidden="true">
        <svg viewBox="0 0 120 80">
          ${Object.entries(points).map(([id, p]) => {
            const [x, y, l, h] = p.plan;
            return `<rect data-vers="${id}" x="${x}" y="${y}" width="${l}" height="${h}"/><text x="${x + l / 2}" y="${y + h - 5}">${esc(p.court || p.nom)}</text>`;
          }).join("")}
          <path class="v360-cone"/><circle r="3.2"/>
        </svg>
      </div>
      <div class="v360-outils">
        <button type="button" data-zoom="-12" aria-label="Zoomer">${icone('<path d="M12 5v14M5 12h14"/>')}</button>
        <button type="button" data-zoom="12" aria-label="Dézoomer">${icone('<path d="M5 12h14"/>')}</button>
        <button type="button" data-plein aria-label="Plein écran" aria-pressed="false">${icone('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>')}</button>
      </div>
      <p class="v360-etat" role="status">Chargement de la visite…</p>
    </div>
    <div class="v360-pieces" role="group" aria-label="Pièces du logement">
      ${Object.entries(points).map(([id, p]) => `<button type="button" class="btn btn-outline btn-small" data-vers="${id}">${esc(p.nom)}</button>`).join("")}
    </div>`;
  const $ = (s) => hote.querySelector(s);
  const vue = $(".v360-vue"), toile = $("canvas"), etat = $(".v360-etat"), fleches = $(".v360-fleches");
  const cone = $(".v360-cone"), repere = $(".v360-plan circle"), boutonPlein = $("[data-plein]");
  document.getElementById("visite360-credits").innerHTML =
    "Logement fictif, composé pour l'essai de photos prises dans des lieux différents. Photos libres de droits (CC0), Poly Haven : " +
    Object.values(points).map(({ credit: c }) => `<a href="https://polyhaven.com/a/${c.page}">${esc(c.titre)}</a> (${esc(c.auteur)})`).join(", ") + ".";

  const enPanne = (html) => {
    vue.classList.add("est-en-panne");
    $(".v360-pieces").hidden = true;
    etat.innerHTML = html;
  };
  // Page ouverte par double-clic : le navigateur interdit à WebGL de lire les photos du disque
  if (location.protocol === "file:")
    return enPanne("La visite a besoin d'un serveur local. Dans le dossier du site, lancez <code>python -m http.server 8000</code>, puis ouvrez <code>localhost:8000/pages/visite360.html</code>.");

  /* ----- Dessin ----- */
  const gl = toile.getContext("webgl", { antialias: false, alpha: false });
  if (!gl) return enPanne("Votre navigateur ne peut pas afficher la visite 360° (WebGL indisponible).");
  let u; // emplacements des variables du shader
  const preparer = () => {
    const prog = gl.createProgram();
    const shader = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(prog, s);
    };
    shader(gl.VERTEX_SHADER, "attribute vec2 p; varying vec2 e; void main() { e = p; gl_Position = vec4(p, 0., 1.); }");
    // vA, vB : (cap, hauteur, tangente du demi-champ vertical) des deux photos ; m : fondu de A vers B
    shader(gl.FRAGMENT_SHADER, `precision highp float;
      varying vec2 e; uniform sampler2D A, B; uniform vec3 vA, vB; uniform float r, m;
      vec4 lire(sampler2D photo, vec3 v) {
        vec3 d = normalize(vec3(e.x * r * v.z, e.y * v.z, 1.));
        float y = d.y * cos(v.y) + d.z * sin(v.y), z = d.z * cos(v.y) - d.y * sin(v.y);
        return texture2D(photo, vec2(fract((atan(d.x, z) + v.x) / 6.2831853 + .5), .5 - asin(clamp(y, -1., 1.)) / 3.1415927));
      }
      void main() { gl_FragColor = m <= 0. ? lire(A, vA) : mix(lire(A, vA), lire(B, vB), m); }`);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const sommet = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(sommet);
    gl.vertexAttribPointer(sommet, 2, gl.FLOAT, false, 0, 0);
    u = Object.fromEntries(["A", "B", "vA", "vB", "r", "m"].map((n) => [n, gl.getUniformLocation(prog, n)]));
    return true;
  };
  if (!preparer()) return enPanne("La visite 360° n'a pas pu démarrer sur cet appareil.");

  const TAILLE = gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 6144 && Math.min(screen.width, screen.height) > 700 ? "6k" : "4k";
  const images = new Map(); // photos téléchargées ou en cours (compressées : seule la photo affichée occupe la carte graphique)
  const charger = (id) => {
    if (!images.has(id)) {
      const img = new Image();
      const promesse = new Promise((ok, ko) => {
        img.onload = () => ok(img);
        img.onerror = () => {
          images.delete(id); // un nouvel essai reste possible
          ko(new Error("photo introuvable"));
        };
      });
      img.src = asset(`img/visite360/${points[id].photo}-${TAILLE}.webp`);
      images.set(id, promesse);
    }
    return images.get(id);
  };
  const texture = (img) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    for (const [k, v] of [["WRAP_S", "CLAMP_TO_EDGE"], ["WRAP_T", "CLAMP_TO_EDGE"], ["MIN_FILTER", "LINEAR"], ["MAG_FILTER", "LINEAR"]])
      gl.texParameteri(gl.TEXTURE_2D, gl["TEXTURE_" + k], gl[v]);
    return t;
  };

  /* ----- État de la visite ----- */
  const CHAMP = { min: 35, max: 95 };
  const champInitial = () => (vue.clientHeight > vue.clientWidth ? 85 : 70);
  const regard = { cap: 0, hauteur: -4, champ: champInitial() };
  const elan = { cap: 0, hauteur: 0 };
  let ici = null; // point de vue affiché
  let texA = null, texB = null, passage = null; // passage : fondu en cours vers le point suivant
  let demande = 0; // numéro du dernier déplacement demandé (les précédents sont abandonnés)
  let touchee = reduceMotion(); // avant le premier geste, la vue tourne doucement
  let visible = true, prevue = false, dernier = 0;

  const redessiner = () => {
    if (prevue) return;
    prevue = true;
    requestAnimationFrame(image);
  };

  function image(temps) {
    prevue = false;
    const dt = Math.min(temps - dernier, 50) / 1000;
    dernier = temps;
    if (!ici || !texA || !visible || gl.isContextLost()) return;
    let encore = false;
    if (!touchee && !passage) {
      regard.cap += 4 * dt;
      encore = true;
    }
    if (!geste.size && (Math.abs(elan.cap) > 1 || Math.abs(elan.hauteur) > 1)) {
      tourner(elan.cap * dt, elan.hauteur * dt);
      const frein = Math.exp(-4 * dt);
      elan.cap *= frein;
      elan.hauteur *= frein;
      encore = true;
    }

    const dpr = Math.min(devicePixelRatio || 1, 2);
    const L = Math.round(vue.clientWidth * dpr), H = Math.round(vue.clientHeight * dpr);
    if (toile.width !== L || toile.height !== H) {
      toile.width = L;
      toile.height = H;
    }
    gl.viewport(0, 0, L, H);
    const envoyer = (nom, r) => gl.uniform3f(u[nom], r.cap * RAD, r.hauteur * RAD, Math.tan((r.champ * RAD) / 2));
    let m = 0, a = regard;
    if (passage) {
      const t = borne((temps - passage.debut) / passage.duree, 0, 1);
      m = t * t * (3 - 2 * t);
      a = { ...passage.de, champ: passage.de.champ * (1 - 0.3 * m) }; // on avance dans la photo que l'on quitte
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, texB);
      if (t >= 1) {
        gl.deleteTexture(texA);
        texA = texB;
        texB = passage = null;
        m = 0;
        a = regard;
        vue.classList.remove("est-en-route");
      } else encore = true;
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texA);
    gl.uniform1i(u.A, 0);
    gl.uniform1i(u.B, passage ? 1 : 0);
    gl.uniform1f(u.r, L / H);
    gl.uniform1f(u.m, m);
    envoyer("vA", a);
    envoyer("vB", regard);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    placerFleches();
    placerRepere();
    if (encore) redessiner();
  }

  function tourner(cap, hauteur) {
    regard.cap = tour(regard.cap + cap);
    regard.hauteur = borne(regard.hauteur + hauteur, -80, 80);
  }
  const zoomer = (d) => {
    regard.champ = borne(regard.champ + d, CHAMP.min, CHAMP.max);
    touchee = true;
    redessiner();
  };

  // Projette chaque flèche (posée au sol, 14° sous l'horizon) à sa place à l'écran
  function placerFleches() {
    const L = vue.clientWidth, H = vue.clientHeight, f = H / 2 / Math.tan((regard.champ * RAD) / 2);
    const sP = Math.sin(regard.hauteur * RAD), cP = Math.cos(regard.hauteur * RAD);
    for (const b of fleches.children) {
      const ecart = (b.dataset.cap - regard.cap) * RAD, bas = -14 * RAD;
      const x = Math.sin(ecart) * Math.cos(bas), z0 = Math.cos(ecart) * Math.cos(bas), y0 = Math.sin(bas);
      const z = z0 * cP + y0 * sP, y = y0 * cP - z0 * sP;
      const devant = z > 0.1;
      b.style.visibility = devant ? "" : "hidden";
      if (devant) b.style.transform = `translate(${(L / 2 + (x / z) * f).toFixed(1)}px, ${(H / 2 - (y / z) * f).toFixed(1)}px) translate(-50%, -28px)`;
    }
  }
  function placerRepere() {
    const p = points[ici], [x, y, l, h] = p.plan, cx = x + l / 2, cy = y + h / 2 - 4;
    const demi = Math.atan(Math.tan((regard.champ * RAD) / 2) * (vue.clientWidth / vue.clientHeight));
    const bord = (a) => `${(cx + 17 * Math.sin(a)).toFixed(1)} ${(cy - 17 * Math.cos(a)).toFixed(1)}`;
    const dir = (regard.cap + p.nord) * RAD;
    cone.setAttribute("d", `M${cx} ${cy}L${bord(dir - demi)}A17 17 0 0 1 ${bord(dir + demi)}Z`);
    repere.setAttribute("cx", cx);
    repere.setAttribute("cy", cy);
  }

  /** Va au point de vue demandé : charge sa photo, puis fond enchaîné. */
  async function aller(id) {
    if (!points[id] || id === ici || passage) return;
    const n = ++demande;
    const attente = setTimeout(() => (etat.textContent = `Chargement : ${points[id].nom}…`), 250);
    let photo;
    try {
      photo = await charger(id);
    } catch {
      if (n === demande) etat.textContent = "La photo n'a pas pu être chargée. Vérifiez la connexion, puis réessayez.";
      return;
    } finally {
      clearTimeout(attente);
    }
    if (n !== demande || passage) return;
    etat.textContent = "";
    const p = points[id], premier = !ici;
    const t = texture(photo);
    if (premier) texA = t;
    else {
      texB = t;
      passage = { debut: performance.now(), duree: reduceMotion() ? 1 : 700, de: { ...regard } };
      vue.classList.add("est-en-route");
    }
    elan.cap = elan.hauteur = 0;
    Object.assign(regard, { cap: p.cap, hauteur: -4, champ: champInitial() });
    ici = id;

    if (fleches.contains(document.activeElement)) toile.focus({ preventScroll: true });
    fleches.innerHTML = p.vers.map((v) => `
      <button type="button" class="v360-fleche" data-vers="${v.id}" data-cap="${v.cap}" aria-label="Aller : ${esc(points[v.id].nom)}">
        <span class="v360-fleche-rond">${icone('<path d="m6 14 6-6 6 6"/>')}</span>
        <span class="v360-fleche-nom">${esc(points[v.id].nom)}</span>
      </button>`).join("");
    $(".v360-piece").textContent = p.nom;
    hote.querySelectorAll(".v360-pieces [data-vers]").forEach((b) => b.setAttribute("aria-current", b.dataset.vers === id));
    hote.querySelectorAll(".v360-plan rect").forEach((r) => r.classList.toggle("est-ici", r.dataset.vers === id));
    redessiner();
    // Pièces voisines préparées en arrière-plan (sauf économiseur de données)
    if (!navigator.connection?.saveData) p.vers.forEach((v) => charger(v.id).catch(() => {}));
  }

  /* ----- Gestes ----- */
  const geste = new Map(); // doigts posés
  let pince = 0, instant = 0;
  const ecartDoigts = () => {
    const [a, b] = [...geste.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  toile.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    toile.setPointerCapture(e.pointerId);
    geste.set(e.pointerId, { x: e.clientX, y: e.clientY });
    touchee = true;
    elan.cap = elan.hauteur = 0;
    instant = e.timeStamp;
    if (geste.size === 2) pince = ecartDoigts();
  });
  toile.addEventListener("pointermove", (e) => {
    const g = geste.get(e.pointerId);
    if (!g) return;
    const dx = e.clientX - g.x, dy = e.clientY - g.y;
    g.x = e.clientX;
    g.y = e.clientY;
    if (geste.size === 2) {
      const d = ecartDoigts();
      if (pince && d) regard.champ = borne((regard.champ * pince) / d, CHAMP.min, CHAMP.max);
      pince = d;
    } else {
      const parPixel = regard.champ / vue.clientHeight; // la photo suit le doigt
      tourner(-dx * parPixel, dy * parPixel);
      const dt = Math.max(e.timeStamp - instant, 1) / 1000;
      elan.cap = borne(0.6 * elan.cap + (0.4 * -dx * parPixel) / dt, -240, 240);
      elan.hauteur = borne(0.6 * elan.hauteur + (0.4 * dy * parPixel) / dt, -240, 240);
      instant = e.timeStamp;
    }
    redessiner();
  });
  const lever = (e) => {
    if (!geste.delete(e.pointerId)) return;
    if (e.timeStamp - instant > 80 || geste.size || reduceMotion()) elan.cap = elan.hauteur = 0; // doigt arrêté avant d'être levé
    redessiner();
  };
  toile.addEventListener("pointerup", lever);
  toile.addEventListener("pointercancel", lever);
  // La molette fait défiler la page ; elle zoome en plein écran (ou avec Ctrl, comme sur une carte)
  toile.addEventListener("wheel", (e) => {
    if (!e.ctrlKey && !vue.classList.contains("est-plein")) return;
    e.preventDefault();
    zoomer(borne(e.deltaY, -60, 60) * 0.1);
  }, { passive: false });
  toile.addEventListener("keydown", (e) => {
    const pas = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, 8], ArrowDown: [0, -8] }[e.key];
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (pas) tourner(...pas);
    else if (e.key === "+" || e.key === "=") zoomer(-8);
    else if (e.key === "-") zoomer(8);
    else return;
    e.preventDefault();
    touchee = true;
    redessiner();
  });

  hote.addEventListener("click", (e) => {
    const b = e.target.closest("[data-vers], [data-zoom], [data-plein]");
    if (!b) return;
    if (b.dataset.vers) aller(b.dataset.vers);
    else if (b.dataset.zoom) zoomer(+b.dataset.zoom);
    else pleinEcran(!vue.classList.contains("est-plein"));
  });

  /* ----- Plein écran : celui du navigateur s'il existe, sinon (iPhone) la vue couvre la page ----- */
  function pleinEcran(oui) {
    vue.classList.toggle("est-plein", oui);
    boutonPlein.setAttribute("aria-pressed", oui);
    boutonPlein.setAttribute("aria-label", oui ? "Quitter le plein écran" : "Plein écran");
    if (oui) vue.requestFullscreen?.().catch(() => {});
    else if (document.fullscreenElement) document.exitFullscreen();
    redessiner();
  }
  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement && vue.classList.contains("est-plein")) pleinEcran(false);
  });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && vue.classList.contains("est-plein")) pleinEcran(false);
  });

  new ResizeObserver(redessiner).observe(vue);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) redessiner();
  }).observe(vue);
  // Le téléphone a repris la mémoire graphique (page en arrière-plan) : on reconstruit
  toile.addEventListener("webglcontextlost", (e) => e.preventDefault());
  toile.addEventListener("webglcontextrestored", async () => {
    texB = passage = null;
    vue.classList.remove("est-en-route");
    if (!ici || !preparer()) return;
    texA = texture(await charger(ici));
    redessiner();
  });

  aller(depart);
})();
