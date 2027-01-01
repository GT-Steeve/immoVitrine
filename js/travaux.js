/* Page Travaux : pages/travaux.html?l=<slug>&t=<n°>
 * Pour chaque chantier : avant / après, étapes réalisées, budget et devis détaillé (données : travaux[].devis dans data.js).
 */

const euros = (n) => {
  const d = Math.abs(n % 1) > 0.004 ? 2 : 0; // centimes seulement s'il y en a
  return n.toLocaleString("fr-FR", { style: "currency", currency: "EUR", minimumFractionDigits: d, maximumFractionDigits: d });
};
const nombre = (n) => n.toLocaleString("fr-FR", { maximumFractionDigits: 2 });

// Tous les chantiers, dans l'ordre des logements
const CHANTIERS = LOGEMENTS.flatMap((l) => l.travaux.map((t, i) => ({ l, t, i }))).filter((c) => c.t.devis?.length);

/** Totaux d'un devis : HT, TVA par taux, TTC. */
function totaux(devis) {
  const ht = devis.reduce((s, d) => s + d.qte * d.pu, 0);
  const tva = {};
  for (const d of devis) tva[d.tva] = (tva[d.tva] || 0) + (d.qte * d.pu * d.tva) / 100;
  const ttc = ht + Object.values(tva).reduce((s, v) => s + v, 0);
  return { ht, tva, ttc };
}

/** Lots du devis dans leur ordre d'apparition : ce sont les étapes du chantier. */
function etapes(devis) {
  const lots = new Map();
  for (const d of devis) {
    if (!lots.has(d.lot)) lots.set(d.lot, []);
    lots.get(d.lot).push(d);
  }
  return [...lots];
}

const app = document.getElementById("travaux-app");

/* Barre de sélection du chantier : menu déroulant maison (une ligne par logement, ses chantiers en boutons), précédent / suivant.
 * Elle colle sous l'en-tête quand on descend (position: sticky) et reprend sa place quand on remonte. */
const FLECHE = (d) => `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const barre = document.createElement("div");
barre.className = "chantier-barre";
barre.innerHTML = `
  <div class="chantier-barre-inner">
    <span class="chantier-barre-label" id="chantier-label">Chantier</span>
    <div class="chantier-menu">
      <div class="chantier-choix">
        <button type="button" data-pas="-1" aria-label="Chantier précédent" title="Chantier précédent">${FLECHE("M15 6l-6 6 6 6")}</button>
        <button type="button" class="chantier-bouton" aria-haspopup="listbox" aria-expanded="false" aria-controls="chantier-liste" aria-labelledby="chantier-label chantier-bouton-texte">
          <span id="chantier-bouton-texte"></span>${FLECHE("M6 9l6 6 6-6")}
        </button>
        <button type="button" data-pas="1" aria-label="Chantier suivant" title="Chantier suivant">${FLECHE("M9 6l6 6-6 6")}</button>
      </div>
      <div class="chantier-liste" id="chantier-liste" role="listbox" tabindex="-1" aria-labelledby="chantier-label" hidden>
        ${LOGEMENTS.filter((l) => CHANTIERS.some((c) => c.l === l))
          .map(
            (l, k) => `<div class="chantier-ligne" role="group" aria-labelledby="chantier-logement-${k}">
              <p class="chantier-logement" id="chantier-logement-${k}"><strong>${esc(l.nom)}</strong><span>${esc(l.ville)}</span></p>
              <div class="chantier-options">
                ${CHANTIERS.map((c, j) =>
                  c.l === l
                    ? `<div role="option" id="chantier-opt-${j}" data-i="${j}" aria-selected="false">
                        <span class="chantier-opt-titre">${esc(c.t.titre)}</span>
                        <span class="chantier-opt-info">${esc(c.t.duree || "")} · ${euros(Math.round(totaux(c.t.devis).ttc))}</span>
                      </div>`
                    : ""
                ).join("")}
              </div>
            </div>`
          )
          .join("")}
      </div>
    </div>
  </div>`;
const bouton = barre.querySelector(".chantier-bouton");
const liste = barre.querySelector(".chantier-liste");
const options = [...liste.querySelectorAll("[role=option]")];
const temoin = document.createElement("div"); // repère juste au-dessus de la barre : sorti de l'écran = barre fixée
temoin.className = "chantier-temoin";
app.parentElement.before(temoin, barre); // hors du conteneur centré : fond pleine largeur une fois fixée

let courant = 0;
let actif = 0; // option survolée / mise en avant au clavier

const ouvert = () => !liste.hidden;
const activer = (j) => {
  actif = (j + options.length) % options.length;
  options.forEach((o, k) => o.classList.toggle("is-actif", k === actif));
  liste.setAttribute("aria-activedescendant", options[actif].id);
};
const ouvrir = () => {
  liste.hidden = false;
  bouton.setAttribute("aria-expanded", "true");
  barre.classList.add("is-ouvert");
  activer(courant);
  liste.focus({ preventScroll: true });
};
const fermer = (rendreFocus = true) => {
  if (!ouvert()) return;
  liste.hidden = true;
  bouton.setAttribute("aria-expanded", "false");
  barre.classList.remove("is-ouvert");
  if (rendreFocus) bouton.focus({ preventScroll: true });
};
const choisir = (j) => {
  fermer();
  if (j !== courant) afficher(j, true);
};

bouton.addEventListener("click", () => (ouvert() ? fermer() : ouvrir()));
bouton.addEventListener("keydown", (e) => {
  if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
    e.preventDefault();
    ouvrir();
  }
});
liste.addEventListener("keydown", (e) => {
  const touches = {
    ArrowDown: () => activer(actif + 1),
    ArrowUp: () => activer(actif - 1),
    Home: () => activer(0),
    End: () => activer(options.length - 1),
    Enter: () => choisir(actif),
    " ": () => choisir(actif),
    Escape: () => fermer(),
  };
  if (e.key === "Tab") return fermer(false);
  if (!touches[e.key]) return;
  e.preventDefault();
  touches[e.key]();
});
options.forEach((o, j) => {
  o.addEventListener("pointermove", () => actif !== j && activer(j));
  o.addEventListener("click", () => choisir(j));
});
document.addEventListener("pointerdown", (e) => ouvert() && !barre.querySelector(".chantier-menu").contains(e.target) && fermer(false));
liste.addEventListener("focusout", (e) => !barre.contains(e.relatedTarget) && fermer(false));

barre.querySelectorAll("[data-pas]").forEach((b) =>
  b.addEventListener("click", () => {
    fermer(false);
    afficher((courant + Number(b.dataset.pas) + CHANTIERS.length) % CHANTIERS.length, true);
  })
);
new IntersectionObserver(([e]) => barre.classList.toggle("is-fixe", !e.isIntersecting && e.boundingClientRect.top < 0), {
  rootMargin: `-${document.querySelector(".header")?.offsetHeight || 68}px 0px 0px 0px`,
}).observe(temoin);

function majBarre(index) {
  courant = index;
  const { l, t } = CHANTIERS[index];
  barre.querySelector("#chantier-bouton-texte").textContent = `${t.titre} — ${l.nom}`;
  options.forEach((o, k) => o.setAttribute("aria-selected", k === index));
}

function afficher(index, defiler = false) {
  const { l, t, i } = CHANTIERS[index];
  const { ht, tva, ttc } = totaux(t.devis);
  const lots = etapes(t.devis);
  const chemin = `logements.${l.slug}.travaux.${i}`;

  app.innerHTML = `
    <header class="chantier-head">
      <div>
        <p class="eyebrow">${esc([l.ville, l.quartier].filter(Boolean).join(" · "))}</p>
        <h2><span data-edit="${chemin}.titre">${esc(t.titre)}</span> — ${esc(l.nom)}</h2>
      </div>
      <a class="btn btn-outline btn-small" href="logement.html?l=${encodeURIComponent(l.slug)}">Voir le logement</a>
    </header>

    <div class="chantier-grid">
      <div>
        <div id="chantier-ba"></div>
        <p class="travaux-desc" data-edit="${chemin}.description">${esc(t.description)}</p>
      </div>
      <aside class="budget-card" aria-label="Budget du chantier">
        <p class="budget-label">Budget total</p>
        <p class="budget-total">${euros(Math.round(ttc))} <span>TTC</span></p>
        <p class="muted small">soit ${euros(Math.round(ht))} HT</p>
        <ul class="budget-faits">
          <li><span>Durée du chantier</span><strong>${esc(t.duree || "—")}</strong></li>
          <li><span>Étapes</span><strong>${lots.length}</strong></li>
          <li><span>Postes au devis</span><strong>${t.devis.length}</strong></li>
        </ul>
        <div class="budget-barre" aria-hidden="true">
          ${lots
            .map(([lot, ls]) => {
              const part = ls.reduce((s, d) => s + d.qte * d.pu, 0) / ht;
              return `<span style="flex:${part.toFixed(4)}" title="${esc(lot)} : ${Math.round(part * 100)} %"></span>`;
            })
            .join("")}
        </div>
        <a class="btn btn-block" href="${lienContact("?sujet=devis")}">Demander un devis pour améliorer mon logement</a>
      </aside>
    </div>

    <section class="chantier-bloc">
      <h3>Les étapes réalisées</h3>
      <ol class="etapes">
        ${lots
          .map(
            ([lot, ls]) => `<li>
              <div class="etape-titre"><strong>${esc(lot)}</strong><span>${euros(Math.round(ls.reduce((s, d) => s + d.qte * d.pu, 0)))} HT</span></div>
              <ul>${ls.map((d) => `<li>${esc(d.libelle)}</li>`).join("")}</ul>
            </li>`
          )
          .join("")}
      </ol>
    </section>

    <section class="chantier-bloc devis" aria-labelledby="devis-titre">
      <div class="devis-head">
        <div>
          <h3 id="devis-titre">Devis détaillé</h3>
          <p class="muted small">${esc(l.nom)} · ${esc(t.titre)} · ${esc(l.ville)}</p>
        </div>
        <button type="button" class="btn btn-outline btn-small" data-imprimer>Imprimer le devis</button>
      </div>
      <div class="devis-table-wrap">
        <table class="devis-table">
          <thead>
            <tr><th scope="col">Désignation</th><th scope="col">Qté</th><th scope="col">Unité</th><th scope="col">P.U. HT</th><th scope="col">TVA</th><th scope="col">Total HT</th></tr>
          </thead>
          <tbody>
            ${lots
              .map(
                ([lot, ls]) => `<tr class="devis-lot"><th colspan="6" scope="rowgroup">${esc(lot)}</th></tr>
                ${ls
                  .map(
                    (d) => `<tr>
                      <td>${esc(d.libelle)}</td>
                      <td class="num">${nombre(d.qte)}</td>
                      <td>${esc(d.unite)}</td>
                      <td class="num">${euros(d.pu)}</td>
                      <td class="num">${d.tva} %</td>
                      <td class="num">${euros(d.qte * d.pu)}</td>
                    </tr>`
                  )
                  .join("")}`
              )
              .join("")}
          </tbody>
          <tfoot>
            <tr><th colspan="5" scope="row">Total HT</th><td class="num">${euros(ht)}</td></tr>
            ${Object.entries(tva)
              .sort(([a], [b]) => a - b)
              .map(([taux, v]) => `<tr><th colspan="5" scope="row">TVA ${taux} %</th><td class="num">${euros(v)}</td></tr>`)
              .join("")}
            <tr class="devis-ttc"><th colspan="5" scope="row">Total TTC</th><td class="num">${euros(ttc)}</td></tr>
          </tfoot>
        </table>
      </div>
      <p class="muted small devis-note">
        Devis donné à titre d'exemple. Chaque logement fait l'objet d'une visite et d'un devis personnalisé, gratuit et sans engagement.
        TVA à 10 % sur les travaux de rénovation d'un logement de plus de 2 ans, 20 % sur le mobilier et la décoration.
      </p>
    </section>`;

  app.querySelector("#chantier-ba").append(createBeforeAfter({ ...t, alt: `${l.nom} — ${t.titre}`, chemin }));
  majBarre(index);
  app.querySelector("[data-imprimer]").addEventListener("click", () => window.print());

  history.replaceState(null, "", `?l=${encodeURIComponent(l.slug)}&t=${i + 1}`);
  document.title = `Travaux — ${t.titre}, ${l.nom} — ${SITE.nom}`;
  // Après un changement de chantier, on revient au début de sa présentation si on était descendu plus bas
  if (defiler && barre.classList.contains("is-fixe")) {
    const hauteurEntete = document.querySelector(".header")?.offsetHeight || 68;
    scrollTo({ top: temoin.getBoundingClientRect().top + scrollY - hauteurEntete + 2, behavior: reduceMotion() ? "auto" : "smooth" });
  }
}

if (!CHANTIERS.length) {
  app.innerHTML = `<p class="muted">Aucun chantier à présenter pour le moment.</p>`;
} else {
  // Chantier demandé dans l'adresse (?l=<slug>&t=<n°>), sinon le premier
  const q = new URLSearchParams(location.search);
  const demande = CHANTIERS.findIndex((c) => c.l.slug === q.get("l") && (!q.get("t") || c.i === Number(q.get("t")) - 1));
  afficher(Math.max(0, demande));
}
