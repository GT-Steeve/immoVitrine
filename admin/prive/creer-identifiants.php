<?php
/*
 * Crée (ou remplace) le compte de l'administration. À lancer en ligne de commande, jamais depuis le navigateur :
 *   php admin/prive/creer-identifiants.php
 * Le mot de passe n'est jamais stocké en clair : seule son empreinte (hachage bcrypt, coût 12) est enregistrée
 * dans admin/prive/identifiants.php, fichier à ne pas versionner. La connexion la vérifie avec password_verify().
 */
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

// Hachage du mot de passe : bcrypt (« $2y$ »), coût 12 (2^12 tours). Irréversible, salé automatiquement.
// Choisi pour être reconnu par toutes les versions de PHP (Argon2id dépend des options de compilation de l'hébergeur).
const HACHAGE_ALGO = PASSWORD_BCRYPT;
const HACHAGE_OPTIONS = ['cost' => 12];

// Règles du mot de passe
const LONGUEUR_MIN = 8;
const SPECIAUX = '!@#$%^&*()-_=+[]{};:,.?/~|<>';

/** Renvoie la liste des règles non respectées (vide si le mot de passe est valable). */
function regles_manquantes(string $mdp): array
{
    $manque = [];
    if (mb_strlen($mdp) < LONGUEUR_MIN) {
        $manque[] = LONGUEUR_MIN . ' caractères minimum (' . mb_strlen($mdp) . ' saisis)';
    }
    if (!preg_match('/[a-z]/', $mdp)) {
        $manque[] = '1 minuscule minimum';
    }
    if (!preg_match('/[A-Z]/', $mdp)) {
        $manque[] = '1 majuscule minimum';
    }
    if (!preg_match('/[0-9]/', $mdp)) {
        $manque[] = '1 chiffre minimum';
    }
    if (strpbrk($mdp, SPECIAUX) === false) {
        $manque[] = '1 caractère spécial minimum';
    }
    $interdits = array_unique(array_filter(mb_str_split($mdp), fn ($c) => !preg_match('/^[a-zA-Z0-9]$/', $c) && !str_contains(SPECIAUX, $c)));
    if ($interdits) {
        $manque[] = 'caractères non autorisés : ' . implode(' ', array_map(fn ($c) => $c === ' ' ? '(espace)' : $c, $interdits));
    }
    return $manque;
}

$lire = function (string $question, bool $cache = false): string {
    echo $question;
    if ($cache && DIRECTORY_SEPARATOR === '/') {
        system('stty -echo');
        $r = rtrim((string) fgets(STDIN), "\r\n");
        system('stty echo');
        echo "\n";
        return $r;
    }
    return rtrim((string) fgets(STDIN), "\r\n");
};

$specialAffiche = implode(' ', str_split(SPECIAUX));
echo "Règles du mot de passe :\n"
    . '  - ' . LONGUEUR_MIN . " caractères minimum\n"
    . "  - 1 minuscule, 1 majuscule et 1 chiffre minimum\n"
    . "  - 1 caractère spécial minimum, parmi : $specialAffiche\n"
    . "  - refusés : les lettres accentuées (é, è, à, ç, ù…) et les espaces\n\n";

do {
    $utilisateur = trim($lire('Identifiant : '));
} while ($utilisateur === '' && print("L'identifiant ne peut pas être vide.\n"));

for ($essai = 1; ; $essai++) {
    $mdp = $lire('Mot de passe : ', true);
    $manque = regles_manquantes($mdp);
    if ($manque) {
        echo "Mot de passe refusé :\n  - " . implode("\n  - ", $manque) . "\nCaractères spéciaux autorisés : $specialAffiche\n\n";
    } elseif ($lire('Confirmer le mot de passe : ', true) !== $mdp) {
        echo "La confirmation est différente du mot de passe.\n\n";
    } else {
        break;
    }
    if ($essai >= 5) {
        fwrite(STDERR, "Trop d'essais : rien n'est enregistré. Relancez la commande.\n");
        exit(1);
    }
}

$fichier = __DIR__ . '/identifiants.php';
$hash = password_hash($mdp, HACHAGE_ALGO, HACHAGE_OPTIONS);
$info = password_get_info($hash);
$code = "<?php\n// Généré par creer-identifiants.php — ne pas versionner.\n// Hachage : {$info['algoName']}, coût {$info['options']['cost']}.\nreturn " . var_export(['utilisateur' => $utilisateur, 'hash' => $hash], true) . ";\n";
file_put_contents($fichier, $code);
@chmod($fichier, 0600);
echo "Compte « $utilisateur » enregistré dans admin/prive/identifiants.php (mot de passe haché en {$info['algoName']}, coût {$info['options']['cost']}).\n";
