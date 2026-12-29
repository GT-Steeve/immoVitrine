# Maison Clé — site vitrine (HTML, CSS, JS natif)

- **Voir le site en ligne** : https://gt-steeve.github.io/immoVitrine/
- **Dépôt GitHub** : https://github.com/GT-Steeve/immoVitrine

Aucune installation : ouvrir `index.html` dans un navigateur suffit.
Pour un aperçu avec un petit serveur local :

```bash
python3 -m http.server 5500   # puis http://localhost:5500
```

## Mise en ligne (CI/CD)
À chaque `git push` sur `main`, GitHub Actions ([.github/workflows/ci-cd.yml](.github/workflows/ci-cd.yml)) :
1. **vérifie** le site : syntaxe JS, liens et images locales, aperçus de partage, `site.webmanifest`,
   et que la version de `js/data.js` est bien décrite dans `patchNote.txt` ;
2. **publie** le site sur GitHub Pages, seulement si tout est bon (README, patchNote et scripts ne sont pas publiés).

Suivi : onglet *Actions* du dépôt. Lancer les vérifications en local : `node .github/scripts/check-site.mjs`.

Nouvelle version : changer `SITE.version` dans `js/data.js` **et** ajouter la version dans `patchNote.txt`.

## Où modifier quoi
| Quoi | Fichier |
|---|---|
| Nom, slogan, contact, logements | `js/data.js` |
| Textes de l'accueil (services, propriétaires…) | `index.html` et `js/accueil.js` |
| Couleurs / typographie | variables en haut de `css/style.css` |
| Photos locales | dossier `img/` (puis `"img/ma-photo.jpg"` dans `js/data.js`) |

### Vos propres photos (en local seulement)
Le dossier `support/` n'est pas publié (`.gitignore`). En local, le site y cherche d'abord vos photos, en `.jpg` :

```
support/<slug>/photo-1.jpg, photo-2.jpg…   photos du logement
support/<slug>/avant-1.jpg, apres-1.jpg…   travaux, dans l'ordre de js/data.js
```

Une photo absente, ou le site en ligne, affiche la photo par défaut de `js/data.js`.
Quand une vraie photo « avant » est trouvée, le filtre de démonstration est retiré automatiquement.

### Aperçu du lien partagé (WhatsApp, Facebook, Instagram…)
Balises `og:` / `twitter:` dans le `<head>` de `index.html` et `pages/logement.html`.
Image d'aperçu : `img/og-image.jpg` (1200 × 630). Icônes : `img/favicon.svg`, `img/favicon-32.png`, `img/apple-touch-icon.png`.
Après une modification, forcer la mise à jour du cache Facebook / WhatsApp avec le [débogueur de partage](https://developers.facebook.com/tools/debug/).

### Ajouter un logement
Copier un bloc dans `js/data.js` : sa page est `pages/logement.html?l=<slug>`.
- **Avant/après** : mettre les vraies photos dans `avant` / `apres` (même cadrage) et supprimer `filtreDemo`.
- **Plan 2D / 3D** : décrire les pièces et les ouvertures dans `plan` (mesures en mètres, mode d'emploi en haut de `js/data.js`).
  Le plan vu de dessus se redessine en 3D sur la fiche, et le visiteur peut le faire tourner.
- **Carte** : coordonnées *approximatives* dans `position` (l'adresse exacte n'est jamais affichée).

## Fichiers
- `index.html` : accueil (carrousel, avant/après, services, propriétaires, contact)
- `pages/logement.html` : fiche d'un logement (galerie, travaux, plan 3D, carte & accès)
- `js/plan3d.js` : plan du logement, vue de dessus redessinée en 3D
- `pages/a-propos.html` : mission et approche
- `pages/travaux.html` + `js/travaux.js` : travaux réalisés (avant / après, étapes, budget et devis, à partir de `travaux[].devis` dans `js/data.js`)
- `pages/visibilite.html` + `js/templates.js` : catalogue des templates proposés par Maison Clé, par catégorie (liste `TEMPLATES` dans `js/data.js`, `masque: true` pour en retirer un)
- `pages/ficheLogement.html`, `livretAccueil.html`, `afficheQR.html`, `template3.html`, `template5.html`, `template6.html` + `js/template-demo.js` : démo de chaque template (champ `page` de `TEMPLATES`), avec aperçu bureau / tablette / mobile
- `supportLogement/` : template « fiche logement », indépendant du site. Seul `config.js` est à modifier
  (identité du client : nom, logo, couleurs, polices, contact ; et le logement). `plan3d.js` est une copie de
  `js/plan3d.js` : la vérification du site signale toute différence.
- `supportLivret/` : template « livret d'accueil » (arrivée, Wi-Fi, infos pratiques, adresses)
- `template-proprietaire/` : template « mini-site propriétaire » (le logement pièce par pièce, réservation en direct)
- `supportAfficheQR/` : template « affiche QR » à imprimer en A4 ; QR code généré dans la page (`qr.js`)
- `template-nature/` : template « mini-site Nature » (maison de campagne, pièces une à une, environs)
- `template-urbain/` : template « mini-site Urbain » (loft en ville, pièces en onglets, quartier)
- `js/main.js` : en-tête, pied de page et comparateur avant/après communs à toutes les pages

La version affichée dans le pied de page se change dans `js/data.js` (`SITE.version`).
