/* Catalogue des templates (pages/visibilite.html) : une rubrique par catégorie, une carte par template, avec sa démo.
 * Les templates marqués « masque » dans js/data.js ne sont pas affichés ; leur page de démo reste accessible. */

const visibles = TEMPLATES.filter((t) => !t.masque);
const categories = [...new Set([...TEMPLATE_CATEGORIES, ...visibles.map((t) => t.categorie)])].filter((c) => visibles.some((t) => t.categorie === c));

const ancre = ancreCategorie; // js/data.js
// (data-texte : repères de l'éditeur visuel de l'administration, sans effet sur le site)

document.getElementById("catalogue").innerHTML = categories
  .map(
    (c) => `
  <section class="templates-categorie" id="${ancre(c)}" aria-labelledby="titre-${ancre(c)}">
    <h2 id="titre-${ancre(c)}" data-texte="visibilite.rubriques.${ancre(c)}">${esc(libelleCategorie(c))}</h2>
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
            <h3 data-texte="visibilite.templates.${t.slug}.nom">${esc(t.nom)}</h3>
            <a class="btn btn-demo" href="${t.page}">Live demo</a>
          </div>
          <p class="muted" data-texte="visibilite.templates.${t.slug}.description">${enrichi(t.description)}</p>
        </div>
      </article>`
        )
        .join("")}
    </div>
  </section>`
  )
  .join("");

/* (Bouton « revenir en haut » : commun à toutes les pages, dans js/main.js) */
