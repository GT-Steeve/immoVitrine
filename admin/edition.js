/*
 * Éditeur visuel de l'administration : affiche une vraie page du site dans un cadre et ajoute un crayon ✎
 * sur chaque texte et chaque photo modifiables. Un texte devient un champ à l'endroit même ; une photo se
 * remplace, se retire ou s'ajoute depuis une fenêtre. Chaque modification passe par api.php.
 *
 * Les éléments modifiables sont repérés dans les pages du site par :
 *   data-edit="chemin"         ex. logements.<slug>.nom, accueil.services.liste.0.titre
 *   data-accueil="section.cle" (textes de l'accueil) et data-site="cle" (infos du site)
 *   data-texte="page.cle"      (textes des pages À propos, Visibilité… : rubrique « pages » du contenu)
 *   data-edit-photo="chemin"   ex. logements.<slug>.photos.2 (« + » : ajouter une photo), site.logo,
 *                              logements.<slug>.travaux.0.avant / .apres (photos du comparateur avant / après)
 */
(() => {
  const racine = document.querySelector("[data-editeur]");
  if (!racine) return;

  const jeton = racine.dataset.jeton;
  const cadre = document.getElementById("editeur-cadre");
  const choix = document.getElementById("editeur-page");
  const ouvrir = document.getElementById("editeur-ouvrir");
  const crayons = document.getElementById("editeur-crayons");
  const statut = document.getElementById("editeur-statut");
  const fenetre = document.getElementById("editeur-photo");
  let contenu = null;
  let defilementAGarder = null;

  /* ----- Échanges avec le serveur ----- */
  const charger = async () => {
    const r = await fetch("api.php", { credentials: "same-origin" });
    if (r.status === 401) location.href = "index.php";
    contenu = (await r.json()).contenu;
  };

  const envoyer = async (champs) => {
    const f = new FormData();
    f.append("jeton", jeton);
    Object.entries(champs).forEach(([k, v]) => f.append(k, v));
    const r = await fetch("api.php", { method: "POST", body: f, credentials: "same-origin" });
    const j = await r.json().catch(() => ({ erreur: "Réponse inattendue du serveur." }));
    if (r.status === 401) location.href = "index.php";
    if (!r.ok || j.erreur) throw new Error(j.erreur || "Enregistrement impossible.");
    contenu = j.contenu;
  };

  const annoncer = (texte, erreur = false) => {
    statut.textContent = texte;
    statut.classList.toggle("est-erreur", erreur);
    statut.classList.add("est-visible");
    clearTimeout(annoncer.t);
    annoncer.t = setTimeout(() => statut.classList.remove("est-visible"), erreur ? 6000 : 2500);
  };

  /* ----- Chemins ----- */
  const cheminDe = (el) =>
    el.dataset.edit ||
    (el.dataset.accueil ? "accueil." + el.dataset.accueil : el.dataset.site ? "site." + el.dataset.site : el.dataset.texte ? "pages." + el.dataset.texte : "");

  const valeur = (chemin) => {
    const s = chemin.split(".");
    let o = contenu;
    s.forEach((k, n) => {
      if (o == null) return;
      o = n === 1 && s[0] === "logements" ? o.find((l) => l.slug === k) : o[k];
    });
    return o;
  };

  const estNombre = (c) => /\.(capacite|chambres|sallesDeBain|surface|prixIndicatif)$/.test(c);
  const estZone = (c) => /(\.description|^accueil\.hero\.titre|^accueil\.\w+\.texte|^accueil\.services\.liste\.\d+\.texte|^pages\.\w+\.(lead|\w*Texte|(metiers|etapes)\.\d+\.texte))$/.test(c);
  const estRetirable = (c) =>
    /\.(equipements|points)\.\d+$/.test(c) || /^accueil\.services\.liste\.\d+\.titre$/.test(c) || /^accueil\.proprietaires\.chiffres\.\d+\.valeur$/.test(c);
  const libelleRetrait = (c) =>
    /services/.test(c) ? "Supprimer ce service" : /chiffres/.test(c) ? "Supprimer ce chiffre" : "Supprimer cette ligne";

  /* ----- Rechargement de la page affichée, en gardant la position ----- */
  const recharger = () => {
    defilementAGarder = cadre.contentWindow.scrollY;
    cadre.contentWindow.location.reload();
  };

  /* ----- Style ajouté dans la page affichée ----- */
  const STYLE = `
    .mc-modifiable { outline: 1px dashed transparent; outline-offset: 3px; transition: outline-color .15s; }
    .mc-modifiable:hover { outline-color: #c8a15a; }
    .mc-crayon, .mc-photo { display: inline-grid; place-items: center; width: 26px; height: 26px; margin: 0 0 0 .35em; padding: 0;
      vertical-align: middle; border: 2px solid #fff; border-radius: 50%; background: #c8a15a; color: #1e3d34; cursor: pointer;
      font: 700 14px/1 system-ui, sans-serif; letter-spacing: 0; text-transform: none; box-shadow: 0 3px 10px rgba(0,0,0,.3); }
    .mc-crayon:hover, .mc-photo:hover { background: #1e3d34; color: #fff; }
    .mc-photo { position: absolute; z-index: 2147483000; width: 38px; height: 38px; margin: 0; font-size: 17px; }
    .mc-en-edition { position: relative; z-index: 2147482000; grid-column: 1 / -1; }
    .mc-en-edition::before { content: none !important; }
    .mc-edition { display: flex; flex-direction: column; gap: 6px; width: 100%; min-width: min(280px, 80vw); text-align: left; }
    .mc-edition input, .mc-edition textarea { box-sizing: border-box; width: 100%; padding: .2em .4em; border: 2px solid #c8a15a; border-radius: 8px;
      background: #fff; color: #1f2a26; font: inherit; letter-spacing: normal; text-transform: none; text-shadow: none; }
    .mc-edition textarea { min-height: 3.2em; resize: vertical; }
    .mc-actions { display: flex; flex-wrap: wrap; gap: 6px; }
    .mc-actions button { padding: 6px 12px; border: 1px solid #1e3d34; border-radius: 99px; background: #fff; color: #1e3d34;
      font: 600 13px/1.2 system-ui, sans-serif; letter-spacing: 0; text-transform: none; cursor: pointer; }
    .mc-actions .mc-ok { background: #1e3d34; color: #fff; }
    .mc-actions .mc-suppr { margin-left: auto; border-color: #a3322a; color: #a3322a; }
    .mc-actions button:disabled { opacity: .5; cursor: wait; }
    .mc-aide, .mc-erreur { font: 12px/1.3 system-ui, sans-serif; letter-spacing: 0; text-transform: none; color: #65706b; }
    .mc-erreur { padding: 4px 8px; border-radius: 6px; background: #fbeceb; color: #a3322a; }
    /* Avant / après : en mode modification, les étiquettes « Avant » / « Après » deviennent des boutons ✎, à la même place et du même style */
    .mc-crayon.mc-ba { position: absolute; top: 1rem; z-index: 3; width: auto; height: auto; margin: 0; padding: .3rem .85rem; gap: .4em;
      grid-auto-flow: column; border: 0; border-radius: 99px; background: rgba(20, 36, 31, .7); color: #fff; box-shadow: none;
      font-family: inherit; font-size: .8rem; font-weight: 600; line-height: 1.2; letter-spacing: .08em; text-transform: uppercase; }
    .mc-crayon.mc-ba span { color: #c8a15a; letter-spacing: 0; }
    .mc-crayon.mc-ba:hover { background: #c8a15a; color: #1e3d34; }
    .mc-crayon.mc-ba:hover span { color: #1e3d34; }
    .mc-ba-avant { left: 1rem; }
    .mc-ba-apres { right: 1rem; }
    html:not(.mc-sans-crayons) .ba-frame:has(.mc-ba) .ba-label { visibility: hidden; }
    html.mc-sans-crayons .mc-crayon, html.mc-sans-crayons .mc-photo { display: none; }
    html.mc-sans-crayons .mc-modifiable:hover { outline-color: transparent; }
  `;

  /* ----- Préparation de la page affichée ----- */
  const preparer = () => {
    let doc;
    try {
      doc = cadre.contentDocument;
      if (!doc?.body) return;
    } catch {
      return; // page d'un autre site : rien à modifier
    }
    if (doc.documentElement.dataset.mcPret) return; // déjà préparée
    doc.documentElement.dataset.mcPret = "1";
    const win = cadre.contentWindow;
    const adresse = win.location.pathname.replace(/^.*?\/(index\.html|pages\/[^/]+)$/, "$1") + win.location.search;
    ouvrir.href = "../" + adresse;
    const option = [...choix.options].find((o) => o.value === "../" + adresse || (adresse === "" && o.value.endsWith("index.html")));
    if (option) choix.value = option.value;

    const style = doc.createElement("style");
    style.textContent = STYLE;
    doc.head.append(style);
    doc.documentElement.classList.toggle("mc-sans-crayons", !crayons.checked);

    // Textes : un crayon à la fin de chaque élément modifiable
    doc.querySelectorAll("[data-edit]:not(img), [data-accueil], [data-site], [data-texte]").forEach((el) => {
      if (!cheminDe(el)) return;
      el.classList.add("mc-modifiable");
      const b = doc.createElement("button");
      b.type = "button";
      b.className = "mc-crayon";
      b.textContent = "✎";
      b.title = "Modifier ce texte";
      b.setAttribute("aria-label", b.title);
      el.append(b);
    });

    // Logo du site (image ou ◆, en-tête et pied de page) : un crayon juste à côté, trop petit pour un crayon posé dessus
    doc.querySelectorAll('[data-edit-photo="site.logo"]').forEach((el) => {
      const b = doc.createElement("button");
      b.type = "button";
      b.className = "mc-crayon mc-crayon-photo";
      b.textContent = "✎";
      b.title = "Modifier le logo";
      b.setAttribute("aria-label", b.title);
      b.mcImage = el;
      el.after(b);
    });

    // Avant / après : les deux photos sont superposées, d'où un crayon par photo, à la place des étiquettes « Avant » / « Après »
    doc.querySelectorAll(".ba").forEach((ba) => {
      ["avant", "apres"].forEach((cote) => {
        const img = ba.querySelector(`img[data-edit-photo$=".${cote}"]`);
        if (!img) return;
        const b = doc.createElement("button");
        b.type = "button";
        b.className = `mc-crayon mc-crayon-photo mc-ba mc-ba-${cote}`;
        b.innerHTML = `<span aria-hidden="true">✎</span>${cote === "avant" ? "Avant" : "Après"}`;
        b.title = `Modifier la photo ${cote === "avant" ? "avant" : "après"} travaux`;
        b.setAttribute("aria-label", b.title);
        b.mcImage = img;
        ba.querySelector(".ba-frame").append(b);
      });
    });

    // Photos : un crayon posé sur chaque image, repositionné en continu (carrousel, galerie…)
    const calque = doc.createElement("div");
    doc.body.append(calque);
    const photos = [...doc.querySelectorAll('img[data-edit-photo]:not([data-edit-photo="site.logo"]):not(.ba-img)')].map((img) => {
      const b = doc.createElement("button");
      b.type = "button";
      b.className = "mc-photo";
      b.textContent = "✎";
      b.title = "Modifier cette photo";
      b.setAttribute("aria-label", b.title);
      b.mcImage = img;
      calque.append(b);
      return b;
    });
    const coupe = (el) => {
      // L'image est-elle cachée par un parent qui coupe son contenu (carrousel) ?
      const r = el.getBoundingClientRect();
      if (r.width < 24 || r.height < 24) return true;
      for (let p = el.parentElement; p && p !== doc.body; p = p.parentElement) {
        if (!/hidden|auto|scroll|clip/.test(win.getComputedStyle(p).overflowX)) continue;
        const q = p.getBoundingClientRect();
        if (r.right - 20 < q.left || r.left + 20 > q.right) return true;
      }
      return false;
    };
    const placer = () => {
      photos.forEach((b) => {
        const r = b.mcImage.getBoundingClientRect();
        b.hidden = coupe(b.mcImage);
        b.style.top = r.top + win.scrollY + 10 + "px";
        b.style.left = r.right + win.scrollX - 48 + "px";
      });
    };
    placer();
    win.addEventListener("resize", placer);
    win.addEventListener("scroll", placer, { passive: true });
    win.setInterval(placer, 400);

    // Clics : les crayons passent avant les liens et les comportements de la page
    doc.addEventListener(
      "click",
      (e) => {
        const crayon = e.target.closest(".mc-crayon:not(.mc-crayon-photo)");
        const photo = e.target.closest(".mc-photo, .mc-crayon-photo");
        if (crayon || photo) {
          e.preventDefault();
          e.stopPropagation();
          if (crayon) editerTexte(crayon.parentElement, doc);
          else editerPhoto(photo.mcImage);
        } else if (e.target.closest(".mc-edition") && !e.target.closest("button")) {
          // Clic dans le champ : ne pas suivre le lien qui le contient (les boutons, eux, gardent leur effet :
          // Entrée « clique » sur Enregistrer, et annuler ce clic empêcherait l'enregistrement)
          e.preventDefault();
        }
      },
      true
    );

    if (defilementAGarder !== null) {
      win.scrollTo({ top: defilementAGarder, behavior: "instant" });
      defilementAGarder = null;
    }
  };

  /* ----- Modifier un texte à l'endroit même ----- */
  let enCours = null;

  const editerTexte = (el, doc) => {
    if (enCours) enCours.annuler();
    const chemin = cheminDe(el);
    const v = valeur(chemin);
    const avant = el.innerHTML;
    const zone = estZone(chemin);
    const champ = doc.createElement(zone ? "textarea" : "input");
    if (!zone) champ.type = estNombre(chemin) ? "number" : chemin === "site.email" ? "email" : "text";
    if (estNombre(chemin)) champ.min = "0";
    champ.value = v ?? el.textContent.replace("✎", "").trim();
    if (zone) champ.rows = Math.min(8, Math.max(2, champ.value.split("\n").length + 1));

    const form = doc.createElement("form");
    form.className = "mc-edition";
    form.innerHTML = `<div class="mc-actions"><button type="submit" class="mc-ok">Enregistrer</button><button type="button" class="mc-annuler">Annuler</button>${
      estRetirable(chemin) ? `<button type="button" class="mc-suppr">${libelleRetrait(chemin)}</button>` : ""
    }</div><p class="mc-aide">${zone ? "Ctrl + Entrée pour enregistrer · **mot** pour le gras · " : "Entrée pour enregistrer · "}Échap pour annuler</p>`;
    form.prepend(champ);
    el.classList.remove("mc-modifiable");
    el.classList.add("mc-en-edition"); // pleine largeur dans une grille, au-dessus des voisins
    el.replaceChildren(form);
    champ.focus();
    champ.select?.();

    const boutons = [...form.querySelectorAll("button")];
    const occupe = (oui) => boutons.forEach((b) => (b.disabled = oui));
    const erreur = (m) => {
      form.querySelector(".mc-erreur")?.remove();
      const p = doc.createElement("p");
      p.className = "mc-erreur";
      p.textContent = m;
      form.append(p);
    };
    const annuler = () => {
      el.innerHTML = avant;
      el.classList.remove("mc-en-edition");
      el.classList.add("mc-modifiable");
      enCours = null;
    };
    const agir = async (champs, message) => {
      occupe(true);
      try {
        await envoyer({ chemin, ...champs });
        enCours = null;
        annoncer(message);
        recharger();
      } catch (e) {
        occupe(false);
        erreur(e.message);
      }
    };

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      agir({ action: "modifier", valeur: champ.value }, "Enregistré : la modification est en ligne.");
    });
    form.querySelector(".mc-annuler").addEventListener("click", annuler);
    form.querySelector(".mc-suppr")?.addEventListener("click", () => {
      if (confirm(`${libelleRetrait(chemin)} ?`)) agir({ action: "retirer" }, "Supprimé.");
    });
    champ.addEventListener("keydown", (e) => {
      if (e.key === "Escape") annuler();
      if (e.key === "Enter" && zone && (e.ctrlKey || e.metaKey)) form.requestSubmit();
    });
    enCours = { annuler };
  };

  /* ----- Modifier une photo (fenêtre) ----- */
  const editerPhoto = (img) => {
    if (enCours) enCours.annuler();
    const chemin = img.dataset.editPhoto;
    const ajout = chemin.endsWith(".+");
    const logo = chemin === "site.logo";
    const travaux = /\.travaux\.\d+\.(avant|apres)$/.exec(chemin)?.[1]; // « avant » ou « apres » : remplacement seulement
    const image = img.tagName === "IMG"; // le logo peut être le simple losange ◆
    const base = chemin.replace(/\.[^.]+$/, "");
    const apercu = fenetre.querySelector("img");
    apercu.hidden = !image;
    apercu.src = image ? img.currentSrc || img.src : "";
    apercu.classList.toggle("est-logo", logo);
    fenetre.querySelector("[data-titre]").textContent = logo
      ? "Logo du site"
      : travaux
        ? `Photo ${travaux === "avant" ? "avant" : "après"} travaux`
        : ajout ? "Ajouter une photo" : "Modifier cette photo";
    fenetre.querySelector("[data-aide]").textContent = logo
      ? "PNG transparent conseillé (JPEG ou WebP acceptés), réduit à 600 px. Il remplace le losange ◆ en haut à gauche et dans le pied de page."
      : travaux
        ? "JPEG, PNG ou WebP. Pour une comparaison réussie, prenez les photos avant et après du même endroit, avec le même cadrage."
        : "JPEG, PNG ou WebP — la photo est réduite et nettoyée automatiquement.";
    fenetre.querySelector("[data-remplacer]").hidden = ajout;
    fenetre.querySelector("[data-remplacer]").textContent = logo && !image ? "Choisir un logo…" : "Remplacer…";
    fenetre.querySelector("[data-ajouter]").hidden = logo || !!travaux;
    fenetre.querySelector("[data-retirer]").hidden = ajout || (logo && !image) || !!travaux;
    fenetre.querySelector("[data-retirer]").textContent = logo ? "Revenir au ◆" : "Retirer";
    fenetre.querySelector(".mc-erreur-fenetre").textContent = "";
    fenetre.mcChemin = chemin;
    fenetre.mcBase = base;
    fenetre.showModal();
  };

  const fichier = fenetre.querySelector('input[type="file"]');
  let cibleFichier = null;
  fenetre.querySelector("[data-remplacer]").addEventListener("click", () => {
    cibleFichier = fenetre.mcChemin;
    fichier.click();
  });
  fenetre.querySelector("[data-ajouter]").addEventListener("click", () => {
    cibleFichier = fenetre.mcBase + ".+";
    fichier.click();
  });
  fenetre.querySelector("[data-retirer]").addEventListener("click", async () => {
    const logo = fenetre.mcChemin === "site.logo";
    if (!confirm(logo ? "Retirer le logo et revenir au losange ◆ ?" : "Retirer cette photo du logement ?")) return;
    await agirPhoto({ action: "retirer", chemin: fenetre.mcChemin }, logo ? "Logo retiré." : "Photo retirée.");
  });
  fichier.addEventListener("change", async () => {
    if (!fichier.files[0]) return;
    const message = cibleFichier === "site.logo" ? "Logo enregistré : il est en ligne." : "Photo enregistrée : elle est en ligne.";
    await agirPhoto({ action: "photo", chemin: cibleFichier, photo: fichier.files[0] }, message);
    fichier.value = "";
  });
  const agirPhoto = async (champs, message) => {
    const boutons = [...fenetre.querySelectorAll("button")];
    boutons.forEach((b) => (b.disabled = true));
    fenetre.querySelector(".mc-erreur-fenetre").textContent = champs.photo ? "Envoi en cours…" : "";
    try {
      await envoyer(champs);
      fenetre.close();
      annoncer(message);
      recharger();
    } catch (e) {
      fenetre.querySelector(".mc-erreur-fenetre").textContent = e.message;
    } finally {
      boutons.forEach((b) => (b.disabled = false));
    }
  };

  /* ----- Barre de l'éditeur ----- */
  choix.addEventListener("change", () => {
    cadre.src = choix.value;
  });
  crayons.addEventListener("change", () => {
    try {
      cadre.contentDocument.documentElement.classList.toggle("mc-sans-crayons", !crayons.checked);
    } catch {}
  });

  cadre.addEventListener("load", async () => {
    if (!contenu) await charger();
    enCours = null;
    preparer();
  });
  charger().then(() => {
    if (cadre.contentDocument?.readyState === "complete") preparer();
  });
})();
