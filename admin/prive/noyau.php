<?php
/*
 * Administration Maison Clé : cœur commun (sécurité, session, lecture et enregistrement du contenu, photos).
 * Ce dossier n'est jamais servi au navigateur (admin/prive/.htaccess).
 */
declare(strict_types=1);

const RACINE = __DIR__ . '/../..';
const DOSSIER_CONTENU = RACINE . '/content';
const FICHIER_JSON = DOSSIER_CONTENU . '/contenu.json';
const FICHIER_JS = DOSSIER_CONTENU . '/contenu.js';
const DOSSIER_SAUVEGARDES = DOSSIER_CONTENU . '/sauvegardes';
const DOSSIER_PHOTOS = RACINE . '/uploads/logements';
const CHEMIN_PHOTOS = 'uploads/logements'; // tel qu'écrit dans contenu.json (depuis la racine du site)
const FICHIER_IDENTIFIANTS = __DIR__ . '/identifiants.php';
const FICHIER_TENTATIVES = __DIR__ . '/tentatives.json';

const SAUVEGARDES_GARDEES = 40;
const TENTATIVES_MAX = 5;            // échecs de connexion autorisés…
const BLOCAGE_SECONDES = 15 * 60;    // …avant un blocage de 15 minutes
const SESSION_INACTIVITE = 2 * 3600; // déconnexion après 2 h sans activité
const PHOTO_TAILLE_MAX = 12 * 1024 * 1024;
const PHOTO_COTE_MAX = 2000;         // px : les photos plus grandes sont réduites
const LOGO_COTE_MAX = 1200;          // px : logo du site, gardé en PNG (transparence conservée)
const CARTE_COTE_MAX = 1700;         // px : recto ou verso de la carte de visite (85 × 55 mm à 500 dpi environ)
const TUILE_COTE_MAX = 900;          // px : image d'une tuile (services, accès, à proximité), affichée en petit

const TYPES_ACCES = ['train' => 'Train', 'metro' => 'Métro', 'bus' => 'Bus', 'voiture' => 'Voiture', 'avion' => 'Avion', 'pied' => 'À pied', 'parking' => 'Parking'];
const TYPES_ALENTOURS = [
    'restaurant' => 'Restaurant', 'cafe' => 'Café', 'marche' => 'Marché', 'commerces' => 'Commerces', 'supermarche' => 'Supermarché',
    'boulangerie' => 'Boulangerie', 'parc' => 'Parc', 'culture' => 'Culture', 'sport' => 'Sport', 'sante' => 'Santé', 'plage' => 'Plage',
];

/* Textes de l'accueil : sections, champs simples (clé => [libellé, type]) */
const SECTIONS_ACCUEIL = [
    'hero' => ['Haut de page', ['titre' => ['Grand titre', 'zone'], 'boutonLogements' => ['Bouton « logements »', 'ligne'], 'boutonProprietaires' => ['Bouton « propriétaires »', 'ligne']]],
    'logements' => ['Nos logements', ['surtitre' => ['Surtitre', 'ligne'], 'titre' => ['Titre', 'ligne'], 'texte' => ['Texte', 'zone'], 'bouton' => ['Bouton', 'ligne']]],
    'transformations' => ['Avant / Après', ['surtitre' => ['Surtitre', 'ligne'], 'titre' => ['Titre', 'ligne'], 'texte' => ['Texte', 'zone'], 'bouton' => ['Bouton', 'ligne']]],
    'services' => ['Services', ['surtitre' => ['Surtitre', 'ligne'], 'titre' => ['Titre', 'ligne'], 'bouton' => ['Bouton', 'ligne']]],
    'proprietaires' => ['Propriétaires', ['surtitre' => ['Surtitre', 'ligne'], 'titre' => ['Titre', 'ligne'], 'texte' => ['Texte', 'zone'], 'bouton' => ['Bouton « estimation »', 'ligne'], 'boutonPage' => ['Bouton « offre propriétaires »', 'ligne']]],
    'visibilite' => ['Visibilité', ['surtitre' => ['Surtitre', 'ligne'], 'titre' => ['Titre', 'ligne'], 'texte' => ['Texte', 'zone'], 'bouton' => ['Bouton', 'ligne']]],
    'contact' => ['Contact', ['surtitre' => ['Surtitre', 'ligne'], 'titre' => ['Titre', 'ligne'], 'texte' => ['Texte', 'zone']]],
];

/* ----- En-têtes de sécurité ----- */
header('X-Frame-Options: DENY');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');
header("Content-Security-Policy: default-src 'self'; img-src 'self' https: data: blob:; style-src 'self'; script-src 'self'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'");
header('Cache-Control: no-store');

/* ----- Session ----- */
$https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
session_name('mc_admin');
session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Strict']);
session_start();
if (isset($_SESSION['vu']) && time() - $_SESSION['vu'] > SESSION_INACTIVITE) {
    $_SESSION = [];
    session_regenerate_id(true);
}
$_SESSION['vu'] = time();

/* ----- Petits outils ----- */
function h(mixed $s): string
{
    return htmlspecialchars((string) $s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function rediriger(string $url): never
{
    header('Location: ' . $url, true, 303);
    exit;
}

function message(string $texte, string $type = 'ok'): void
{
    $_SESSION['messages'][] = [$type, $texte];
}

function messages(): array
{
    $m = $_SESSION['messages'] ?? [];
    unset($_SESSION['messages']);
    return $m;
}

function jeton(): string
{
    return $_SESSION['jeton'] ??= bin2hex(random_bytes(32));
}

function champ_jeton(): string
{
    return '<input type="hidden" name="jeton" value="' . h(jeton()) . '">';
}

/** Toute action (POST) doit porter le jeton de la session : protège contre les formulaires envoyés depuis un autre site. */
function verifier_jeton(): void
{
    if (!hash_equals(jeton(), (string) ($_POST['jeton'] ?? ''))) {
        http_response_code(400);
        exit('Session expirée : rechargez la page et recommencez.');
    }
}

function slugifier(string $s): string
{
    $s = function_exists('transliterator_transliterate')
        ? transliterator_transliterate('Any-Latin; Latin-ASCII; Lower()', $s)
        : strtolower((string) iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $s));
    return trim(preg_replace('/[^a-z0-9]+/', '-', $s), '-');
}

/* ----- Connexion ----- */
function identifiants(): ?array
{
    return is_file(FICHIER_IDENTIFIANTS) ? require FICHIER_IDENTIFIANTS : null;
}

function connecte(): bool
{
    return !empty($_SESSION['utilisateur']);
}

function exiger_connexion(): void
{
    if (!connecte()) {
        rediriger('index.php');
    }
}

function lire_tentatives(): array
{
    $t = is_file(FICHIER_TENTATIVES) ? json_decode((string) file_get_contents(FICHIER_TENTATIVES), true) : [];
    return is_array($t) ? $t : [];
}

/** Renvoie le nombre de secondes de blocage restantes pour cette adresse IP (0 si aucune). */
function blocage_restant(): int
{
    $t = lire_tentatives()[$_SERVER['REMOTE_ADDR'] ?? '?'] ?? null;
    if (!$t || $t['n'] < TENTATIVES_MAX) {
        return 0;
    }
    return max(0, $t['depuis'] + BLOCAGE_SECONDES - time());
}

function noter_tentative(bool $reussie): void
{
    $ip = $_SERVER['REMOTE_ADDR'] ?? '?';
    $toutes = array_filter(lire_tentatives(), fn ($t) => $t['depuis'] + BLOCAGE_SECONDES > time());
    if ($reussie) {
        unset($toutes[$ip]);
    } else {
        $t = $toutes[$ip] ?? ['n' => 0, 'depuis' => time()];
        $toutes[$ip] = ['n' => $t['n'] + 1, 'depuis' => time()];
    }
    file_put_contents(FICHIER_TENTATIVES, json_encode($toutes), LOCK_EX);
}

/** Vérifie identifiant et mot de passe ; le mot de passe est comparé à son empreinte bcrypt (password_verify). */
function se_connecter(string $utilisateur, string $mot_de_passe): bool
{
    $id = identifiants();
    $ok = $id && hash_equals($id['utilisateur'], $utilisateur) && password_verify($mot_de_passe, $id['hash']);
    noter_tentative($ok);
    if ($ok) {
        session_regenerate_id(true);
        $_SESSION['utilisateur'] = $id['utilisateur'];
    }
    return $ok;
}

/* ----- Contenu ----- */
function lire_contenu(): array
{
    $c = json_decode((string) @file_get_contents(FICHIER_JSON), true);
    if (!is_array($c) || !isset($c['site'], $c['logements'])) {
        http_response_code(500);
        exit('content/contenu.json est introuvable ou illisible.');
    }
    return $c;
}

function ecrire_atomique(string $fichier, string $donnees): void
{
    $tmp = $fichier . '.tmp-' . bin2hex(random_bytes(4));
    if (file_put_contents($tmp, $donnees) === false || !rename($tmp, $fichier)) {
        @unlink($tmp);
        throw new RuntimeException("Écriture impossible : $fichier");
    }
}

/**
 * Enregistre le contenu : sauvegarde de la version précédente, puis contenu.json et contenu.js
 * (le fichier lu par les pages du site). Un verrou évite deux enregistrements simultanés.
 */
function enregistrer_contenu(array $c, string $raison): void
{
    $verrou = fopen(DOSSIER_CONTENU . '/.verrou', 'c');
    flock($verrou, LOCK_EX);
    try {
        if (!is_dir(DOSSIER_SAUVEGARDES)) {
            mkdir(DOSSIER_SAUVEGARDES, 0755, true);
        }
        if (is_file(FICHIER_JSON)) {
            $nom = date('Y-m-d_H-i-s') . '_' . slugifier($raison) . '.json';
            copy(FICHIER_JSON, DOSSIER_SAUVEGARDES . '/' . $nom);
            $anciennes = glob(DOSSIER_SAUVEGARDES . '/*.json');
            rsort($anciennes);
            foreach (array_slice($anciennes, SAUVEGARDES_GARDEES) as $f) {
                unlink($f);
            }
        }
        $json = json_encode($c, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
        ecrire_atomique(FICHIER_JSON, $json . "\n");
        ecrire_atomique(FICHIER_JS, "/* Généré à partir de content/contenu.json (administration ou node .github/scripts/contenu.mjs). Ne pas modifier à la main. */\nconst CONTENU = $json;\n");
    } finally {
        flock($verrou, LOCK_UN);
        fclose($verrou);
    }
}

function sauvegardes(): array
{
    $f = glob(DOSSIER_SAUVEGARDES . '/*.json') ?: [];
    rsort($f);
    return array_map('basename', $f);
}

/** Image d'une tuile renvoyée par un formulaire (champ caché) : gardée telle quelle si son adresse est valable. */
function image_tuile(mixed $v): array
{
    $v = trim((string) $v);
    return preg_match('#^uploads/logements/[\w-]+\.(jpg|png)$#', $v) ? ['image' => $v] : [];
}

function index_logement(array $c, string $slug): ?int
{
    foreach ($c['logements'] as $i => $l) {
        if (($l['slug'] ?? '') === $slug) {
            return $i;
        }
    }
    return null;
}

/* ----- Photos ----- */
/**
 * Enregistre une photo envoyée : vérifie que c'est une vraie image, la réduit si besoin et la ré-encode
 * (ce qui retire aussi les métadonnées, dont la position GPS de l'appareil photo).
 * Renvoie son chemin depuis la racine du site, ex. « uploads/logements/a1b2c3.jpg ».
 */
/** Enregistre une image envoyée : photo (JPEG, 2000 px max) ou, avec $logo, logo du site (PNG transparent, 1200 px max). */
function enregistrer_photo(array $f, bool $logo = false, int $coteMax = PHOTO_COTE_MAX): string
{
    if (($f['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK || !is_uploaded_file($f['tmp_name'])) {
        throw new RuntimeException('envoi interrompu ou fichier trop lourd');
    }
    if ($f['size'] > PHOTO_TAILLE_MAX) {
        throw new RuntimeException('fichier trop lourd (12 Mo maximum)');
    }
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']);
    $lecteurs = ['image/jpeg' => 'imagecreatefromjpeg', 'image/png' => 'imagecreatefrompng', 'image/webp' => 'imagecreatefromwebp'];
    if (!isset($lecteurs[$mime]) || !getimagesize($f['tmp_name'])) {
        throw new RuntimeException('format non accepté (JPEG, PNG ou WebP)');
    }
    if (!is_dir(DOSSIER_PHOTOS)) {
        mkdir(DOSSIER_PHOTOS, 0755, true);
    }
    $nom = ($logo ? 'logo-' : '') . date('Ymd') . '-' . bin2hex(random_bytes(6)) . ($logo ? '.png' : '.jpg');
    $img = @$lecteurs[$mime]($f['tmp_name']);
    if (!$img) {
        throw new RuntimeException('image illisible');
    }
    if ($mime === 'image/jpeg' && function_exists('exif_read_data')) {
        $o = @exif_read_data($f['tmp_name'])['Orientation'] ?? 1; // photo prise de côté au téléphone
        $img = match ($o) { 3 => imagerotate($img, 180, 0), 6 => imagerotate($img, -90, 0), 8 => imagerotate($img, 90, 0), default => $img };
    }
    if ($logo && ($rogne = @imagecropauto($img, IMG_CROP_SIDES))) {
        $img = $rogne; // marges vides (transparentes ou unies) retirées : le logo remplit son emplacement
    }
    [$l, $hauteur] = [imagesx($img), imagesy($img)];
    $r = min(1, ($logo ? LOGO_COTE_MAX : $coteMax) / max($l, $hauteur));
    $sortie = imagecreatetruecolor((int) round($l * $r), (int) round($hauteur * $r));
    if ($logo) { // fond transparent conservé
        imagealphablending($sortie, false);
        imagesavealpha($sortie, true);
        imagefill($sortie, 0, 0, imagecolorallocatealpha($sortie, 0, 0, 0, 127));
    } else {
        imagefill($sortie, 0, 0, imagecolorallocate($sortie, 255, 255, 255)); // fond blanc sous les PNG transparents
    }
    imagecopyresampled($sortie, $img, 0, 0, 0, 0, imagesx($sortie), imagesy($sortie), $l, $hauteur);
    if (!$logo) {
        imageinterlace($sortie, true);
    }
    $ok = $logo ? imagepng($sortie, DOSSIER_PHOTOS . '/' . $nom, 9) : imagejpeg($sortie, DOSSIER_PHOTOS . '/' . $nom, 84);
    if (!$ok) {
        throw new RuntimeException("enregistrement impossible sur le serveur");
    }
    return CHEMIN_PHOTOS . '/' . $nom;
}

/** Adresse d'une photo valable depuis admin/ (les chemins de contenu.json partent de la racine du site). */
function apercu(string $p): string
{
    return preg_match('#^https?://#', $p) ? $p : '../' . $p;
}
