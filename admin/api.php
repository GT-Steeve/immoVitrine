<?php
/*
 * API de l'éditeur visuel (admin/edition.js) : lecture du contenu et modification d'un élément à la fois.
 * Un élément est désigné par un chemin, ex. « accueil.hero.titre », « site.email »,
 * « logements.<slug>.prixIndicatif », « logements.<slug>.photos.2 » ou « pages.aPropos.titre ». Seuls les chemins listés ici sont acceptés.
 */
declare(strict_types=1);
require __DIR__ . '/prive/noyau.php';

header('Content-Type: application/json; charset=utf-8');

function repondre(array $donnees, int $code = 200): never
{
    http_response_code($code);
    echo json_encode($donnees, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

if (!connecte()) {
    repondre(['erreur' => 'Session expirée : reconnectez-vous.'], 401);
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    repondre(['contenu' => lire_contenu()]);
}

if (!$_POST && (int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 0) {
    repondre(['erreur' => 'Photo trop lourde pour le serveur.'], 413);
}
if (!hash_equals(jeton(), (string) ($_POST['jeton'] ?? ''))) {
    repondre(['erreur' => 'Session expirée : rechargez la page.'], 400);
}

/**
 * Type d'un chemin modifiable : texte, zone (plusieurs lignes), nombre, email, obligatoire (texte non vide), photo, logo.
 * null si le chemin n'est pas modifiable depuis l'éditeur.
 */
function type_chemin(string $chemin): ?string
{
    $s = '[a-z0-9-]+';
    $regles = [
        '/^site\.(nom|slogan|telephone|ville)$/' => 'texte',
        '/^site\.description$/' => 'zone',
        '/^site\.email$/' => 'email',
        '/^accueil\.services\.liste\.\d+\.(icone|titre)$/' => 'texte',
        '/^accueil\.services\.liste\.\d+\.texte$/' => 'zone',
        '/^accueil\.services\.liste\.\d+\.image$/' => 'image-tuile',
        '/^accueil\.proprietaires\.points\.\d+$/' => 'texte',
        '/^accueil\.proprietaires\.chiffres\.\d+\.(valeur|texte)$/' => 'texte',
        "/^logements\.$s\.(nom|ville)$/" => 'obligatoire',
        "/^logements\.$s\.(type|quartier|accroche)$/" => 'texte',
        "/^logements\.$s\.(description|noteCarte)$/" => 'zone',
        "/^logements\.$s\.(acces|alentours)\.\d+\.titre$/" => 'obligatoire',
        "/^logements\.$s\.(acces|alentours)\.\d+\.detail$/" => 'texte',
        "/^logements\.$s\.(capacite|chambres|sallesDeBain|surface|prixIndicatif)$/" => 'nombre',
        "/^logements\.$s\.equipements\.\d+$/" => 'texte',
        "/^logements\.$s\.photos\.(\d+|\+)$/" => 'photo',
        "/^logements\.$s\.travaux\.\d+\.titre$/" => 'obligatoire',
        "/^logements\.$s\.travaux\.\d+\.description$/" => 'zone',
        "/^logements\.$s\.travaux\.\d+\.(avant|apres)$/" => 'photo-travaux',
        "/^logements\.$s\.(acces|alentours)\.\d+\.image$/" => 'image-tuile',
        '/^site\.logo$/' => 'logo',
        // Textes des pages (À propos, Visibilité) : uniquement ceux qui existent déjà dans contenu.json (voir plus bas)
        '/^pages\.visibilite\.templates\.[a-z0-9-]+\.nom$/' => 'obligatoire',
        '/^pages\.visibilite\.templates\.[a-z0-9-]+\.description$/' => 'zone',
        '/^pages\.visibilite\.rubriques\.[a-z0-9-]+$/' => 'obligatoire',
        '/^pages\.[a-zA-Z]+\.(lead|[a-zA-Z]*Texte|(metiers|etapes|formules)\.\d+\.texte)$/' => 'zone',
        '/^pages\.[a-zA-Z]+\.([a-zA-Z]+|points\.\d+|(metiers|etapes)\.\d+\.titre|formules\.\d+\.(surtitre|titre|prix|prixDetail|points\.\d+))$/' => 'texte',
    ];
    foreach ($regles as $motif => $type) {
        if (preg_match($motif, $chemin)) {
            return $type;
        }
    }
    foreach (SECTIONS_ACCUEIL as $section => [, $champs]) {
        foreach ($champs as $k => [, $t]) {
            if ($chemin === "accueil.$section.$k") {
                return $t === 'zone' ? 'zone' : 'texte';
            }
        }
    }
    return null;
}

/** Référence vers l'élément désigné (null s'il n'existe pas). Les logements sont désignés par leur slug. */
function &acceder(array &$c, array $segments, bool $creer = false): mixed
{
    $nul = null;
    $ref = &$c;
    foreach ($segments as $n => $seg) {
        if ($n === 1 && $segments[0] === 'logements') {
            $i = index_logement($c, $seg);
            if ($i === null) {
                return $nul;
            }
            $seg = $i;
        } elseif (ctype_digit($seg)) {
            $seg = (int) $seg;
        }
        if (!is_array($ref) || (!array_key_exists($seg, $ref) && !($creer && is_string($seg)))) {
            return $nul;
        }
        $ref = &$ref[$seg];
    }
    return $ref;
}

$c = lire_contenu();
$action = (string) ($_POST['action'] ?? '');
$chemin = (string) ($_POST['chemin'] ?? '');
$type = type_chemin($chemin);
if (!$type) {
    repondre(['erreur' => 'Cet élément ne se modifie pas ici.'], 400);
}
$segments = explode('.', $chemin);
if ($segments[0] === 'pages' && !is_string(acceder($c, $segments))) {
    repondre(['erreur' => "Cet élément ne se modifie pas ici."], 400); // pas de nouvelle clé ni de liste entière
}

/* ----- Photo avant ou après d'un chantier : se remplace seulement (le comparateur a toujours ses deux photos) ----- */
if ($type === 'photo-travaux') {
    if ($action !== 'photo') {
        repondre(['erreur' => 'Cette photo se remplace seulement, avec le bouton Avant ou Après.'], 400);
    }
    $chantier = &acceder($c, array_slice($segments, 0, -1));
    if (!is_array($chantier) || !array_key_exists(end($segments), $chantier)) {
        repondre(['erreur' => "Ce chantier n'existe plus : rechargez la page."], 404);
    }
    try {
        $chantier[end($segments)] = enregistrer_photo($_FILES['photo'] ?? []);
    } catch (RuntimeException $e) {
        repondre(['erreur' => 'Photo non enregistrée : ' . $e->getMessage() . '.'], 422);
    }
    unset($chantier['filtreDemo']); // une vraie photo : plus de filtre « défraîchi » de démonstration
    unset($chantier);
    enregistrer_contenu($c, 'photo ' . $chemin);
    repondre(['ok' => true, 'contenu' => $c]);
}

/* ----- Image d'une tuile (service, accès, à proximité) : remplacer, ou retirer pour revenir au dessin d'origine ----- */
if ($type === 'image-tuile') {
    $tuile = &acceder($c, array_slice($segments, 0, -1));
    if (!is_array($tuile)) {
        repondre(['erreur' => "Cette tuile n'existe plus : rechargez la page."], 404);
    }
    if ($action === 'photo') {
        try {
            $tuile['image'] = enregistrer_photo($_FILES['photo'] ?? [], false, TUILE_COTE_MAX);
        } catch (RuntimeException $e) {
            repondre(['erreur' => 'Image non enregistrée : ' . $e->getMessage() . '.'], 422);
        }
    } elseif ($action === 'retirer') {
        unset($tuile['image']);
    } else {
        repondre(['erreur' => 'Action inconnue.'], 400);
    }
    unset($tuile);
    enregistrer_contenu($c, 'image ' . $chemin);
    repondre(['ok' => true, 'contenu' => $c]);
}

/* ----- Logo du site (image symbole + nom, affichée partout) : remplacer, ou retirer pour revenir à img/logo.png ----- */
if ($type === 'logo') {
    if ($action === 'photo') {
        try {
            $c['site']['logo'] = enregistrer_photo($_FILES['photo'] ?? [], true);
        } catch (RuntimeException $e) {
            repondre(['erreur' => 'Logo non enregistré : ' . $e->getMessage() . '.'], 422);
        }
    } elseif ($action === 'retirer') {
        unset($c['site']['logo']);
    } else {
        repondre(['erreur' => 'Action inconnue.'], 400);
    }
    enregistrer_contenu($c, 'logo du site');
    repondre(['ok' => true, 'contenu' => $c]);
}

/* ----- Modifier un texte ou un nombre ----- */
if ($action === 'modifier' && $type !== 'photo' && $type !== 'photo-travaux') {
    $valeur = trim(str_replace("\r\n", "\n", (string) ($_POST['valeur'] ?? '')));
    if ($type !== 'zone') {
        $valeur = preg_replace('/\s*\n\s*/', ' ', $valeur);
    }
    if ($type === 'nombre') {
        if (!preg_match('/^\d{1,6}$/', $valeur)) {
            repondre(['erreur' => 'Indiquez un nombre entier.'], 422);
        }
        $valeur = (int) $valeur;
    } elseif ($type === 'email' && !filter_var($valeur, FILTER_VALIDATE_EMAIL)) {
        repondre(['erreur' => "L'adresse e-mail n'est pas valide."], 422);
    } elseif ($type === 'obligatoire' && $valeur === '') {
        repondre(['erreur' => 'Ce champ ne peut pas être vide.'], 422);
    }
    // Champ facultatif, absent tant qu'on ne l'a pas écrit : texte de l'accueil, note de la carte d'un logement (vide : texte d'origine)
    $noteCarte = $segments[0] === 'logements' && end($segments) === 'noteCarte' && index_logement($c, $segments[1]) !== null;
    $cible = &acceder($c, $segments, $segments[0] === 'accueil' || $noteCarte);
    if ($cible === null && !$noteCarte && !($segments[0] === 'accueil' && count($segments) === 3)) {
        repondre(['erreur' => "Cet élément n'existe plus : rechargez la page."], 404);
    }
    if ($cible === null && !$noteCarte) { // texte de l'accueil encore absent de contenu.json
        $c['accueil'][$segments[1]][$segments[2]] = $valeur;
    } else {
        $cible = $valeur;
    }
    unset($cible);
    enregistrer_contenu($c, 'modification ' . $chemin);
    repondre(['ok' => true, 'contenu' => $c]);
}

/* ----- Retirer un élément d'une liste (photo, équipement, point fort, service, chiffre) ----- */
if ($action === 'retirer' && $segments[0] === 'pages') {
    if (!preg_match('/^pages\.[a-zA-Z]+\.(formules\.\d+\.)?points\.\d+$/', $chemin)) {
        repondre(['erreur' => 'Cet élément ne se retire pas.'], 400);
    }
    if (count(acceder($c, array_slice($segments, 0, -1))) < 2) {
        repondre(['erreur' => 'Gardez au moins une ligne (modifiez-la plutôt).'], 422);
    }
}
if ($action === 'retirer') {
    $liste = preg_match('/^accueil\.services\.liste\.\d+\./', $chemin) || preg_match('/^accueil\.proprietaires\.chiffres\.\d+\./', $chemin)
        ? array_slice($segments, 0, -1) // le service ou le chiffre entier
        : $segments;
    $index = array_pop($liste);
    if (!ctype_digit($index)) {
        repondre(['erreur' => 'Cet élément ne se retire pas.'], 400);
    }
    $tableau = &acceder($c, $liste);
    if (!is_array($tableau) || !array_key_exists((int) $index, $tableau)) {
        repondre(['erreur' => "Cet élément n'existe plus : rechargez la page."], 404);
    }
    array_splice($tableau, (int) $index, 1);
    unset($tableau);
    enregistrer_contenu($c, 'retrait ' . $chemin);
    repondre(['ok' => true, 'contenu' => $c]);
}

/* ----- Remplacer ou ajouter une photo ----- */
if ($action === 'photo' && $type === 'photo') {
    try {
        $nouvelle = enregistrer_photo($_FILES['photo'] ?? []);
    } catch (RuntimeException $e) {
        repondre(['erreur' => 'Photo non enregistrée : ' . $e->getMessage() . '.'], 422);
    }
    $photos = &acceder($c, array_slice($segments, 0, -1));
    if (!is_array($photos)) {
        repondre(['erreur' => "Ce logement n'existe plus : rechargez la page."], 404);
    }
    $index = end($segments);
    if ($index === '+') {
        $photos[] = $nouvelle;
    } elseif (array_key_exists((int) $index, $photos)) {
        $photos[(int) $index] = $nouvelle;
    } else {
        repondre(['erreur' => "Cette photo n'existe plus : rechargez la page."], 404);
    }
    unset($photos);
    enregistrer_contenu($c, 'photo ' . $chemin);
    repondre(['ok' => true, 'contenu' => $c]);
}

repondre(['erreur' => 'Action inconnue.'], 400);
