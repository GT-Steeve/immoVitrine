/* Pages « Tous les logements », « Services » et « Propriétaires » : listes reprises de l'accueil.
 * Mêmes données et mêmes repères d'édition (data-edit, data-accueil) que sur l'accueil : modifier ici modifie aussi l'accueil. */
(() => {
  const ACCUEIL = CONTENU.accueil || {};
  const lire = (chemin) => chemin.split(".").reduce((o, k) => o?.[k], ACCUEIL);
  document.querySelectorAll("[data-accueil]").forEach((el) => {
    const v = lire(el.dataset.accueil);
    if (typeof v === "string" && v.trim()) el.innerHTML = enrichi(v);
  });

  // Tous les logements
  const grille = document.getElementById("logements-grille");
  if (grille) {
    grille.innerHTML = LOGEMENTS.map(carteLogement).join("");
    const compte = document.getElementById("logements-compte");
    if (compte) compte.textContent = `${LOGEMENTS.length} ${pluriel(LOGEMENTS.length, "adresse")}`;
  }

  // Tous les travaux : un comparateur avant / après par chantier, tous logements confondus
  const travaux = document.getElementById("travaux-grille");
  if (travaux) {
    const avecTravaux = LOGEMENTS.filter((l) => l.travaux.length);
    const n = avecTravaux.reduce((s, l) => s + l.travaux.length, 0);
    const compte = document.getElementById("travaux-compte");
    if (compte) compte.textContent = `${n} ${pluriel(n, "chantier")}`;
    const ttc = (devis) => devis.reduce((s, d) => s + d.qte * d.pu * (1 + d.tva / 100), 0);
    // Une seule grille continue (pas de demi-ligne vide pour un logement à un seul chantier), le logement en surtitre
    travaux.innerHTML = `<div class="realisations-grille">${avecTravaux
      .flatMap((l) =>
        l.travaux.map(
          (t, i) => `
        <article class="realisation" data-ba="${l.slug}|${i}">
          <div class="realisation-ba">
            <p class="eyebrow realisation-lieu"><a href="logement.html?l=${encodeURIComponent(l.slug)}">${esc(l.nom)}</a> · ${esc(l.ville)}</p>
            <h3 class="realisation-piece" data-edit="logements.${l.slug}.travaux.${i}.titre">${esc(t.titre)}</h3>
          </div>
          <div class="realisation-pied">
            <p class="muted" data-edit="logements.${l.slug}.travaux.${i}.description">${esc(t.description)}</p>
            <p class="realisation-infos">${t.devis?.length ? `<strong>${Math.round(ttc(t.devis)).toLocaleString("fr-FR")} € TTC</strong>` : ""}${t.duree ? `<span>${esc(t.duree)} de travaux</span>` : ""}</p>
          </div>
          ${t.devis?.length ? `<a class="btn btn-outline btn-small realisation-devis" href="travaux.html?l=${encodeURIComponent(l.slug)}&t=${i + 1}">Voir le devis →</a>` : ""}
        </article>`
        )
      )
      .join("")}</div>`;
    travaux.querySelectorAll("[data-ba]").forEach((el) => {
      const [slug, i] = el.dataset.ba.split("|");
      const l = LOGEMENTS.find((x) => x.slug === slug);
      const t = l.travaux[i];
      el.querySelector(".realisation-ba").prepend(createBeforeAfter({ ...t, alt: `${l.nom} — ${t.titre}`, chemin: `logements.${slug}.travaux.${i}` }));
    });
  }

  // Services
  const services = document.getElementById("services-list");
  if (services) services.innerHTML = (ACCUEIL.services?.liste || []).map(carteService).join("");

  // Propriétaires : points forts et chiffres de l'accueil
  const proprio = ACCUEIL.proprietaires || {};
  const points = document.getElementById("proprietaires-points");
  if (points && proprio.points?.length)
    points.innerHTML = proprio.points.map((p, i) => `<li data-edit="accueil.proprietaires.points.${i}">${enrichi(p)}</li>`).join("");
  const chiffres = document.getElementById("proprietaires-chiffres");
  if (chiffres && proprio.chiffres?.length)
    chiffres.innerHTML = proprio.chiffres
      .map(
        (c, i) =>
          `<div><strong data-edit="accueil.proprietaires.chiffres.${i}.valeur">${esc(c.valeur)}</strong><span data-edit="accueil.proprietaires.chiffres.${i}.texte">${esc(c.texte)}</span></div>`
      )
      .join("");

  // Vraie offre (SITE.offrePrivee, dossier support/ hors dépôt) : uniquement sur cet ordinateur, jamais sur un site en ligne.
  // Pas dans l'éditeur visuel (page dans un cadre) : on y modifie l'offre de démonstration, qui est publique.
  const formules = document.getElementById("formules");
  const enLocal = location.protocol === "file:" || ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  if (formules && SITE.offrePrivee && enLocal && window.self === window.top) {
    const script = document.createElement("script"); // et non fetch : marche aussi en ouvrant le fichier sans serveur
    script.src = asset(SITE.offrePrivee);
    script.onload = () => {
      if (!window.OFFRE_PRIVEE) return;
      const { rubriques = [], livret, ...textes } = window.OFFRE_PRIVEE;
      Object.assign(CONTENU.pages.proprietaires, textes);
      fillPageTexts();
      formules.querySelector(".formules-note").insertAdjacentHTML("afterend", rubriques
        .map((r) => `<h3 class="offre-titre">${esc(r.titre)}</h3><ul class="offre-lignes">${r.lignes
          .map((l, i) => `<li>${r.numeros ? `<span class="offre-numero">${String(i + 1).padStart(2, "0")}</span>` : ""}<div><strong>${esc(l.titre)}</strong><p class="muted">${enrichi(l.texte)}</p></div>${l.prix ? `<span class="offre-prix">${esc(l.prix)}</span>` : ""}</li>`).join("")}</ul>`).join(""));
    };
    document.head.append(script);
  }
})();
