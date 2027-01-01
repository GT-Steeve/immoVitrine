/* Pop-up d'accueil « Vous souhaitez : un hébergement / une conciergerie » : à chaque arrivée ou retour sur l'accueil.
 * Chaque choix lance un tour complet de l'animation (Attente.tour, js/attente.js), puis mène à la page.
 * Pas dans l'éditeur de l'administration, ni pour un lien direct vers une section (index.html#contact). */
(() => {
  if (Attente.enCadre || typeof HTMLDialogElement === "undefined") return;

  const ouvrir = () => {
    if (location.hash) return;
    document.querySelector("dialog.intro")?.remove();
    const d = document.createElement("dialog");
    d.className = "intro";
    d.tabIndex = -1;
    d.setAttribute("aria-label", "Vous souhaitez un hébergement ou une conciergerie");
    d.innerHTML = `
      <p class="intro-question" aria-hidden="true">Vous souhaitez</p>
      <a class="intro-choix est-gauche" href="#logements" data-parcours="client" aria-label="Vous souhaitez un hébergement : voir nos adresses">
        <img src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=80" alt="">
        <div><strong>un hébergement</strong><span>Voir nos adresses</span></div>
      </a>
      <a class="intro-choix est-droite" href="pages/proprietaires.html" data-parcours="proprietaire" aria-label="Vous souhaitez une conciergerie : confier mon bien">
        <img src="img/intro-cles.jpg" alt="">
        <div><strong>une conciergerie</strong><span>Confier mon bien</span></div>
      </a>
      <button class="intro-fermer" type="button" aria-label="Fermer et voir l'accueil"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>`;

    let fermee = false;
    const fermer = () => {
      fermee = true;
      d.classList.add("se-ferme");
      setTimeout(() => { d.close(); d.remove(); }, 200);
    };
    const quitter = () => {
      if (!fermee) fermer();
    };
    d.querySelector("button").onclick = quitter;
    d.addEventListener("cancel", (e) => { e.preventDefault(); quitter(); }); // touche Échap
    d.addEventListener("click", (e) => {
      if (e.target === d) return quitter(); // à côté de la fenêtre
      const lien = e.target.closest("a");
      if (!lien || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      if (fermee) return;
      fermer();
      const { parcours } = lien.dataset;
      Attente.choisir(parcours);
      const section = lien.hash && document.querySelector(lien.hash);
      Attente.tour(parcours, section ? { action: () => section.scrollIntoView({ behavior: "instant" }) } : { url: lien.href });
    });
    document.body.append(d);
    d.showModal();
    d.focus(); // sinon le navigateur sélectionne le premier choix et l'entoure de doré
  };

  Attente.prete.then(ouvrir);
  addEventListener("pageshow", (e) => e.persisted && ouvrir()); // retour arrière : page ressortie telle quelle par le navigateur
})();
