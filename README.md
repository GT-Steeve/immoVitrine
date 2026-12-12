# Maison Clé — site vitrine (HTML, CSS, JS natif)

Aucune installation : ouvrir `index.html` dans un navigateur suffit.
Pour un aperçu avec un petit serveur local :

```bash
python3 -m http.server 5500   # puis http://localhost:5500
```

## Où modifier quoi
| Quoi | Fichier |
|---|---|
| Nom, slogan, contact, logements | `js/data.js` |
| Textes de l'accueil (services, propriétaires…) | `index.html` et `js/accueil.js` |
| Couleurs / typographie | variables en haut de `css/style.css` |
| Photos locales | dossier `img/` (puis `"img/ma-photo.jpg"` dans `js/data.js`) |

### Ajouter un logement
Copier un bloc dans `js/data.js` : sa page est `pages/logement.html?l=<slug>`.
- **Avant/après** : mettre les vraies photos dans `avant` / `apres` (même cadrage) et supprimer `filtreDemo`.
- **Visite 3D** : URL d'intégration Matterport, Kuula, etc. dans `visite3d`.
- **Carte** : coordonnées *approximatives* dans `position` (l'adresse exacte n'est jamais affichée).

## Fichiers
- `index.html` : accueil (carrousel, avant/après, services, propriétaires, contact)
- `pages/logement.html` : fiche d'un logement (galerie, travaux, visite 3D, plan & accès)
- `js/main.js` : en-tête, pied de page et comparateur avant/après communs aux deux pages
