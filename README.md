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
| Nom, slogan, contact, logements | administration (`admin/`) ou `content/contenu.json` |
| Version, templates | `js/data.js` |
| Textes de l'accueil (titres, services, propriétaires, chiffres…) | administration (« Pages du site » → Page d'accueil, crayon ✎) ou `content/contenu.json` |
| Logo (une seule image : symbole + nom), partout à la fois : en-tête, pied de page, carte de visite de secours | administration (« Pages du site », icône « image » à côté du logo) : `site.logo` (PNG transparent), sinon `img/logo.png`. Éclairci automatiquement sur fond foncé |
| Nom du site (onglet, ©, texte lu à la place du logo) | administration (crayon ✎ à côté du © en bas de page) : `site.nom` |
| Carte de visite du pied de page (recto 2 s / verso 5 s) | fichier `support/carte-logis-bail.html` (hors dépôt, à déposer à la main sur l'hébergement), chemin dans `SITE.carteVisite` (`js/data.js`) ; sans ce fichier (GitHub Pages, ouverture en `file://`) : carte de secours aux couleurs du site, avec logo, nom, slogan et contact |
| Formules propriétaires (`pages/proprietaires.html#formules`) | offre publique, fictive : administration (crayon ✎) ou `pages.proprietaires.formules` dans `content/contenu.json`. Vraie offre : `support/offre.js` (textes, et `livret` : la vraie plaquette, images et PDF rangés dans `support/`), hors dépôt et affichée seulement en local (`localhost` ou `file://`), chemin dans `SITE.offrePrivee` (`js/data.js`). **Ne pas envoyer ces fichiers sur l'hébergement** : ils y seraient téléchargeables |
| Textes des pages À propos et Visibilité, pied de page | administration (« Pages du site », crayon ✎) ou `content/contenu.json` (`pages`, `site`) |
| Couleurs / typographie | variables en haut de `css/style.css` |
| Photos locales | administration, ou dossier `img/` (puis `"img/ma-photo.jpg"` dans `content/contenu.json`) |

### Vos propres photos (en local seulement)
Le dossier `support/` n'est pas publié (`.gitignore`). En local, le site y cherche d'abord vos photos, en `.jpg` :

```
support/<slug>/photo-1.jpg, photo-2.jpg…   photos du logement
support/<slug>/avant-1.jpg, apres-1.jpg…   travaux, dans l'ordre de content/contenu.json
```

Une photo absente, ou le site en ligne, affiche la photo de `content/contenu.json`.
Quand une vraie photo « avant » est trouvée, le filtre de démonstration est retiré automatiquement.

### Aperçu du lien partagé (WhatsApp, Facebook, Instagram…)
Balises `og:` / `twitter:` dans le `<head>` de `index.html` et `pages/logement.html`.
Image d'aperçu : `img/og-remise-cles.jpg` (1200 × 630). Icônes : `img/favicon.svg`, `img/favicon-32.png`, `img/apple-touch-icon.png`.
Après une modification, forcer la mise à jour du cache Facebook / WhatsApp avec le [débogueur de partage](https://developers.facebook.com/tools/debug/).

### Ajouter un logement
Depuis l'administration (« + Ajouter un logement »), ou en copiant un bloc dans `content/contenu.json`
puis `node .github/scripts/contenu.mjs`. Sa page est `pages/logement.html?l=<slug>`.
- **Avant/après** : mettre les vraies photos dans `avant` / `apres` (même cadrage) et supprimer `filtreDemo`, ou depuis
  l'administration : boutons « Avant » / « Après » (icône « image ») sur la bordure du comparateur (`filtreDemo` est alors retiré seul).
  Le titre et la description de chaque chantier se modifient aussi au crayon (accueil, fiche logement, page Travaux).
- **Plan 2D / 3D** : décrire les pièces et les ouvertures dans `plan` (mesures en mètres, format expliqué dans `js/data.js`).
  Le plan vu de dessus se redessine en 3D sur la fiche, et le visiteur peut le faire tourner.
- **Carte** : coordonnées *approximatives* dans `position` (l'adresse exacte n'est jamais affichée).

## Contenu et administration
Le contenu modifiable (infos du site, textes de l'accueil et logements) est dans `content/contenu.json`. Les pages lisent
`content/contenu.js`, généré à partir du JSON : par l'administration à chaque enregistrement, ou à la main avec
`node .github/scripts/contenu.mjs` (la vérification du site signale un `contenu.js` pas à jour).

L'administration (`admin/`, PHP 8.1 ou plus, extension GD) ne fonctionne que sur un hébergeur PHP (Hostinger),
pas sur GitHub Pages (qui ne publie pas `admin/`). On y gère les logements (textes, chiffres, prix, photos,
accès, alentours, carte), leur ordre sur l'accueil, les brouillons, les textes de l'accueil, les infos du site
et les sauvegardes.
Les travaux et le plan 3D restent gérés dans `content/contenu.json` par le développeur.

**Éditeur visuel (« Pages du site »)** : page d'arrivée après connexion. On ouvre une vraie page du site (accueil,
À propos, Visibilité ou fiche logement, brouillons compris ; le pied de page se modifie depuis n'importe laquelle) : chaque texte modifiable porte un crayon ✎ qui le transforme en champ à l'endroit même
(Entrée pour enregistrer, Échap pour annuler, « Supprimer » pour une ligne d'équipement, un service, un chiffre), et chaque
photo une icône « image » qui ouvre une fenêtre pour la remplacer, en ajouter une ou la retirer. Les enregistrements passent par
`admin/api.php` (connexion et jeton obligatoires, liste blanche des champs modifiables, mêmes contrôles et sauvegardes
que les formulaires). Les éléments sont repérés dans les pages par `data-edit`, `data-accueil`, `data-site` et
`data-edit-photo`. Les textes d'À propos et de Visibilité sont dans la rubrique `pages` de `content/contenu.json`
(`data-texte="aPropos.titre"`, listes `data-texte-liste`), le HTML gardant une version de secours. Pour le catalogue des
templates, seuls le nom, la description et le titre des rubriques sont modifiables (`pages.visibilite.templates.<slug>`,
`pages.visibilite.rubriques`) ; le reste (démo, vignette, catégorie, masque) et l'ajout d'un template restent dans `js/data.js`. Pour rendre un nouveau texte modifiable, ajouter le repère et autoriser son chemin dans `type_chemin()`
(`admin/api.php`). Les formulaires « Logements » et « Coordonnées » (`admin/index.php?p=site` : logo, description, téléphone, e-mail, zone, et images
recto / verso de la carte de visite, `site.carte` ; nom et slogan se modifient au crayon en bas de page) sont dans le menu ; celui des textes de l'accueil n'y est plus, mais reste accessible à
`admin/index.php?p=accueil` (seul endroit pour ajouter un service, un point ou un chiffre).

- **Créer le compte** (en ligne de commande, en local ou en SSH sur l'hébergeur) : `php admin/prive/creer-identifiants.php`.
  Mot de passe : 8 caractères minimum, dont 1 minuscule, 1 majuscule, 1 chiffre et 1 caractère spécial parmi
  `! @ # $ % ^ & * ( ) - _ = + [ ] { } ; : , . ? / ~ | < >`. Lettres accentuées (é, è, à, ç…) et espaces refusés.
  Le mot de passe n'est jamais stocké en clair : seule son empreinte (hachage **bcrypt, coût 12**, salé) est enregistrée dans
  `admin/prive/identifiants.php`, jamais versionné. Relancer la commande pour le changer.
- **Sécurité** : mot de passe haché (bcrypt), session protégée, jeton sur chaque formulaire, blocage 15 min après 5 échecs de connexion,
  photos vérifiées, réduites (2000 px) et ré-encodées en JPEG, ce qui retire les métadonnées (position GPS).
  `admin/prive/`, `content/contenu.json` et `content/sauvegardes/` ne sont pas accessibles depuis le navigateur (`.htaccess`).
- **Sauvegardes** : avant chaque enregistrement, dans `content/sauvegardes/` (les 40 dernières), restaurables depuis l'administration.
- **Tester en local** : `php -S 127.0.0.1:8000` à la racine, puis http://127.0.0.1:8000/admin/
  (le serveur intégré de PHP ignore les `.htaccess` : les protections ne s'appliquent que sur l'hébergeur).

### Déploiement sur Hostinger
Le contenu vit sur le serveur : c'est la collaboratrice qui le modifie, le développeur livre le code.
1. **Premier envoi** : tout le projet (sauf `.git`, `.github`, `support`, `idea`), HTTPS activé.
   Puis créer le compte en SSH : `php admin/prive/creer-identifiants.php`.
2. **Mises à jour suivantes** : ne jamais écraser ce qui est créé sur le serveur :
   `content/contenu.json`, `content/contenu.js`, `content/sauvegardes/`, `uploads/`,
   `admin/prive/identifiants.php` et `admin/prive/tentatives.json`.
3. **Récupérer le contenu en local** : Sauvegardes → « Télécharger le contenu actuel », remplacer `content/contenu.json`,
   lancer `node .github/scripts/contenu.mjs` ; les photos envoyées sont dans `uploads/` sur le serveur (à copier par FTP).

## Fichiers
- `index.html` : accueil (carrousel, avant/après, services, propriétaires, contact)
- `pages/logement.html` : fiche d'un logement (galerie, travaux, plan 3D, carte & accès)
- `js/plan3d.js` : plan du logement, vue de dessus redessinée en 3D
- `pages/a-propos.html` : mission et approche
- `pages/contact.html` + `js/contact.js` + `css/contact.css` : « Me contacter », moyens de contact (fictifs, `pages.contact` et `site` dans `content/contenu.json`) à copier. `?l=<slug>`, `?sujet=estimation` ou `?sujet=devis` : message prêt à copier. Aucun lien `mailto:` ou `tel:` sur le site
- `pages/tous-les-travaux.html` (+ `js/rubriques.js`) : « Voir tous les travaux » de l'accueil, un avant / après par chantier
  avec durée, budget TTC et lien vers son détail (`travaux.html?l=<slug>&t=<n°>`) ; textes dans `pages.travaux`.
- `pages/logements.html`, `pages/services.html`, `pages/proprietaires.html` + `js/rubriques.js` : pages ouvertes par les boutons
  « Voir tous les logements », « Voir tous les services » et « En savoir plus » (Propriétaires) de l'accueil. Les cartes, services,
  points forts et chiffres sont ceux de l'accueil (même contenu, mêmes crayons) ; leurs autres textes sont dans `pages.logements`,
  `pages.services` et `pages.proprietaires` de `content/contenu.json`. Le menu « Visibilité » mène à la section `#visibilite` de l'accueil.
- `js/intro.js` : pop-up d'accueil « Vous souhaitez : un hébergement / une conciergerie », à chaque arrivée sur l'accueil ; chaque choix lance un tour complet de l'animation
- `js/attente.js` : écran « Chargement… » animé, chargé dans le `<head>` de chaque page ; affiché après un choix dans la pop-up, et à chaque changement de page (sauf l'accueil, où la pop-up s'ouvre directement), jusqu'à ce que la page et ses photos visibles soient chargées et le dessin en cours terminé (4 s d'attente au plus ; ensuite, un sablier sur chaque photo ou carte encore en route). Bouton « Passer » pendant le tour complet qui suit le choix, en démo seulement (GitHub Pages et en local)
- `js/plaquette.js` : plaquette à feuilleter de la page Propriétaires (« Voir notre plaquette », en tête des deux formules), avec zoom (boutons, molette, deux doigts). Contenu public fictif, écrit dans ce fichier
  (formules, logo, coordonnées et photos repris de `content/contenu.json`) ; en local, images de la vraie plaquette (`livret` dans `support/offre.js`).
- `pages/travaux.html` + `js/travaux.js` : travaux réalisés (avant / après, étapes, budget et devis, à partir de `travaux[].devis` dans `content/contenu.json`)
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
- `content/` : contenu du site (`contenu.json`, `contenu.js` généré) ; `admin/` : administration PHP ; `uploads/` : photos envoyées
- `js/main.js` : en-tête, pied de page et comparateur avant/après communs à toutes les pages

La version affichée dans le pied de page se change dans `js/data.js` (`SITE.version`).
