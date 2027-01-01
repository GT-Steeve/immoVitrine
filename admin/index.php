<?php
/*
 * Administration Maison Clé : modifier les logements (textes, prix, photos, ordre des cartes…)
 * et les infos du site, sans toucher au code. Chaque enregistrement réécrit content/contenu.json
 * et content/contenu.js, après une sauvegarde de la version précédente.
 */
declare(strict_types=1);
require __DIR__ . '/prive/noyau.php';

$page = $_GET['p'] ?? 'logements';

/* ======================= Actions (formulaires envoyés) ======================= */
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // Envoi plus lourd que ce qu'accepte le serveur : PHP vide alors tout le formulaire
    if (!$_POST && (int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 0) {
        message("L'envoi est trop lourd pour le serveur : ajoutez les photos en plusieurs fois.", 'erreur');
        rediriger($_SERVER['REQUEST_URI']);
    }
    verifier_jeton();
    $action = $_POST['action'] ?? '';

    if ($action === 'connexion') {
        if (blocage_restant() > 0) {
            message('Trop de tentatives : réessayez dans ' . ceil(blocage_restant() / 60) . ' min.', 'erreur');
        } elseif (!se_connecter(trim((string) $_POST['utilisateur']), (string) $_POST['mot_de_passe'])) {
            message('Identifiant ou mot de passe incorrect.', 'erreur');
        } else {
            rediriger('index.php?p=pages'); // après connexion : les pages du site
        }
        rediriger('index.php');
    }

    exiger_connexion();

    if ($action === 'deconnexion') {
        $_SESSION = [];
        session_regenerate_id(true);
        rediriger('index.php');
    }

    $c = lire_contenu();

    switch ($action) {
        case 'enregistrer_logement':
            [$c, $slug] = enregistrer_logement($c);
            if ($slug) {
                rediriger('index.php?p=logement&slug=' . urlencode($slug));
            }
            rediriger($_SERVER['REQUEST_URI']);

        case 'monter':
        case 'descendre':
            $i = index_logement($c, (string) $_POST['slug']);
            $j = $i === null ? null : $i + ($action === 'monter' ? -1 : 1);
            if ($j !== null && isset($c['logements'][$j])) {
                [$c['logements'][$i], $c['logements'][$j]] = [$c['logements'][$j], $c['logements'][$i]];
                enregistrer_contenu($c, 'ordre des logements');
            }
            rediriger('index.php#l-' . urlencode((string) $_POST['slug']));

        case 'dupliquer':
            $i = index_logement($c, (string) $_POST['slug']);
            if ($i !== null) {
                $copie = $c['logements'][$i];
                $copie['nom'] .= ' (copie)';
                $copie['enLigne'] = false; // brouillon tant qu'elle n'est pas relue
                $copie['slug'] = slug_libre($c, slugifier($copie['nom']));
                array_splice($c['logements'], $i + 1, 0, [$copie]);
                enregistrer_contenu($c, 'copie de ' . $c['logements'][$i]['nom']);
                message('Copie créée en brouillon : renommez-la, puis cochez « Publié sur le site ».');
                rediriger('index.php?p=logement&slug=' . urlencode($copie['slug']));
            }
            rediriger('index.php');

        case 'supprimer':
            $i = index_logement($c, (string) $_POST['slug']);
            if ($i !== null && count($c['logements']) > 1) {
                $nom = $c['logements'][$i]['nom'];
                array_splice($c['logements'], $i, 1);
                enregistrer_contenu($c, 'suppression de ' . $nom);
                message("« $nom » est supprimé. Une sauvegarde permet de le récupérer.");
            } elseif ($i !== null) {
                message('Le site doit garder au moins un logement.', 'erreur');
            }
            rediriger('index.php');

        case 'enregistrer_site':
            $email = trim((string) $_POST['email']);
            if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
                message("L'adresse e-mail n'est pas valide.", 'erreur');
                rediriger('index.php?p=site');
            }
            foreach (['description', 'telephone', 'ville'] as $k) { // nom et slogan : au crayon, en bas de page
                $c['site'][$k] = trim((string) ($_POST[$k] ?? ''));
            }
            $c['site']['email'] = $email;
            // Logo et faces de la carte : nouvelle image, ou retour à l'origine (case cochée)
            $carte = $c['site']['carte'] ?? [];
            foreach (['logo' => 'Logo', 'recto' => 'Recto de la carte', 'verso' => 'Verso de la carte'] as $k => $libelle) {
                $envoi = $_FILES[$k] ?? ['error' => UPLOAD_ERR_NO_FILE];
                $image = false; // false : inchangée, null : origine
                if ($envoi['error'] !== UPLOAD_ERR_NO_FILE) {
                    try {
                        $image = enregistrer_photo($envoi, $k === 'logo', $k === 'logo' ? LOGO_COTE_MAX : CARTE_COTE_MAX);
                    } catch (RuntimeException $e) {
                        message($libelle . ' non enregistré : ' . $e->getMessage() . '.', 'erreur');
                    }
                } elseif (isset($_POST['origine_' . $k])) {
                    $image = null;
                }
                if ($image === false) {
                    continue;
                }
                if ($k === 'logo') {
                    $c['site']['logo'] = $image;
                } else {
                    $carte[$k] = $image;
                }
            }
            $c['site']['carte'] = array_filter($carte);
            $c['site'] = array_filter($c['site'], fn ($v) => $v !== null && $v !== []); // pas de clé vide pour les images d'origine
            enregistrer_contenu($c, 'infos du site');
            message('Coordonnées enregistrées : les changements sont en ligne.');
            rediriger('index.php?p=site');

        case 'enregistrer_accueil':
            $c['accueil'] = lire_formulaire_accueil($c['accueil'] ?? []);
            enregistrer_contenu($c, 'textes de l accueil');
            message("Textes de l'accueil enregistrés et déjà en ligne.");
            rediriger('index.php?p=accueil');

        case 'restaurer':
            $f = basename((string) $_POST['fichier']);
            if (in_array($f, sauvegardes(), true)) {
                $ancien = json_decode((string) file_get_contents(DOSSIER_SAUVEGARDES . '/' . $f), true);
                if (is_array($ancien) && isset($ancien['site'], $ancien['logements'])) {
                    enregistrer_contenu($ancien, 'avant restauration');
                    message('Version du ' . date_sauvegarde($f) . ' restaurée.');
                }
            }
            rediriger('index.php?p=sauvegardes');
    }
    rediriger('index.php');
}

/* ======================= Téléchargement du contenu ======================= */
if (connecte() && isset($_GET['telecharger'])) {
    $f = $_GET['telecharger'] === 'contenu' ? FICHIER_JSON : DOSSIER_SAUVEGARDES . '/' . basename((string) $_GET['telecharger']);
    if ($f === FICHIER_JSON || in_array(basename($f), sauvegardes(), true)) {
        header('Content-Type: application/json; charset=utf-8');
        header('Content-Disposition: attachment; filename="' . ($f === FICHIER_JSON ? 'contenu-' . date('Y-m-d') . '.json' : basename($f)) . '"');
        readfile($f);
        exit;
    }
}

/* ======================= Fonctions des actions ======================= */
function slug_libre(array $c, string $slug, ?string $sauf = null): string
{
    $slug = $slug ?: 'logement';
    $base = $slug;
    for ($n = 2; index_logement($c, $slug) !== null && $slug !== $sauf; $n++) {
        $slug = "$base-$n";
    }
    return $slug;
}

/** Lit le formulaire d'un logement et l'enregistre. Renvoie [contenu, slug] (slug null en cas d'erreur). */
function enregistrer_logement(array $c): array
{
    $origine = (string) ($_POST['slug_origine'] ?? '');
    $i = $origine === '' ? null : index_logement($c, $origine);
    $l = $i === null ? [] : $c['logements'][$i]; // garde les champs non modifiables ici (travaux, plan…)

    $texte = fn (string $k) => trim((string) ($_POST[$k] ?? ''));
    $entier = fn (string $k) => max(0, (int) ($_POST[$k] ?? 0));

    if ($texte('nom') === '' || $texte('ville') === '') {
        message('Le nom et la ville sont obligatoires.', 'erreur');
        return [$c, null];
    }
    $l['slug'] = slug_libre($c, slugifier($texte('slug') ?: $texte('nom')), $origine ?: null);
    foreach (['nom', 'ville', 'quartier', 'type', 'accroche', 'description'] as $k) {
        $l[$k] = $texte($k);
    }
    foreach (['capacite', 'chambres', 'sallesDeBain', 'surface', 'prixIndicatif'] as $k) {
        $l[$k] = $entier($k);
    }
    $l['enLigne'] = isset($_POST['enLigne']);
    $autresEnLigne = array_filter($c['logements'], fn ($x, $k) => $k !== $i && ($x['enLigne'] ?? true), ARRAY_FILTER_USE_BOTH);
    if (!$l['enLigne'] && !$autresEnLigne) {
        $l['enLigne'] = true;
        message('Ce logement reste publié : le site doit en afficher au moins un.', 'erreur');
    }
    $l['equipements'] = array_values(array_filter(array_map('trim', preg_split('/\R/', $texte('equipements')))));

    // Photos : ordre du formulaire, sans celles retirées, puis les nouvelles
    $retirees = (array) ($_POST['retirer'] ?? []);
    $photos = array_values(array_filter((array) ($_POST['photos'] ?? []), fn ($p) => !in_array($p, $retirees, true) && in_array($p, $l['photos'] ?? [], true)));
    $envois = $_FILES['nouvelles'] ?? null;
    if ($envois && is_array($envois['name'])) {
        foreach ($envois['name'] as $k => $nom) {
            if (($envois['error'][$k] ?? 0) === UPLOAD_ERR_NO_FILE) {
                continue;
            }
            try {
                $photos[] = enregistrer_photo(array_combine(array_keys($envois), array_column($envois, $k)));
            } catch (RuntimeException $e) {
                message('Photo « ' . $nom . ' » non ajoutée : ' . $e->getMessage() . '.', 'erreur');
            }
        }
    }
    $url = $texte('photo_url');
    if ($url !== '') {
        if (preg_match('#^https://[^\s"<>]+$#', $url)) {
            $photos[] = $url;
        } else {
            message("L'adresse de photo doit commencer par https://", 'erreur');
        }
    }
    $l['photos'] = $photos;

    // Accès et alentours : une ligne par élément, ignorée si le titre est vide
    foreach (['acces' => TYPES_ACCES, 'alentours' => TYPES_ALENTOURS] as $liste => $types) {
        $l[$liste] = [];
        foreach ((array) ($_POST[$liste . '_titre'] ?? []) as $k => $titre) {
            if (trim((string) $titre) === '') {
                continue;
            }
            $type = (string) ($_POST[$liste . '_type'][$k] ?? '');
            $l[$liste][] = [
                'type' => isset($types[$type]) ? $type : array_key_first($types),
                'titre' => trim((string) $titre),
                'detail' => trim((string) ($_POST[$liste . '_detail'][$k] ?? '')),
            ] + image_tuile($_POST[$liste . '_image'][$k] ?? '');
        }
    }

    // Position approximative (facultative) : sans elle, la carte n'est pas affichée
    $lat = str_replace(',', '.', $texte('lat'));
    $lng = str_replace(',', '.', $texte('lng'));
    if (is_numeric($lat) && is_numeric($lng) && abs((float) $lat) <= 90 && abs((float) $lng) <= 180) {
        $l['position'] = ['lat' => round((float) $lat, 4), 'lng' => round((float) $lng, 4)];
    } else {
        unset($l['position']);
        if ($lat !== '' || $lng !== '') {
            message('Position ignorée : latitude et longitude doivent être des nombres.', 'erreur');
        }
    }

    if ($i === null) {
        $l += ['travaux' => []];
        $c['logements'][] = $l;
    } else {
        $c['logements'][$i] = $l;
    }
    enregistrer_contenu($c, ($i === null ? 'ajout de ' : '') . $l['nom']);
    message('« ' . $l['nom'] . ' » est enregistré' . ($l['enLigne'] ? ' et déjà en ligne.' : ' en brouillon (non visible sur le site).'));
    return [$c, $l['slug']];
}


function lire_formulaire_accueil(array $a): array
{
    foreach (SECTIONS_ACCUEIL as $section => [, $champs]) {
        foreach ($champs as $k => $_) {
            $a[$section][$k] = trim(str_replace("\r\n", "\n", (string) ($_POST[$section][$k] ?? '')));
        }
    }
    // Services : une ligne par service, ignorée sans titre. Lien : page du site (pages/…), ancre (#…) ou https://
    $a['services']['liste'] = [];
    foreach ((array) ($_POST['service_titre'] ?? []) as $k => $titre) {
        if (trim((string) $titre) === '') {
            continue;
        }
        $service = ['icone' => mb_substr(trim((string) ($_POST['service_icone'][$k] ?? '')), 0, 12), 'titre' => trim((string) $titre), 'texte' => trim((string) ($_POST['service_texte'][$k] ?? ''))] + image_tuile($_POST['service_image'][$k] ?? '');
        $lien = trim((string) ($_POST['service_lien'][$k] ?? ''));
        if ($lien !== '' && preg_match('#^(https://|pages/[\w./?=&-]+$|\#[\w-]+$)#', $lien)) {
            $service['lien'] = $lien;
        } elseif ($lien !== '') {
            message('Lien « ' . $lien . ' » ignoré : il doit commencer par https://, pages/ ou #.', 'erreur');
        }
        $a['services']['liste'][] = $service;
    }
    $a['proprietaires']['points'] = array_values(array_filter(array_map('trim', preg_split('/\R/', (string) ($_POST['proprietaires_points'] ?? '')))));
    $a['proprietaires']['chiffres'] = [];
    foreach ((array) ($_POST['chiffre_valeur'] ?? []) as $k => $v) {
        if (trim((string) $v) !== '') {
            $a['proprietaires']['chiffres'][] = ['valeur' => trim((string) $v), 'texte' => trim((string) ($_POST['chiffre_texte'][$k] ?? ''))];
        }
    }
    return $a;
}

function date_sauvegarde(string $f): string
{
    return preg_match('/^(\d{4})-(\d\d)-(\d\d)_(\d\d)-(\d\d)/', $f, $m) ? "$m[3]/$m[2]/$m[1] à $m[4]:$m[5]" : $f;
}

function raison_sauvegarde(string $f): string
{
    return str_replace('-', ' ', preg_replace('/^[\d_-]{19}_?|\.json$/', '', $f)) ?: '—';
}

/* ======================= Coordonnées : logo et carte de visite ======================= */
/** Champ image : aperçu actuel, « Remplacer… » et, si une image a été envoyée, une case pour revenir à l'origine. */
function choix_image(string $nom, string $titre, string $aide, ?string $envoyee, string $apercu): string
{
    return '<div class="choix-image choix-' . $nom . '"><div class="choix-image-apercu" data-apercu-de="' . $nom . '">' . $apercu . '</div>'
        . '<label>' . h($titre) . ' <small>' . h($aide) . '</small><input type="file" name="' . $nom . '" accept="image/jpeg,image/png,image/webp" data-apercu-image="' . $nom . '"></label>'
        . ($envoyee ? '<label class="choix-image-origine"><input type="checkbox" name="origine_' . $nom . '"> Revenir à ' . ($nom === 'logo' ? 'l\'image' : 'la face') . ' d\'origine</label>' : '')
        . '</div>';
}

/** Aperçu d'une face : l'image envoyée, sinon la carte que le site compose (même contenu que carteVisiteSecours() dans js/main.js). */
function face_carte(array $s, string $face): string
{
    if (!empty($s['carte'][$face])) {
        return '<img src="' . h(apercu($s['carte'][$face])) . '" alt="' . ucfirst($face) . ' actuel">';
    }
    $logo = '<img src="' . h(apercu($s['logo'] ?? 'img/logo.png')) . '" alt="' . h($s['nom']) . '">';
    return '<div class="face face-' . $face . '">' . $logo . ($face === 'recto'
        ? '<span class="face-slogan">' . h($s['slogan']) . '</span>'
        : '<i></i><span>' . h($s['telephone']) . '</span><span>' . h($s['email']) . '</span><span>' . h($s['ville']) . '</span>') . '</div>';
}

/* ======================= Mise en page ======================= */
function haut(string $titre, string $actif = '', bool $large = false): void
{
    $menu = connecte()
        ? '<nav class="menu" aria-label="Administration">'
            . lien_menu('index.php?p=pages', 'Pages du site', $actif === 'pages')
            . lien_menu('index.php', 'Logements', $actif === 'logements')
            . lien_menu('index.php?p=site', 'Coordonnées', $actif === 'site')
            . lien_menu('index.php?p=sauvegardes', 'Sauvegardes', $actif === 'sauvegardes')
            . '<form method="post" class="menu-sortie">' . champ_jeton() . '<button name="action" value="deconnexion">Déconnexion</button></form>'
            . '</nav>'
        : '';
    $msgs = implode('', array_map(fn ($m) => '<p class="message message-' . h($m[0]) . '" role="' . ($m[0] === 'erreur' ? 'alert' : 'status') . '">' . h($m[1]) . '</p>', messages()));
    echo '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
        . '<meta name="robots" content="noindex, nofollow"><title>' . h($titre) . ' — Administration</title>'
        . '<link rel="icon" href="../img/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="admin.css"></head><body>'
        . '<header class="barre"><div class="barre-marque"><a href="index.php" class="logo"><span>◆</span> Maison Clé <small>administration</small></a>'
        . (connecte() ? '<a href="../index.html" class="voir-site" target="_blank" rel="noopener">Voir le site ↗</a>' : '')
        . '</div>' . $menu . '</header>'
        . '<main class="' . ($large ? 'page-large' : 'page') . '">' . $msgs;
}

function lien_menu(string $url, string $texte, bool $actif): string
{
    return '<a href="' . h($url) . '"' . ($actif ? ' aria-current="page"' : '') . '>' . h($texte) . '</a>';
}

function bas(string ...$scripts): void
{
    echo '</main><script src="admin.js"></script>' . implode('', array_map(fn ($s) => '<script src="' . h($s) . '"></script>', $scripts)) . '</body></html>';
}

/** Pages du site modifiables dans l'éditeur visuel : clé => [libellé, adresse depuis admin/]. */
function pages_du_site(array $c): array
{
    $pages = [
        'accueil' => ["Page d'accueil", '../index.html'],
        'logements' => ['Tous les logements', '../pages/logements.html'],
        'services' => ['Services', '../pages/services.html'],
        'travaux' => ['Tous les travaux', '../pages/tous-les-travaux.html'],
        'proprietaires' => ['Propriétaires', '../pages/proprietaires.html'],
        'a-propos' => ['À propos', '../pages/a-propos.html'],
        'contact' => ['Me contacter', '../pages/contact.html'],
        'visibilite' => ['Visibilité', '../pages/visibilite.html'],
    ];
    foreach ($c['logements'] as $l) {
        $pages['logement:' . $l['slug']] = [$l['nom'] . (($l['enLigne'] ?? true) ? '' : ' (brouillon)'), '../pages/logement.html?l=' . rawurlencode($l['slug'])];
    }
    return $pages;
}

/* ======================= Pages ======================= */
if (!connecte()) {
    haut('Connexion');
    if (!identifiants()) {
        echo '<section class="carte connexion"><h1>Administration</h1><p>Aucun compte n\'est encore créé. Le développeur doit lancer, depuis le dossier du projet :</p><pre>php admin/prive/creer-identifiants.php</pre></section>';
    } else {
        $attente = blocage_restant();
        echo '<form method="post" class="carte connexion">' . champ_jeton()
            . '<h1>Connexion</h1>'
            . '<label>Identifiant<input name="utilisateur" autocomplete="username" required autofocus></label>'
            . '<label>Mot de passe<input type="password" name="mot_de_passe" autocomplete="current-password" required></label>'
            . '<button class="btn" name="action" value="connexion"' . ($attente ? ' disabled' : '') . '>Se connecter</button>'
            . ($attente ? '<p class="aide">Trop de tentatives : réessayez dans ' . ceil($attente / 60) . ' min.</p>' : '')
            . '</form>';
    }
    bas();
    exit;
}

$c = lire_contenu();

if ($page === 'logement') {
    $slug = (string) ($_GET['slug'] ?? '');
    $i = $slug === '' ? null : index_logement($c, $slug);
    if ($slug !== '' && $i === null) {
        message('Ce logement n\'existe plus.', 'erreur');
        rediriger('index.php');
    }
    $l = $i === null ? [] : $c['logements'][$i];
    $v = fn (string $k) => h($l[$k] ?? '');
    $nouveau = $i === null;

    haut($nouveau ? 'Nouveau logement' : ($l['nom'] ?? ''), 'logements');
    echo '<p class="fil"><a href="index.php">← Tous les logements</a></p>';
    $enLigne = !$nouveau && ($l['enLigne'] ?? true);
    echo '<div class="titre-page"><h1>' . ($nouveau ? 'Nouveau logement' : h($l['nom'])) . '</h1>'
        . ($enLigne ? '<a class="btn btn-contour" href="../pages/logement.html?l=' . h(urlencode($l['slug'])) . '" target="_blank" rel="noopener">Voir la fiche ↗</a>' : '') . '</div>';

    echo '<form method="post" enctype="multipart/form-data" class="formulaire">' . champ_jeton()
        . '<input type="hidden" name="slug_origine" value="' . $v('slug') . '">';

    echo '<label class="carte publication"><input type="checkbox" name="enLigne" value="1"' . ($enLigne ? ' checked' : '') . '>'
        . '<span><strong>Publié sur le site</strong><small>Décoché : brouillon, visible seulement ici. Pratique pour préparer un logement avant de le montrer.</small></span></label>';

    echo '<fieldset class="carte"><legend>Présentation</legend><div class="grille-2">'
        . '<label>Nom du logement *<input name="nom" value="' . $v('nom') . '" required maxlength="120" data-slug-source></label>'
        . '<label>Type<input name="type" value="' . ($nouveau ? 'Appartement' : $v('type')) . '" maxlength="60" placeholder="Appartement, Maison…"></label>'
        . '<label>Ville *<input name="ville" value="' . $v('ville') . '" required maxlength="80"></label>'
        . '<label>Quartier<input name="quartier" value="' . $v('quartier') . '" maxlength="80"></label>'
        . '</div>'
        . '<label>Accroche <small>une phrase sous le nom</small><input name="accroche" value="' . $v('accroche') . '" maxlength="200"></label>'
        . '<label>Description<textarea name="description" rows="5">' . $v('description') . '</textarea></label>'
        . '<label>Adresse de la page <small>pages/logement.html?l=…  — la changer casse les liens déjà partagés</small><input name="slug" value="' . $v('slug') . '" pattern="[a-z0-9-]*" placeholder="créée à partir du nom" data-slug></label>'
        . '</fieldset>';

    echo '<fieldset class="carte"><legend>Chiffres et prix</legend><div class="grille-5">';
    foreach (['capacite' => 'Voyageurs', 'chambres' => 'Chambres', 'sallesDeBain' => 'Salles de bain', 'surface' => 'Surface (m²)', 'prixIndicatif' => 'Prix / nuit (€)'] as $k => $t) {
        echo '<label>' . $t . '<input type="number" name="' . $k . '" value="' . $v($k) . '" min="0" step="1" inputmode="numeric"></label>';
    }
    echo '</div></fieldset>';

    echo '<fieldset class="carte"><legend>Photos</legend>'
        . '<p class="aide">La première photo est celle de la carte sur l\'accueil. Utilisez les flèches pour changer l\'ordre.</p>'
        . '<ul class="photos" data-photos>';
    foreach ($l['photos'] ?? [] as $p) {
        echo '<li class="photo"><img src="' . h(apercu($p)) . '" alt="" loading="lazy"><input type="hidden" name="photos[]" value="' . h($p) . '">'
            . '<div class="photo-actions"><button type="button" data-deplacer="-1" title="Avancer" aria-label="Avancer">◀</button><button type="button" data-deplacer="1" title="Reculer" aria-label="Reculer">▶</button>'
            . '<label class="photo-retirer"><input type="checkbox" name="retirer[]" value="' . h($p) . '"> Retirer</label></div></li>';
    }
    echo '</ul><div class="grille-2">'
        . '<label>Ajouter des photos <small>JPEG, PNG ou WebP — réduites et nettoyées automatiquement</small><input type="file" name="nouvelles[]" accept="image/jpeg,image/png,image/webp" multiple data-apercu></label>'
        . '<label>…ou l\'adresse d\'une photo en ligne<input type="url" name="photo_url" placeholder="https://…"></label>'
        . '</div><ul class="photos photos-nouvelles" data-apercu-liste></ul></fieldset>';

    echo '<fieldset class="carte"><legend>Équipements</legend>'
        . '<label>Un équipement par ligne<textarea name="equipements" rows="6">' . h(implode("\n", $l['equipements'] ?? [])) . '</textarea></label></fieldset>';

    foreach (['acces' => ['Accès', 'Se rendre au logement', TYPES_ACCES], 'alentours' => ['À proximité', 'Commerces, restaurants, parcs…', TYPES_ALENTOURS]] as $liste => [$titre, $aide, $types]) {
        echo '<fieldset class="carte"><legend>' . $titre . '</legend><p class="aide">' . $aide . ' — une ligne sans titre est ignorée.</p><div class="lignes" data-lignes>';
        foreach (array_merge($l[$liste] ?? [], [['type' => '', 'titre' => '', 'detail' => '']]) as $e) {
            echo '<div class="ligne"><select name="' . $liste . '_type[]" aria-label="Type">';
            foreach ($types as $k => $t) {
                echo '<option value="' . $k . '"' . ($e['type'] === $k ? ' selected' : '') . '>' . $t . '</option>';
            }
            echo '</select><input name="' . $liste . '_titre[]" value="' . h($e['titre']) . '" placeholder="Titre" aria-label="Titre">'
                . '<input name="' . $liste . '_detail[]" value="' . h($e['detail']) . '" placeholder="Détail (ex. 5 min à pied)" aria-label="Détail">'
                . '<input type="hidden" name="' . $liste . '_image[]" value="' . h($e['image'] ?? '') . '">'
                . '<button type="button" class="retirer-ligne" data-retirer-ligne title="Retirer" aria-label="Retirer la ligne">✕</button></div>';
        }
        echo '</div><button type="button" class="btn btn-petit btn-contour" data-ajouter-ligne>+ Ajouter une ligne</button></fieldset>';
    }

    $pos = $l['position'] ?? [];
    echo '<fieldset class="carte"><legend>Carte</legend><p class="aide">Position APPROXIMATIVE du quartier (jamais l\'adresse exacte). Sur openstreetmap.org : clic droit sur le quartier → « Afficher l\'adresse » donne latitude et longitude. Vide : pas de carte.</p><div class="grille-2">'
        . '<label>Latitude<input name="lat" value="' . h($pos['lat'] ?? '') . '" inputmode="decimal" placeholder="48.8566"></label>'
        . '<label>Longitude<input name="lng" value="' . h($pos['lng'] ?? '') . '" inputmode="decimal" placeholder="2.3522"></label></div></fieldset>';

    if (!$nouveau) {
        $nbTravaux = count($l['travaux'] ?? []);
        echo '<p class="aide carte">Travaux (' . $nbTravaux . ') et plan 3D (' . (isset($l['plan']) ? 'oui' : 'non') . ') : gérés par le développeur, ils sont conservés tels quels.</p>';
    }

    echo '<div class="barre-enregistrer"><a href="index.php" class="btn btn-contour">Annuler</a><button class="btn" name="action" value="enregistrer_logement">Enregistrer</button></div></form>';
    bas();
    exit;
}

if ($page === 'site') {
    $s = $c['site'];
    haut('Coordonnées', 'site');
    echo '<h1>Coordonnées</h1><p class="aide">Ces informations se mettent à jour partout sur le site : bas de page, carte de visite et boutons de contact.</p>'
        . '<form method="post" enctype="multipart/form-data" class="formulaire">' . champ_jeton() . '<fieldset class="carte"><legend>Présentation</legend>'
        . choix_image('logo', 'Logo et nom', 'Une seule image avec le symbole et le nom, utilisée dans l\'en-tête, le bas de page et la carte. PNG transparent conseillé, 1200 px de large.', $s['logo'] ?? null,
            '<img src="' . h(apercu($s['logo'] ?? 'img/logo.png')) . '" alt="Logo actuel">')
        . '<p class="aide">Le nom et le slogan écrits en texte (onglet du navigateur, bas de page) se modifient au crayon ✎ en bas de n\'importe quelle page du site.</p>'
        . '<label>Description <small>phrase d\'introduction de l\'accueil</small><textarea name="description" rows="4">' . h($s['description']) . '</textarea></label></fieldset>'
        . '<fieldset class="carte"><legend>Contact</legend><div class="grille-2">'
        . '<label>Téléphone<input name="telephone" value="' . h($s['telephone']) . '" inputmode="tel"></label>'
        . '<label>E-mail<input type="email" name="email" value="' . h($s['email']) . '" required></label>'
        . '<label>Zone<input name="ville" value="' . h($s['ville']) . '"></label></div></fieldset>'
        . '<fieldset class="carte"><legend>Carte</legend><p class="aide">Carte de visite du bas de page. Sans image envoyée, elle se compose toute seule avec le logo et les coordonnées ci-dessus. Format conseillé : 1700 × 1100 px (85 × 55 mm).</p><div class="faces">'
        . choix_image('recto', 'Recto', 'Face visible en premier.', $s['carte']['recto'] ?? null, face_carte($s, 'recto'))
        . choix_image('verso', 'Verso', 'Face visible après retournement.', $s['carte']['verso'] ?? null, face_carte($s, 'verso'))
        . '</div>'
        . '</fieldset><div class="barre-enregistrer"><button class="btn" name="action" value="enregistrer_site">Enregistrer</button></div></form>';
    bas();
    exit;
}

if ($page === 'pages') {
    haut('Pages du site', 'pages');
    echo '<h1>Pages du site</h1><p class="aide">Ouvrez une page : chaque texte modifiable porte un crayon ✎, chaque image une icône « image ». Le pied de page (nom, slogan, ville, téléphone, e-mail) se modifie depuis n\'importe quelle page. Pour ajouter un logement, changer l\'ordre des cartes ou les accès, utilisez « Logements ».</p><ul class="pages">';
    foreach (pages_du_site($c) as $cle => [$libelle]) {
        $l = str_starts_with($cle, 'logement:') ? $c['logements'][index_logement($c, substr($cle, 9))] : null;
        $photo = $l ? ($l['photos'][0] ?? '') : ($c['logements'][0]['photos'][0] ?? '');
        echo '<li><a class="carte page-lien" href="index.php?p=editer&amp;page=' . h(urlencode($cle)) . '">'
            . ($photo ? '<img src="' . h(apercu($photo)) . '" alt="" loading="lazy">' : '<span class="sans-photo">Pas de photo</span>')
            . '<span class="page-tag page-tag-' . ($l ? 'logement' : 'page') . '">' . ($l ? 'Logement' : 'Page') . '</span>'
            . '<span><strong>' . h($libelle) . '</strong></span><span class="page-modifier">Modifier ✎</span></a></li>';
    }
    echo '</ul>';
    bas();
    exit;
}

if ($page === 'editer') {
    $pages = pages_du_site($c);
    $cle = (string) ($_GET['page'] ?? 'accueil');
    $url = ($pages[$cle] ?? $pages['accueil'])[1];
    haut('Éditeur', 'pages', true);
    echo '<div class="editeur" data-editeur data-jeton="' . h(jeton()) . '">'
        . '<div class="editeur-barre"><a href="index.php?p=pages" class="editeur-retour">← Retour</a>'
        . '<label class="editeur-choix"><select id="editeur-page" aria-label="Page à modifier">';
    $groupe = '';
    foreach ($pages as $k => [$libelle, $u]) {
        $g = str_starts_with($k, 'logement:') ? 'Logements' : 'Pages';
        if ($g !== $groupe) { // pages, puis logements
            echo ($groupe ? '</optgroup>' : '') . '<optgroup label="' . $g . '">';
            $groupe = $g;
        }
        echo '<option value="' . h($u) . '"' . ($u === $url ? ' selected' : '') . '>' . h($libelle) . '</option>';
    }
    echo '</optgroup></select></label>'
        . '<label class="editeur-interrupteur"><input type="checkbox" id="editeur-crayons" checked> Activer la modification</label>'
        . '<a id="editeur-ouvrir" href="' . h($url) . '" target="_blank" rel="noopener">Voir la page ↗</a></div>'
        . '<iframe id="editeur-cadre" name="mc-apercu" src="' . h($url) . '" title="Page du site en cours de modification"></iframe>'
        . '<p id="editeur-statut" class="editeur-statut" role="status" aria-live="polite"></p>'
        . '<dialog id="editeur-photo" class="editeur-fenetre"><form method="dialog" class="editeur-fenetre-haut"><h2 data-titre>Modifier cette photo</h2><button aria-label="Fermer">✕</button></form>'
        . '<img src="" alt="Image actuelle"><p class="aide" data-aide>JPEG, PNG ou WebP — la photo est réduite et nettoyée automatiquement.</p>'
        . '<div class="editeur-fenetre-actions"><button type="button" class="btn" data-remplacer>Remplacer…</button><button type="button" class="btn btn-contour" data-ajouter>+ Ajouter une photo</button>'
        . '<button type="button" class="btn btn-contour btn-danger" data-retirer>Retirer</button></div>'
        . '<p class="mc-erreur-fenetre" role="alert"></p><input type="file" accept="image/jpeg,image/png,image/webp" hidden></dialog>'
        . '</div>';
    bas('edition.js');
    exit;
}

if ($page === 'accueil') {
    $a = $c['accueil'] ?? [];
    haut("Textes de l'accueil", 'accueil');
    echo '<div class="titre-page"><h1>Textes de l\'accueil</h1><a class="btn btn-contour" href="../index.html" target="_blank" rel="noopener">Voir l\'accueil ↗</a></div>'
        . '<p class="aide">Mise en forme : **mot** pour écrire en gras ; un retour à la ligne est conservé. Le petit texte au-dessus du grand titre et la phrase d\'introduction viennent des <a href="index.php?p=site">Coordonnées</a> (zone et description).</p>'
        . '<form method="post" class="formulaire">' . champ_jeton();
    foreach (SECTIONS_ACCUEIL as $section => [$titre, $champs]) {
        echo '<fieldset class="carte"><legend>' . h($titre) . '</legend>';
        foreach ($champs as $k => [$libelle, $type]) {
            $nom = $section . '[' . $k . ']';
            $val = h($a[$section][$k] ?? '');
            echo '<label>' . h($libelle) . ($type === 'zone' ? '<textarea name="' . $nom . '" rows="3">' . $val . '</textarea>' : '<input name="' . $nom . '" value="' . $val . '">') . '</label>';
        }
        if ($section === 'services') {
            echo '<p class="aide">Une ligne par service (l’icône choisit le dessin de la tuile : 🔑 clés, 🧺 ménage, 🛠️ travaux, 📈 tarifs, 📸 photos, 💬 messages, 🌐 visibilité ; autre : maison). Lien facultatif : pages/visibilite.html, #contact ou https://… — une ligne sans titre est ignorée.</p><div class="lignes" data-lignes>';
            foreach (array_merge($a['services']['liste'] ?? [], [['icone' => '', 'titre' => '', 'texte' => '']]) as $sv) {
                echo '<div class="ligne ligne-service"><input name="service_icone[]" value="' . h($sv['icone'] ?? '') . '" placeholder="🔑" aria-label="Icône" maxlength="16">'
                    . '<input name="service_titre[]" value="' . h($sv['titre']) . '" placeholder="Titre" aria-label="Titre">'
                    . '<input name="service_texte[]" value="' . h($sv['texte']) . '" placeholder="Texte" aria-label="Texte">'
                    . '<input name="service_lien[]" value="' . h($sv['lien'] ?? '') . '" placeholder="Lien (facultatif)" aria-label="Lien">'
                    . '<input type="hidden" name="service_image[]" value="' . h($sv['image'] ?? '') . '">'
                    . '<button type="button" class="retirer-ligne" data-retirer-ligne aria-label="Retirer la ligne">✕</button></div>';
            }
            echo '</div><button type="button" class="btn btn-petit btn-contour" data-ajouter-ligne>+ Ajouter un service</button>';
        }
        if ($section === 'proprietaires') {
            echo '<label>Points forts <small>un par ligne</small><textarea name="proprietaires_points" rows="4">' . h(implode("\n", $a['proprietaires']['points'] ?? [])) . '</textarea></label>'
                . '<p class="aide">Chiffres clés (valeur + légende) — une ligne sans valeur est ignorée.</p><div class="lignes" data-lignes>';
            foreach (array_merge($a['proprietaires']['chiffres'] ?? [], [['valeur' => '', 'texte' => '']]) as $ch) {
                echo '<div class="ligne ligne-chiffre"><input name="chiffre_valeur[]" value="' . h($ch['valeur']) . '" placeholder="+35 %" aria-label="Valeur">'
                    . '<input name="chiffre_texte[]" value="' . h($ch['texte']) . '" placeholder="Légende" aria-label="Légende">'
                    . '<button type="button" class="retirer-ligne" data-retirer-ligne aria-label="Retirer la ligne">✕</button></div>';
            }
            echo '</div><button type="button" class="btn btn-petit btn-contour" data-ajouter-ligne>+ Ajouter un chiffre</button>';
        }
        echo '</fieldset>';
    }
    echo '<div class="barre-enregistrer"><button class="btn" name="action" value="enregistrer_accueil">Enregistrer</button></div></form>';
    bas();
    exit;
}

if ($page === 'sauvegardes') {
    haut('Sauvegardes', 'sauvegardes');
    echo '<h1>Sauvegardes</h1><p class="aide">Une sauvegarde est faite avant chaque enregistrement (les ' . SAUVEGARDES_GARDEES . ' dernières sont gardées). Restaurer remet le site dans l\'état de cette date.</p>'
        . '<p><a class="btn btn-contour" href="index.php?telecharger=contenu">Télécharger le contenu actuel</a></p><div class="carte"><table class="tableau"><thead><tr><th>Date</th><th>Avant</th><th></th></tr></thead><tbody>';
    foreach (sauvegardes() as $f) {
        echo '<tr><td>' . h(date_sauvegarde($f)) . '</td><td>' . h(raison_sauvegarde($f)) . '</td><td class="actions">'
            . '<a href="index.php?telecharger=' . h(urlencode($f)) . '">Télécharger</a>'
            . '<form method="post" data-confirmer="Restaurer la version du ' . h(date_sauvegarde($f)) . ' ? Le contenu actuel sera lui-même sauvegardé.">' . champ_jeton()
            . '<input type="hidden" name="fichier" value="' . h($f) . '"><button class="btn btn-petit btn-contour" name="action" value="restaurer">Restaurer</button></form></td></tr>';
    }
    echo sauvegardes() ? '' : '<tr><td colspan="3">Aucune sauvegarde pour l\'instant.</td></tr>';
    echo '</tbody></table></div>';
    bas();
    exit;
}

/* ----- Liste des logements (page d'accueil de l'administration) ----- */
haut('Logements', 'logements');
echo '<div class="titre-page"><h1>Logements <small>' . count($c['logements']) . '</small></h1><a class="btn" href="index.php?p=logement">+ Ajouter un logement</a></div>'
    . '<p class="aide">L\'ordre ci-dessous est celui des cartes sur l\'accueil du site. Les brouillons n\'y apparaissent pas.</p><ul class="liste">';
$n = count($c['logements']);
foreach ($c['logements'] as $i => $l) {
    $photo = $l['photos'][0] ?? '';
    $slug = h($l['slug']);
    $bouton = fn (string $action, string $texte, string $attrs = '') => '<form method="post"' . $attrs . '>' . champ_jeton() . '<input type="hidden" name="slug" value="' . $slug . '"><button name="action" value="' . $action . '">' . $texte . '</button></form>';
    echo '<li class="carte element" id="l-' . $slug . '">'
        . ($photo ? '<img src="' . h(apercu($photo)) . '" alt="" loading="lazy">' : '<span class="sans-photo">Pas de photo</span>')
        . '<div class="element-texte"><strong>' . h($l['nom']) . (($l['enLigne'] ?? true) ? '' : ' <em class="badge">Brouillon</em>') . '</strong><span>' . h(implode(' · ', array_filter([$l['ville'] ?? '', $l['quartier'] ?? '']))) . '</span>'
        . '<span>' . (int) ($l['capacite'] ?? 0) . ' voyageurs · ' . (int) ($l['prixIndicatif'] ?? 0) . ' € / nuit · ' . count($l['photos'] ?? []) . ' photo(s)</span></div>'
        . '<div class="element-actions">'
        . '<a class="btn btn-petit" href="index.php?p=logement&amp;slug=' . h(urlencode($l['slug'])) . '">Modifier</a>'
        . ($i > 0 ? $bouton('monter', '↑', ' class="icone" title="Monter"') : '')
        . ($i < $n - 1 ? $bouton('descendre', '↓', ' class="icone" title="Descendre"') : '')
        . $bouton('dupliquer', 'Dupliquer')
        . ($n > 1 ? $bouton('supprimer', 'Supprimer', ' class="danger" data-confirmer="Supprimer « ' . h($l['nom']) . ' » du site ?"') : '')
        . '</div></li>';
}
echo '</ul>';
bas();
