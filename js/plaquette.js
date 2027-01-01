/* Plaquette à feuilleter (accueil et page Propriétaires) : bouton « Voir notre plaquette », ouverte dans une fenêtre, pages qui se tournent.
 * Contenu public fictif, écrit ici ; noms, prix et présentation des formules, logo, coordonnées et photos viennent de content/contenu.json.
 * En local, si support/offre.js (hors dépôt) contient « livret », ce sont les images de la vraie plaquette qui s'affichent.
 * Zoom : boutons + et −, molette, deux doigts ; livret agrandi, on se déplace en maintenant le clic ou au doigt.
 * Grand écran : livret ouvert sur deux pages (3 feuilles recto verso) ; petit écran : une page à la fois. */
(() => {
  const bouton = document.getElementById("plaquette-ouvrir");
  if (!bouton || typeof HTMLDialogElement === "undefined") return;

  /* ----- Pages de démonstration ----- */
  const proprio = CONTENU.pages?.proprietaires || {};
  const [f1 = {}, f2 = {}] = structuredClone(proprio.formules || []); // copie : l'offre privée remplace ces textes en local
  const photo = (l, p) => LOGEMENTS[l % LOGEMENTS.length]?.photos[p] || LOGEMENTS[0]?.photos[0] || "";
  const image = (src, classe = "") => `<img class="pq-photo ${classe}" src="${esc(asset(src))}" alt="" draggable="false">`;
  const PICTOS = {
    personne: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-4 3-6.5 7-6.5s7 2.5 7 6.5"/>',
    maison: '<path d="M4 11.5 12 5l8 6.5M6.5 10v9h11v-9M10.5 19v-5h3v5"/>',
    bouclier: '<path d="M12 3.5 5 6v5.5c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6zM9 12l2.2 2.2L15.2 10"/>',
    courbe: '<path d="M4 4v16h16M7.5 15l4-4.5 3 2.5L20 7M16 7h4v4"/>',
    annonce: '<path d="M4 10v4h3l8 4.5v-13L7 10zM18.5 9.5a4 4 0 0 1 0 5"/>',
    calendrier: '<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
    cle: '<circle cx="8" cy="15.5" r="4"/><path d="M11 12.5 19.5 4M16 7.5l2.5 2.5"/>',
    etoile: '<path d="m12 4 2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.7L7 19l1.1-5.5L4 9.7 9.6 9z"/>',
    euro: '<path d="M17.5 6.5A7 7 0 1 0 17.5 17.5M4 10.5h9M4 13.5h9"/>',
    contrat: '<path d="M6 3.5h8l4 4V20.5H6zM14 3.5v4h4M9 12h6M9 15.5h4"/>',
  };
  const picto = (nom) => `<span class="pq-picto"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PICTOS[nom]}</svg></span>`;
  const tuiles = (liste) => `<div class="pq-tuiles">${liste.map(([p, titre, texte]) => `<div class="pq-tuile"><h4>${picto(p)}${titre}</h4><p>${texte}</p></div>`).join("")}</div>`;
  const tete = (surtitre, titre) => `<p class="pq-surtitre">${surtitre}</p><h3>${titre}</h3>`;
  const nom = esc(SITE.nom);

  const pagesDemo = () => [
    `<div class="pq-couverture">${image(photo(4, 0))}<div>
      <img class="pq-logo logo-img sur-fonce" ${logoImage()} draggable="false">
      <p class="pq-surtitre">${esc(SITE.slogan)}</p>
      <h3>Votre logement entre de bonnes mains</h3>
      <p>Plaquette de démonstration : textes et tarifs fictifs</p></div></div>`,

    `${tete("Notre façon de faire", "Un lieu habité, jamais délaissé")}
    <div class="pq-duo">${image(photo(0, 2), "pq-portrait")}<div>
      <p>Un logement se loue bien quand quelqu'un y passe vraiment : pour ouvrir les volets, changer une ampoule, remarquer ce qui cloche.</p>
      <p>${nom} est une petite équipe en ${esc(SITE.ville)}. Nous connaissons chaque adresse que nous gérons, et chaque propriétaire par son prénom.</p>
      <p class="pq-signature">L'équipe ${nom}</p></div></div>
    ${tuiles([
      ["personne", "Une équipe joignable", "Vous parlez toujours aux mêmes personnes, par téléphone ou par message."],
      ["maison", "Des visites régulières", "Nous passons au logement entre les séjours et notons ce qui doit être repris."],
      ["bouclier", "Des séjours encadrés", "Règles de la maison claires, voyageurs vérifiés, dépôt de garantie demandé."],
      ["courbe", "Des chiffres lisibles", "Chaque mois, un bilan d'une page : nuits louées, revenus, dépenses."],
    ])}`,

    `${tete("Nos formules", "Laquelle vous ressemble ?")}
    <div class="pq-duo pq-prix">${[f1, f2].map((f, i) => `<div class="${i ? "" : "est-fonce"}"><p class="pq-surtitre">${esc(f.surtitre || "")}</p><h4>${esc(f.titre || "")}</h4><strong>${esc(f.prix || "")}</strong><p>${esc(f.prixDetail || "")}</p></div>`).join("")}</div>
    <table><thead><tr><td></td><th scope="col">${esc(f1.titre || "")}</th><th scope="col">${esc(f2.titre || "")}</th></tr></thead><tbody>${[
      ["Pour qui ?", "Vous aimez suivre les résultats de votre bien.", "Vous voulez une somme connue d'avance."],
      ["Revenus", "Ils montent en haute saison, baissent en basse saison.", "Les mêmes toute l'année."],
      ["Votre part", "Choisir les dates que vous gardez pour vous.", "Aucune, une fois le contrat signé."],
      ["Notre part", "Annonces, voyageurs, ménage et linge.", "Tout, y compris les périodes sans voyageurs."],
    ].map(([t, a, b]) => `<tr><th scope="row">${t}</th><td>${a}</td><td>${b}</td></tr>`).join("")}</tbody></table>`,

    `${tete(`${esc(f1.surtitre || "")} · ${esc(f1.prix || "")}`, esc(f1.titre || ""))}
    ${image(photo(1, 1), "pq-bandeau")}
    <p>${esc(f1.texte || "")}</p>
    ${tuiles([
      ["annonce", "L'annonce", "Photos, textes et mise en ligne, puis des retouches régulières."],
      ["calendrier", "Le calendrier", "Tarifs revus chaque semaine. Vos propres séjours sont bloqués en un message."],
      ["cle", "Les arrivées", "Remise des clés en main propre ou boîte à code, avec un guide du logement."],
      ["etoile", "Le ménage", "Linge changé et pièces contrôlées après chaque départ."],
    ])}
    <p class="pq-encart">Une dépense à prévoir ? Un devis, puis votre accord.</p>`,

    `${tete(`${esc(f2.surtitre || "")} · ${esc(f2.prix || "")}`, esc(f2.titre || ""))}
    ${image(photo(0, 1), "pq-bandeau")}
    <p>${esc(f2.texte || "")}</p>
    ${tuiles([
      ["euro", "Un virement régulier", "La même somme, le même jour, que le logement soit occupé ou non."],
      ["maison", "Un bien suivi", "État des lieux complet deux fois par an, avec photos."],
      ["personne", "Aucune démarche", "Ni messages, ni planning, ni clés à remettre."],
      ["contrat", "Un cadre écrit", "Durée, montant et conditions de sortie fixés dès le départ."],
    ])}
    <p class="pq-encart">Montant proposé après visite du logement.</p>`,

    `${tete("Avant le premier séjour", "Préparer votre logement")}
    <ol class="pq-liste">${[
      ["Reportage photo", "Une demi-journée, pièce par pièce", "140 €"],
      ["Grand nettoyage", "Du sol au plafond, vitres comprises", "Sur devis"],
      ["Linge de maison", "Draps, serviettes et torchons pour deux rotations", "Dès 90 €"],
      ["Coup de neuf", "Peinture, luminaires, petit mobilier", "Sur devis"],
      ["Accès autonome", "Boîte à code posée et testée", "Inclus"],
      ["Guide du logement", "Wi-Fi, équipements et bonnes adresses", "Inclus"],
    ].map(([t, d, p], i) => `<li><span>${i + 1}</span><div><strong>${t}</strong><p>${d}</p></div><em>${p}</em></li>`).join("")}</ol>
    <div class="pq-contact"><p class="pq-surtitre">Parlons de votre logement</p><h3>Demandez une estimation</h3>
      <div><p><a href="${telHref()}">${esc(SITE.telephone)}</a><br><a href="mailto:${esc(SITE.email)}">${esc(SITE.email)}</a><br>${esc(SITE.ville)}</p>
      <img class="pq-logo logo-img sur-fonce" ${logoImage()} draggable="false"></div></div>`,
  ];

  /* ----- Livret ----- */
  const DUREE = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 850; // ms, comme la transition CSS
  const FLECHE = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';

  const TRAIT = (d) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const ZOOM_MAX = 4;

  const ouvrir = () => {
    const livret = window.OFFRE_PRIVEE?.livret;
    const pages = livret?.pages?.length
      ? livret.pages.map((p, i) => `<img class="pq-image" src="${esc(asset(p))}" alt="${esc(livret.nom || "Plaquette")}, page ${i + 1}" draggable="false">`)
      : pagesDemo().map((html, i) => `<div class="pq-page${i === 0 || i === 5 ? " sans-numero" : ""}" data-numero="${i + 1}">${html}</div>`);
    const n = pages.length;

    const d = document.createElement("dialog");
    d.className = "plaquette";
    d.setAttribute("aria-label", "Notre plaquette");
    d.innerHTML = `
      <button type="button" class="plaquette-fermer" aria-label="Fermer la plaquette"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
      <div class="plaquette-scene"><div class="plaquette-zoom"><div class="plaquette-livre"></div></div></div>
      <div class="plaquette-barre">
        <button type="button" data-sens="-1" aria-label="Page précédente">${FLECHE}</button>
        <p aria-live="polite"></p>
        <button type="button" data-sens="1" aria-label="Page suivante">${FLECHE}</button>
        <div class="plaquette-reglage" role="group" aria-label="Zoom">
          <button type="button" data-zoom="-1" aria-label="Dézoomer">${TRAIT("M5 12h14")}</button>
          <button type="button" data-zoom="0" aria-label="Revenir à la taille normale">100 %</button>
          <button type="button" data-zoom="1" aria-label="Zoomer">${TRAIT("M5 12h14M12 5v14")}</button>
        </div>
        ${livret?.pdf ? `<a href="${esc(asset(livret.pdf))}" target="_blank" rel="noopener">Ouvrir le PDF</a>` : ""}
      </div>`;
    const scene = d.querySelector(".plaquette-scene");
    const loupe = d.querySelector(".plaquette-zoom");
    const livre = d.querySelector(".plaquette-livre");
    const compteur = d.querySelector(".plaquette-barre > p");
    const [avant, apres] = d.querySelectorAll("[data-sens]");

    let double = null; // livret ouvert sur deux pages
    let feuilles = [];
    let tournees = 0; // nombre de feuilles déjà tournées
    let occupe = false, enAttente = 0;
    const derniere = () => (double ? feuilles.length : feuilles.length - 1);

    const situer = () => {
      feuilles.forEach((f, i) => {
        f.classList.toggle("est-tournee", i < tournees);
        f.style.zIndex = i < tournees ? i + 1 : feuilles.length - i;
        const [recto, verso] = f.children;
        recto.inert = i !== tournees; // seules les pages visibles se parcourent au clavier
        verso.inert = !double || i !== tournees - 1;
      });
      // Fermé (couverture ou dos seul), le livret est centré sur sa seule page visible
      livre.style.transform = double ? `translateX(${tournees === 0 ? -25 : tournees === feuilles.length && n % 2 === 0 ? 25 : 0}%)` : "";
      const a = double ? Math.max(1, tournees * 2) : tournees + 1;
      const b = double ? Math.min(n, tournees * 2 + 1) : a;
      compteur.textContent = a === b ? `Page ${a} sur ${n}` : `Pages ${a} et ${b} sur ${n}`;
      avant.disabled = tournees === 0;
      apres.disabled = tournees >= derniere();
    };
    const tourner = (sens) => {
      const but = tournees + sens;
      if (but < 0 || but > derniere()) return;
      if (occupe) return void (enAttente = sens); // un appui pendant le mouvement : page suivante juste après
      const f = feuilles[sens > 0 ? tournees : but];
      occupe = true;
      tournees = but;
      situer();
      f.style.zIndex = feuilles.length + 1; // la feuille qui tourne passe au-dessus des autres
      f.classList.add("bouge");
      setTimeout(() => {
        f.classList.remove("bouge");
        occupe = false;
        situer();
        const s = enAttente;
        enAttente = 0;
        if (s) tourner(s);
      }, DUREE);
    };
    const mesurer = () => {
      const L = d.clientWidth, H = d.clientHeight, RATIO = 1.4142;
      const pDouble = Math.min((L - 150) / 2, (H - (H < 520 ? 80 : 120)) / RATIO);
      const pSimple = Math.min(L - 32, (H - (H < 520 ? 80 : 140)) / RATIO);
      const deux = L >= 760 && pDouble >= 200;
      if (deux !== double) {
        const page = double === null ? 0 : double ? Math.max(0, tournees * 2 - 1) : tournees;
        double = deux;
        tournees = double ? Math.ceil(page / 2) : page;
        const face = (html, cote) => `<div class="plaquette-face ${cote}">${html}</div>`;
        const lots = double ? Array.from({ length: Math.ceil(n / 2) }, (_, i) => [pages[2 * i], pages[2 * i + 1] || ""]) : pages.map((p) => [p, ""]);
        livre.innerHTML = lots.map(([r, v]) => `<div class="plaquette-feuille">${face(r, "recto")}${face(v, "verso")}</div>`).join("");
        feuilles = [...livre.children];
        livre.classList.toggle("est-double", double);
        livre.querySelectorAll(".pq-logo").forEach(verifierFondDuLogo);
      }
      d.style.setProperty("--p", Math.floor(double ? pDouble : pSimple) + "px");
      livre.classList.add("sans-mouvement"); // changement de taille : pas d'animation
      situer();
      livre.getBoundingClientRect();
      livre.classList.remove("sans-mouvement");
      zoomer(zoom);
    };

    /* Zoom et déplacement : décalage (x, y) du centre du livret, en px d'écran */
    let zoom = 1, x = 0, y = 0;
    const [moins, normal, plus] = d.querySelectorAll("[data-zoom]");
    const placer = () => {
      // Le livret ne sort pas de l'écran : on s'arrête un peu après son bord
      const p = parseFloat(d.style.getPropertyValue("--p"));
      const ouvert = double && tournees > 0 && tournees < feuilles.length;
      const max = (taille, place) => Math.max(0, (taille * zoom - place) / 2 + 24);
      const mx = zoom > 1 ? max(ouvert ? 2 * p : p, scene.clientWidth) : 0;
      const my = zoom > 1 ? max(p * 1.4142, scene.clientHeight) : 0;
      x = Math.min(mx, Math.max(-mx, x));
      y = Math.min(my, Math.max(-my, y));
      loupe.style.setProperty("--x", x + "px");
      loupe.style.setProperty("--y", y + "px");
      loupe.style.setProperty("--z", zoom);
    };
    // Le point (cx, cy) de l'écran reste sous la souris ou entre les doigts ; par défaut, le centre
    const zoomer = (z, cx, cy, anime = false) => {
      z = Math.min(ZOOM_MAX, Math.max(1, z));
      if (z < 1.02) z = 1;
      const r = scene.getBoundingClientRect();
      const px = (cx ?? r.left + r.width / 2) - r.left - r.width / 2, py = (cy ?? r.top + r.height / 2) - r.top - r.height / 2;
      x = px - ((px - x) * z) / zoom;
      y = py - ((py - y) * z) / zoom;
      zoom = z;
      loupe.classList.toggle("anime", anime);
      placer();
      d.classList.toggle("est-zoomee", zoom > 1);
      normal.textContent = `${Math.round(zoom * 100)} %`;
      moins.disabled = zoom === 1;
      plus.disabled = zoom === ZOOM_MAX;
    };
    const fermer = () => {
      if (d.classList.contains("se-ferme")) return;
      d.classList.add("se-ferme");
      setTimeout(() => d.close(), DUREE ? 250 : 0);
    };

    d.querySelector(".plaquette-fermer").onclick = fermer;
    moins.onclick = () => zoomer(zoom / 1.5, undefined, undefined, true);
    plus.onclick = () => zoomer(zoom * 1.5, undefined, undefined, true);
    normal.onclick = () => zoomer(1, undefined, undefined, true);
    scene.addEventListener("wheel", (e) => {
      e.preventDefault();
      zoomer(zoom * Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : e.ctrlKey ? 0.01 : 0.0015)), e.clientX, e.clientY); // ctrl : pincement du pavé tactile
    }, { passive: false });
    [avant, apres].forEach((b) => (b.onclick = () => tourner(+b.dataset.sens)));
    d.addEventListener("cancel", (e) => { e.preventDefault(); fermer(); });
    // Sur le document : un bouton qui se désactive (première ou dernière page) perd le focus
    const clavier = (e) => {
      if (e.key === "ArrowRight" || e.key === "PageDown") tourner(1);
      else if (e.key === "ArrowLeft" || e.key === "PageUp") tourner(-1);
      else if (e.key === "+" || e.key === "=") plus.click();
      else if (e.key === "-") moins.click();
      else if (e.key === "0") normal.click();
    };
    document.addEventListener("keydown", clavier);
    // Un doigt ou la souris : à taille normale, glisser tourne la page ; agrandi, le livret se déplace. Deux doigts : zoom.
    const doigts = new Map();
    let geste = null; // { x, y, bouge } du dernier appui
    const milieu = () => {
      const [a, b] = [...doigts.values()];
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, ecart: Math.hypot(a.x - b.x, a.y - b.y) || 1 };
    };
    scene.addEventListener("pointerdown", (e) => {
      if (e.button) return;
      doigts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (doigts.size === 1) geste = { x: e.clientX, y: e.clientY, bouge: false, pince: false };
      else geste.bouge = geste.pince = true;
    });
    const deplacer = (e) => {
      const avantLui = doigts.get(e.pointerId);
      if (!avantLui || doigts.size > 2) return;
      const m1 = doigts.size === 2 && milieu();
      doigts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (m1) {
        const m2 = milieu();
        x += m2.x - m1.x;
        y += m2.y - m1.y;
        return zoomer((zoom * m2.ecart) / m1.ecart, m2.x, m2.y);
      }
      if (!geste.bouge && Math.hypot(e.clientX - geste.x, e.clientY - geste.y) > 6) geste.bouge = true;
      if (zoom === 1 || !geste.bouge) return;
      d.classList.add("est-deplacee");
      loupe.classList.remove("anime");
      x += e.clientX - avantLui.x;
      y += e.clientY - avantLui.y;
      placer();
    };
    const lacher = (e) => {
      if (!doigts.delete(e.pointerId) || doigts.size) return;
      d.classList.remove("est-deplacee");
      const dx = e.clientX - geste.x, dy = e.clientY - geste.y;
      if (e.type === "pointerup" && zoom === 1 && !geste.pince && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) tourner(dx < 0 ? 1 : -1);
    };
    // Sur la fenêtre : le geste continue si la souris sort du livret
    addEventListener("pointermove", deplacer);
    addEventListener("pointerup", lacher);
    addEventListener("pointercancel", lacher);
    scene.addEventListener("dragstart", (e) => e.preventDefault());
    // Clic simple : page de droite (suivante) ou de gauche (précédente) ; à côté du livret, on ferme
    scene.addEventListener("click", (e) => {
      if (geste?.bouge) return e.preventDefault();
      if (zoom > 1 || e.target.closest("a")) return;
      if (!e.target.closest(".plaquette-livre")) return fermer();
      const r = livre.getBoundingClientRect();
      tourner(e.clientX < r.left + r.width * (double ? 0.5 : 0.3) ? -1 : 1);
    });
    addEventListener("resize", mesurer);
    d.addEventListener("close", () => {
      removeEventListener("resize", mesurer);
      document.removeEventListener("keydown", clavier);
      removeEventListener("pointermove", deplacer);
      removeEventListener("pointerup", lacher);
      removeEventListener("pointercancel", lacher);
      document.documentElement.classList.remove("plaquette-ouverte");
      d.remove();
      bouton.focus({ preventScroll: true });
    });

    document.body.append(d);
    document.documentElement.classList.add("plaquette-ouverte");
    d.showModal();
    mesurer();
    apres.focus({ preventScroll: true });
  };
  bouton.addEventListener("click", (e) => {
    if (e.target.closest(".mc-edition")) return; // saisie dans l'éditeur de l'administration : ne pas annuler le clic sur « Enregistrer »
    e.preventDefault();
    ouvrir();
  });
  bouton.addEventListener("keydown", (e) => {
    if (e.key !== " " || e.target !== bouton) return;
    e.preventDefault();
    ouvrir();
  });
})();
