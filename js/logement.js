/* Page d'un logement : pages/logement.html?l=<slug> */

// Accès et alentours : image envoyée depuis l'administration, sinon un dessin par type (img/lieux/<type>.svg ; type inconnu : lieu.svg)
const TYPES_LIEUX = ["train", "metro", "bus", "voiture", "avion", "pied", "parking", "restaurant", "cafe", "marche", "commerces",
  "supermarche", "boulangerie", "parc", "culture", "sport", "sante", "plage"];
const imageLieu = (a, liste, i) =>
  `<img class="acces-image" src="${esc(asset(a.image || `img/lieux/${TYPES_LIEUX.includes(a.type) ? a.type : "lieu"}.svg`))}" alt="" data-edit-photo="logements.${l.slug}.${liste}.${i}.image">`;

const main = document.getElementById("logement");
const slug = new URLSearchParams(location.search).get("l");
const l = LOGEMENTS.find((x) => x.slug === slug);

if (!l) {
  document.title = `Logement introuvable — ${SITE.nom}`;
  main.innerHTML = `
    <section class="container detail-head" style="padding-bottom:6rem">
      <a href="${ROOT}index.html#logements" class="back">← Tous les logements</a>
      <h1>Logement introuvable</h1>
      <p class="muted">Ce logement n'existe pas ou n'est plus proposé.</p>
    </section>`;
} else {
  document.title = `${l.nom} — ${l.ville} — ${SITE.nom}`;
  document.querySelector('meta[name="description"]')?.remove();
  const meta = document.createElement("meta");
  meta.name = "description";
  meta.content = l.accroche;
  document.head.append(meta);

  // Plan approximatif (OpenStreetMap, sans clé d'API) : on ne montre jamais l'adresse exacte
  // (facultatif : sans position, la carte n'est pas affichée)
  const pos = l.position && Number.isFinite(+l.position.lat) && Number.isFinite(+l.position.lng) ? l.position : null;
  const lieu = [l.quartier, l.ville].filter(Boolean).join(", ");
  const carte = pos
    ? (() => {
        const lat = +pos.lat;
        const lng = +pos.lng;
        const bbox = [lng - 0.014, lat - 0.008, lng + 0.014, lat + 0.008].join(",");
        return `<div class="map-frame">
            <iframe src="https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik" title="Plan du quartier — ${esc(l.nom)}" loading="lazy"></iframe>
            <span class="map-zone" aria-hidden="true"></span>
            <a class="map-open" href="https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=15/${lat}/${lng}" target="_blank" rel="noopener noreferrer">Agrandir la carte ↗</a>
          </div>`;
      })()
    : "";
  const afficherLocalisation = pos || l.acces.length || l.alentours.length;
  const sujet = encodeURIComponent(`Demande — ${l.nom}`);

  main.innerHTML = `
    <section class="container detail-head">
      <a href="${ROOT}index.html#logements" class="back">← Tous les logements</a>
      <p class="eyebrow">${esc([l.type, [l.ville, l.quartier].filter(Boolean).join(", ")].filter(Boolean).join(" · "))}</p>
      <h1 data-edit="logements.${l.slug}.nom">${esc(l.nom)}</h1>
      <p class="muted" data-edit="logements.${l.slug}.accroche">${esc(l.accroche)}</p>
    </section>

    <section class="container gallery">
      ${l.photos
        .map((p, i) => `<img src="${esc(asset(p))}" alt="${esc(l.nom)} — photo ${i + 1}"${i === 0 ? ' class="gallery-main"' : ""} data-edit-photo="logements.${l.slug}.photos.${l.sansPhoto ? "+" : i}">`)
        .join("")}
    </section>

    <section class="container detail-body">
      <div>
        <ul class="facts">
          ${[
            l.capacite && `<li><strong data-edit="logements.${l.slug}.capacite">${l.capacite}</strong> ${pluriel(l.capacite, "voyageur")}</li>`,
            l.chambres && `<li><strong data-edit="logements.${l.slug}.chambres">${l.chambres}</strong> ${pluriel(l.chambres, "chambre")}</li>`,
            l.sallesDeBain && `<li><strong data-edit="logements.${l.slug}.sallesDeBain">${l.sallesDeBain}</strong> ${pluriel(l.sallesDeBain, "salle de bain", "salles de bain")}</li>`,
            l.surface && `<li><strong data-edit="logements.${l.slug}.surface">${l.surface}</strong> m²</li>`,
          ]
            .filter(Boolean)
            .join("")}
        </ul>
        ${l.description ? `<p data-edit="logements.${l.slug}.description">${esc(l.description)}</p>` : ""}
        ${l.equipements.length ? `<h3>Équipements</h3><ul class="equipements">${l.equipements.map((e, i) => `<li data-edit="logements.${l.slug}.equipements.${i}">${esc(e)}</li>`).join("")}</ul>` : ""}
      </div>
      <aside class="booking-card">
        ${l.prixIndicatif ? `<p>à partir de <strong data-edit="logements.${l.slug}.prixIndicatif">${l.prixIndicatif}</strong> <strong>€</strong> / nuit</p>` : "<p><strong>Tarif sur demande</strong></p>"}
        <p class="muted small">Pour connaître les disponibilités et réserver, contactez-nous :</p>
        <a class="btn btn-block" href="mailto:${esc(SITE.email)}?subject=${sujet}">Demander les disponibilités</a>
        <a class="btn btn-outline btn-block" href="${telHref()}">${esc(SITE.telephone)}</a>
      </aside>
    </section>

    ${
      l.travaux.length
        ? `<section id="travaux" class="section section-alt">
            <div class="container">
              <header class="section-head">
                <p class="eyebrow">Avant / Après</p>
                <h2>Les travaux réalisés</h2>
              </header>
              ${
                l.travaux.length > 1
                  ? `<div class="tabs" role="tablist">${l.travaux
                      .map((t, i) => `<button type="button" role="tab" data-i="${i}">${esc(t.titre)}</button>`)
                      .join("")}</div>`
                  : ""
              }
              <div id="travaux-ba"></div>
              <p class="travaux-desc" id="travaux-desc"></p>
              <a class="btn btn-outline btn-small" id="travaux-lien" href="travaux.html">Voir les étapes, le budget et le devis</a>
            </div>
          </section>`
        : ""
    }

    ${
      l.plan
        ? `<section id="plan" class="section">
            <div class="container">
              <header class="section-head">
                <p class="eyebrow">Plan en 3D</p>
                <h2>Le logement, pièce par pièce</h2>
                <p class="muted">Le plan vu de dessus se redessine en 3D. Faites-le tourner pour découvrir chaque pièce.</p>
              </header>
              <div id="plan-3d"></div>
            </div>
          </section>`
        : ""
    }

    ${
      afficherLocalisation
        ? `<section class="section section-alt">
      <div class="container">
        <header class="section-head">
          <p class="eyebrow">Localisation</p>
          <h2>Accès & alentours</h2>
        </header>
        <div class="${pos ? "map-grid" : ""}">
          ${carte}
          <div>
            ${pos ? `<p class="map-note" data-edit="logements.${l.slug}.noteCarte">${enrichi(l.noteCarte || `📍 ${lieu} — zone approximative. L'adresse exacte vous est transmise après confirmation de la réservation.`)}</p>` : ""}
            ${l.acces.length ? `<h3 class="acces-titre">Se rendre au logement</h3>` : ""}
            <ul class="acces-list">
              ${l.acces
                .map(
                  (a, i) => `<li>
                    ${imageLieu(a, "acces", i)}
                    <div><strong data-edit="logements.${l.slug}.acces.${i}.titre">${esc(a.titre)}</strong><span data-edit="logements.${l.slug}.acces.${i}.detail">${esc(a.detail)}</span></div>
                  </li>`
                )
                .join("")}
            </ul>
          </div>
        </div>
        ${
          l.alentours?.length
            ? `<h3 class="acces-titre alentours-titre">À proximité</h3>
              <ul class="alentours">${l.alentours
                .map(
                  (a, i) => `<li>
                    ${imageLieu(a, "alentours", i)}
                    <div><strong data-edit="logements.${l.slug}.alentours.${i}.titre">${esc(a.titre)}</strong><span data-edit="logements.${l.slug}.alentours.${i}.detail">${esc(a.detail)}</span></div>
                  </li>`
                )
                .join("")}</ul>`
            : ""
        }
      </div>
    </section>`
        : ""
    }`;

  // --- Travaux : un onglet par pièce, le scan est rejoué à chaque changement
  if (l.travaux.length) {
    const box = document.getElementById("travaux-ba");
    const desc = document.getElementById("travaux-desc");
    const lien = document.getElementById("travaux-lien");
    const tabs = [...main.querySelectorAll(".tabs button")];
    const show = (i) => {
      const t = l.travaux[i];
      const chemin = `logements.${l.slug}.travaux.${i}`;
      box.replaceChildren(createBeforeAfter({ ...t, alt: `${l.nom} — ${t.titre}`, chemin }));
      desc.innerHTML = `<strong><span data-edit="${chemin}.titre">${esc(t.titre)}</span> :</strong> <span data-edit="${chemin}.description">${esc(t.description)}</span>`;
      lien.href = `travaux.html?l=${encodeURIComponent(l.slug)}&t=${i + 1}`;
      lien.hidden = !t.devis?.length;
      tabs.forEach((b, j) => {
        b.classList.toggle("is-active", i === j);
        b.setAttribute("aria-selected", i === j);
      });
    };
    tabs.forEach((b) => b.addEventListener("click", () => show(Number(b.dataset.i))));
    show(0);
  }

  // --- Plan : vue de dessus 2D redessinée en 3D
  if (l.plan) document.getElementById("plan-3d").append(createPlan3D(l.plan, l.nom));

  // Un lien vers #travaux ou #plan : la section n'existe qu'après le rendu
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
