/* Catalogue des templates (pages/visibilite.html) : une rubrique par catégorie, une carte par template, avec sa démo.
 * Les templates marqués « masque » dans js/data.js ne sont pas affichés ; leur page de démo reste accessible. */

const visibles = TEMPLATES.filter((t) => !t.masque);
const categories = [...new Set([...TEMPLATE_CATEGORIES, ...visibles.map((t) => t.categorie)])].filter((c) => visibles.some((t) => t.categorie === c));

// id d'ancre d'une catégorie : « Supports numériques » → supports-numeriques
const ancre = (c) => c.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");

document.getElementById("catalogue").innerHTML = categories
  .map(
    (c) => `
  <section class="templates-categorie" id="${ancre(c)}" aria-labelledby="titre-${ancre(c)}">
    <h2 id="titre-${ancre(c)}">${esc(c)}</h2>
    <div class="templates-grille">
      ${visibles
        .filter((t) => t.categorie === c)
        .map(
          (t) => `
      <article class="template-carte">
        <a class="template-vignette" href="${t.page}" tabindex="-1" aria-hidden="true">
          <img src="${esc(asset(t.vignette))}" alt="" loading="lazy">
        </a>
        <div class="template-corps">
          <div class="template-titre">
            <h3>${esc(t.nom)}</h3>
            <a class="btn btn-demo" href="${t.page}">Live demo</a>
          </div>
          <p class="muted">${esc(t.description)}</p>
        </div>
      </article>`
        )
        .join("")}
    </div>
  </section>`
  )
  .join("");

/* ----- Bouton « revenir en haut », affiché une fois la page défilée ----- */
(() => {
  const bouton = document.getElementById("haut-de-page");
  const maj = () => (bouton.hidden = scrollY < 500);
  addEventListener("scroll", maj, { passive: true });
  maj();
  bouton.addEventListener("click", () => scrollTo({ top: 0 }));
})();
