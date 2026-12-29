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
          <div class="realisation-ba"></div>
          <p class="eyebrow realisation-lieu"><a href="logement.html?l=${encodeURIComponent(l.slug)}">${esc(l.nom)}</a> · ${esc(l.ville)}</p>
          <h3 data-edit="logements.${l.slug}.travaux.${i}.titre">${esc(t.titre)}</h3>
          <p class="muted" data-edit="logements.${l.slug}.travaux.${i}.description">${esc(t.description)}</p>
          <p class="realisation-infos">${[t.duree && `${esc(t.duree)} de travaux`, t.devis?.length && `budget ${Math.round(ttc(t.devis)).toLocaleString("fr-FR")} € TTC`].filter(Boolean).join(" · ")}</p>
          ${t.devis?.length ? `<a class="service-lien" href="travaux.html?l=${encodeURIComponent(l.slug)}&t=${i + 1}">Étapes, budget et devis →</a>` : ""}
        </article>`
        )
      )
      .join("")}</div>`;
    travaux.querySelectorAll("[data-ba]").forEach((el) => {
      const [slug, i] = el.dataset.ba.split("|");
      const l = LOGEMENTS.find((x) => x.slug === slug);
      const t = l.travaux[i];
      el.querySelector(".realisation-ba").append(createBeforeAfter({ ...t, alt: `${l.nom} — ${t.titre}`, chemin: `logements.${slug}.travaux.${i}` }));
    });
  }

  // Services
  const services = document.getElementById("services-list");
  if (services)
    services.innerHTML = (ACCUEIL.services?.liste || [])
      .map(
        (s, i) => `
    <div class="service">
      <span class="service-icon" aria-hidden="true" data-edit="accueil.services.liste.${i}.icone">${esc(s.icone || "")}</span>
      <h3 data-edit="accueil.services.liste.${i}.titre">${esc(s.titre)}</h3>
      <p class="muted" data-edit="accueil.services.liste.${i}.texte">${esc(s.texte)}</p>
      ${s.lien ? `<a class="service-lien" href="${esc(asset(s.lien))}">Découvrir →</a>` : ""}
    </div>`
      )
      .join("");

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
})();
