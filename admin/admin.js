/* Administration Maison Clé : petits confort de saisie (tout fonctionne aussi sans JavaScript). */

// Confirmation avant une action irréversible (supprimer, restaurer)
document.querySelectorAll("form[data-confirmer]").forEach((f) =>
  f.addEventListener("submit", (e) => {
    if (!confirm(f.dataset.confirmer)) e.preventDefault();
  })
);

// Photos : changer l'ordre avec les flèches, griser celles à retirer
document.querySelectorAll("[data-photos]").forEach((liste) => {
  liste.addEventListener("click", (e) => {
    const b = e.target.closest("[data-deplacer]");
    if (!b) return;
    const li = b.closest("li");
    if (b.dataset.deplacer === "-1" && li.previousElementSibling) li.previousElementSibling.before(li);
    if (b.dataset.deplacer === "1" && li.nextElementSibling) li.nextElementSibling.after(li);
    b.focus();
  });
  liste.addEventListener("change", (e) => {
    if (e.target.matches('input[type="checkbox"]')) e.target.closest("li").classList.toggle("est-retiree", e.target.checked);
  });
});

// Aperçu des photos choisies avant l'envoi
document.querySelectorAll("[data-apercu]").forEach((input) => {
  const liste = input.closest("fieldset").querySelector("[data-apercu-liste]");
  input.addEventListener("change", () => {
    liste.replaceChildren(
      ...[...input.files].map((f) => {
        const li = document.createElement("li");
        li.className = "photo";
        const img = document.createElement("img");
        img.src = URL.createObjectURL(f);
        img.alt = "";
        li.append(img);
        return li;
      })
    );
  });
});

// Logo et carte de visite : l'image choisie remplace l'aperçu avant l'envoi
document.querySelectorAll("[data-apercu-image]").forEach((input) => {
  const cadre = document.querySelector(`[data-apercu-de="${input.dataset.apercuImage}"]`);
  const actuel = [...cadre.childNodes];
  input.addEventListener("change", () => {
    if (!input.files[0]) return cadre.replaceChildren(...actuel);
    const img = document.createElement("img");
    img.src = URL.createObjectURL(input.files[0]);
    img.alt = "Nouvelle image";
    cadre.replaceChildren(img);
  });
});

// Lignes accès / alentours : ajouter (copie de la dernière, vidée) et retirer
document.querySelectorAll("[data-ajouter-ligne]").forEach((bouton) => {
  const lignes = bouton.previousElementSibling;
  bouton.addEventListener("click", () => {
    const copie = lignes.lastElementChild.cloneNode(true);
    copie.querySelectorAll("input").forEach((i) => (i.value = ""));
    lignes.append(copie);
    copie.querySelector("input").focus();
  });
  lignes.addEventListener("click", (e) => {
    const b = e.target.closest("[data-retirer-ligne]");
    if (!b) return;
    const ligne = b.closest(".ligne");
    if (lignes.children.length > 1) ligne.remove();
    else ligne.querySelectorAll("input").forEach((i) => (i.value = ""));
  });
});

// Adresse de la page proposée à partir du nom, tant qu'elle n'a pas été saisie
const source = document.querySelector("[data-slug-source]");
const slug = document.querySelector("[data-slug]");
if (source && slug && !slug.value) {
  const slugifier = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  source.addEventListener("input", () => (slug.placeholder = slugifier(source.value) || "créée à partir du nom"));
}
