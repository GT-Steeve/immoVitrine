/* Page « Me contacter » : boutons « Copier » et message prêt à copier. Aucun lien n'ouvre d'autre application (messagerie, téléphone…).
 * contact.html?l=<slug> : disponibilités d'un logement ; ?sujet=estimation ou ?sujet=devis : demande d'un propriétaire. */
(() => {
  const annonce = document.getElementById("contact-annonce");

  const copier = async (texte) => {
    try {
      await navigator.clipboard.writeText(texte);
      return true;
    } catch {
      // Site ouvert sans https : ancienne méthode
      const zone = Object.assign(document.createElement("textarea"), { value: texte, readOnly: true });
      zone.style.cssText = "position:fixed;opacity:0";
      document.body.append(zone);
      zone.select();
      const ok = document.execCommand("copy");
      zone.remove();
      return ok;
    }
  };
  const brancher = (bouton, lire, nom) => {
    const libelle = bouton.textContent;
    let retour;
    bouton.addEventListener("click", async () => {
      const ok = await copier(lire());
      bouton.focus({ preventScroll: true });
      bouton.textContent = ok ? "Copié" : "Échec";
      bouton.classList.toggle("est-copie", ok);
      annonce.textContent = ok ? `${nom} : copié` : `${nom} : la copie a échoué, sélectionnez le texte à la main`;
      clearTimeout(retour);
      retour = setTimeout(() => { bouton.textContent = libelle; bouton.classList.remove("est-copie"); annonce.textContent = ""; }, 2000);
    });
  };
  document.querySelectorAll(".canal").forEach((canal) => {
    const bouton = canal.querySelector("button"), nom = canal.querySelector("h3").textContent;
    bouton.setAttribute("aria-label", `Copier : ${nom}`);
    brancher(bouton, () => canal.querySelector(".canal-valeur").textContent.trim(), nom);
  });

  /* Message selon la page d'où l'on vient */
  const params = new URLSearchParams(location.search);
  const logement = LOGEMENTS.find((l) => l.slug === params.get("l"));
  const DEMANDES = {
    estimation: {
      titre: "Votre demande d'estimation",
      texte: "Bonjour,\n\nJe souhaite une estimation des revenus de mon logement.\n\nVille : \nType et surface : \nNombre de chambres : \n\nMerci !",
    },
    devis: {
      titre: "Votre demande de devis",
      texte: "Bonjour,\n\nJe souhaite un devis pour améliorer mon logement.\n\nVille : \nPièces concernées : \nTravaux envisagés : \n\nMerci !",
    },
  };
  const sujet = params.get("sujet");
  const demande = logement
    ? {
        titre: logement.nom,
        texte: `Bonjour,\n\nJe souhaite connaître les disponibilités du logement « ${logement.nom} » (${logement.ville}).\n\nArrivée : \nDépart : \nNombre de voyageurs : \n\nMerci !`,
        retour: `<a class="back" href="logement.html?l=${encodeURIComponent(logement.slug)}">← Revenir au logement</a>`,
      }
    : Object.hasOwn(DEMANDES, sujet ?? "") && DEMANDES[sujet];
  if (!demande) return;
  const bloc = document.getElementById("contact-demande");
  bloc.innerHTML = `<div class="demande">
      <div>${demande.retour || ""}
        <h2>${esc(demande.titre)}</h2>
        <p>Votre message est prêt : complétez-le, copiez-le, puis envoyez-le par le moyen de votre choix ci-dessous.</p></div>
      <div><label for="demande-texte">Votre message</label>
        <textarea id="demande-texte" rows="9">${esc(demande.texte)}</textarea>
        <button type="button" class="btn">Copier le message</button></div>
    </div>`;
  bloc.hidden = false;
  brancher(bloc.querySelector("button"), () => bloc.querySelector("textarea").value, "Message");
})();
