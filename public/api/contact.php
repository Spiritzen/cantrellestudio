<?php
/**
 * Cantrelle Studio — endpoint du formulaire de contact (CS-R05B/C).
 *
 * Contrat HTTP
 *   POST /api/contact.php
 *   Content-Type: application/x-www-form-urlencoded (charset UTF-8 optionnel), corps <= 16 Kio.
 *   Champs : name (req, <=100), org (opt, <=120), email (req, <=254), need (req, liste fermee),
 *            message (req, 10..4000), website (honeypot, doit rester vide).
 *   Reponses JSON, toujours Cache-Control: no-store :
 *     200 {"ok":true}                               accepte par le transport mail (PAS une preuve de reception)
 *     400 {"ok":false,"error":"bad_request"}        corps/champs malformes (tableaux, encodage)
 *     403 {"ok":false,"error":"forbidden_origin"}   origine croisee
 *     405 + Allow: POST                             methode
 *     413 {"ok":false,"error":"too_large"}
 *     415 {"ok":false,"error":"unsupported_type"}
 *     422 {"ok":false,"error":"validation","fields":{champ:code}}  / "rejected" (honeypot)
 *     429 + Retry-After                             limite par source ou globale
 *     503 {"ok":false,"error":"unavailable"}        transport ou stockage prive indisponible
 *
 * Aucun secret dans ce fichier. Etat du limiteur : repertoire PRIVE hors DocumentRoot
 * (voir cs_state_dir()). Aucun contenu de message ni adresse email n'est journalise ou stocke.
 *
 * Seams de test : les variables globales $cs_contact_transport / $cs_contact_state_dir /
 * $cs_contact_allowed_origins / $cs_contact_now ne peuvent etre posees que par du code PHP
 * charge cote serveur (auto_prepend_file), jamais par une requete HTTP.
 */

declare(strict_types=1);

const CS_TO = 'contact@cantrelle-studio.com';
// LWS (erreur 542) : l'expediteur doit appartenir au domaine ET differer du destinataire.
// CANDIDAT non prouve tant qu'un envoi reel n'a pas ete recu (CS-R05D).
const CS_FROM = 'mail_php@cantrelle-studio.com';
const CS_FROM_NAME = 'Cantrelle Studio — Formulaire';
const CS_MAX_BODY = 16384;
const CS_NEEDS = ['Application métier / SaaS', 'Site professionnel', 'Développement sur mesure', 'Autre / à préciser'];
const CS_RATE_SOURCE_MAX = 5;      // tentatives (valides ou non) par fenetre
const CS_RATE_SOURCE_WINDOW = 60;  // secondes
const CS_RATE_GLOBAL_MAX = 30;     // envois acceptes par fenetre
const CS_RATE_GLOBAL_WINDOW = 3600;
const CS_MAX_STATE_FILES = 2000;

ini_set('display_errors', '0');
ini_set('log_errors', '0');
error_reporting(0);
umask(0077); // fichiers d'etat 0600, repertoires 0700

function cs_respond(int $status, array $body, array $headers = []): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    foreach ($headers as $h) {
        header($h);
    }
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function cs_fail(int $status, string $error, array $extra = [], array $headers = []): void
{
    cs_respond($status, ['ok' => false, 'error' => $error] + $extra, $headers);
}

/** 503 : cause notee dans le journal PHP prive (code fixe, sans donnee ni chemin), reponse client neutre. */
function cs_unavailable(string $cause): void
{
    error_log('cantrelle-contact 503 ' . $cause);
    cs_fail(503, 'unavailable');
}

function cs_now(): int
{
    global $cs_contact_now;
    return is_int($cs_contact_now ?? null) ? $cs_contact_now : time();
}

function cs_allowed_origins(): array
{
    global $cs_contact_allowed_origins;
    if (is_array($cs_contact_allowed_origins ?? null)) {
        return $cs_contact_allowed_origins;
    }
    return ['https://cantrelle-studio.com'];
}

/**
 * Repertoire prive du limiteur : <dossier "home" frere du dossier web>/cantrelle-private/contact-state.
 * Calcule depuis l'emplacement reel de ce script (<web>/api/), jamais depuis la requete. "home" doit preexister ;
 * seuls les deux sous-dossiers dedies sont crees. null (cause dans $why) -> envoi refuse (503), sans repli.
 */
function cs_state_dir(?string &$why = null): ?string
{
    global $cs_contact_state_dir; // seam de test
    $norm = static fn(string $p): string => rtrim(str_replace(chr(92), '/', $p), '/');
    $inside = static fn(string $p, string $root): bool => str_starts_with($norm($p) . '/', $norm($root) . '/');

    $web = realpath(dirname(__DIR__));
    $docroot = (string) ($_SERVER['DOCUMENT_ROOT'] ?? '');
    $docreal = $docroot === '' ? false : realpath($docroot);
    if ($web === false || ($docreal !== false && $norm($docreal) !== $norm($web))) {
        $why = 'docroot';
        return null;
    }

    $target = is_string($cs_contact_state_dir ?? null)
        ? $cs_contact_state_dir
        : dirname($web) . '/home/cantrelle-private/contact-state';
    $base = dirname($target, 2);
    $parts = [basename(dirname($target)), basename($target)];

    $dir = is_link($base) || !is_dir($base) ? false : realpath($base);
    if ($dir === false) {
        $why = 'base_missing';
        return null;
    }
    if ($inside($dir . '/' . implode('/', $parts), $web)) {
        $why = 'in_webroot'; // verifie AVANT toute creation
        return null;
    }
    foreach ($parts as $part) {
        $dir .= DIRECTORY_SEPARATOR . $part;
        if (is_link($dir)) {
            $why = 'link';
            return null;
        }
        if (!is_dir($dir) && !@mkdir($dir, 0700) && !is_dir($dir)) {
            $why = 'mkdir';
            return null;
        }
        $real = realpath($dir);
        if ($real === false || $norm($real) !== $norm($dir)) {
            $why = 'link'; // redirection du chemin : on ne descend pas plus bas
            return null;
        }
    }
    if (!is_writable($dir)) {
        $why = 'not_writable';
        return null;
    }
    return $dir;
}

function cs_deliver(string $to, string $subject, string $body, string $headers): bool
{
    global $cs_contact_transport;
    if (is_callable($cs_contact_transport ?? null)) {
        return (bool) ($cs_contact_transport)($to, $subject, $body, $headers);
    }
    return @mail($to, $subject, $body, $headers);
}

/**
 * Limiteur atomique (flock sur un fichier verrou unique).
 * Retourne [ok, retryAfter]. Stocke uniquement des horodatages sous une cle HMAC (aucune IP brute, aucun contenu).
 */
function cs_rate_limit(string $dir, string $source): array
{
    $lockPath = $dir . DIRECTORY_SEPARATOR . 'lock';
    $lock = @fopen($lockPath, 'c');
    if ($lock === false || !flock($lock, LOCK_EX)) {
        return [null, 'lock'];
    }
    try {
        $now = cs_now();
        $saltPath = $dir . DIRECTORY_SEPARATOR . 'salt';
        $salt = @file_get_contents($saltPath);
        if (!is_string($salt) || strlen($salt) < 32) {
            $salt = bin2hex(random_bytes(32));
            if (@file_put_contents($saltPath, $salt) === false) {
                return [null, 'write'];
            }
            @chmod($saltPath, 0600);
        }
        $key = substr(hash_hmac('sha256', $source, $salt), 0, 32);
        $srcPath = $dir . DIRECTORY_SEPARATOR . 'src_' . $key . '.json';

        // Purge bornee (au plus 1x / 10 min, 500 fichiers examines).
        $purgeMark = $dir . DIRECTORY_SEPARATOR . 'purge.mark';
        $files = glob($dir . DIRECTORY_SEPARATOR . 'src_*.json') ?: [];
        if (count($files) > CS_MAX_STATE_FILES) {
            return [false, 60]; // surcharge : on refuse plutot que de croitre sans borne
        }
        if (!is_file($purgeMark) || ($now - (int) @filemtime($purgeMark)) > 600) {
            foreach (array_slice($files, 0, 500) as $f) {
                if (($now - (int) @filemtime($f)) > CS_RATE_SOURCE_WINDOW * 2) {
                    @unlink($f);
                }
            }
            @touch($purgeMark, $now);
        }

        $read = static function (string $path, int $window, int $now): array {
            $raw = @file_get_contents($path);
            $arr = is_string($raw) ? json_decode($raw, true) : null;
            if (!is_array($arr)) {
                return [];
            }
            return array_values(array_filter($arr, static fn($t) => is_int($t) && $t > $now - $window && $t <= $now + 5));
        };

        $src = $read($srcPath, CS_RATE_SOURCE_WINDOW, $now);
        if (count($src) >= CS_RATE_SOURCE_MAX) {
            return [false, max(1, CS_RATE_SOURCE_WINDOW - ($now - min($src)))];
        }
        $src[] = $now;
        if (@file_put_contents($srcPath, json_encode(array_slice($src, -CS_RATE_SOURCE_MAX))) === false) {
            return [null, 'write'];
        }

        return [true, 0];
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

/**
 * Reserve atomiquement un envoi dans le plafond global (fenetre glissante). Appele APRES validation, AVANT l'envoi :
 * un echec de transport consomme donc le creneau (choix conservateur). Retourne [ok|null, retryAfter].
 */
function cs_global_reserve(string $dir): array
{
    $lock = @fopen($dir . DIRECTORY_SEPARATOR . 'lock', 'c');
    if ($lock === false || !flock($lock, LOCK_EX)) {
        return [null, 'lock'];
    }
    try {
        $now = cs_now();
        $path = $dir . DIRECTORY_SEPARATOR . 'global.json';
        $raw = @file_get_contents($path);
        $arr = is_string($raw) ? json_decode($raw, true) : [];
        $arr = array_values(array_filter(is_array($arr) ? $arr : [], static fn($t) => is_int($t) && $t > $now - CS_RATE_GLOBAL_WINDOW && $t <= $now + 5));
        if (count($arr) >= CS_RATE_GLOBAL_MAX) {
            return [false, max(1, CS_RATE_GLOBAL_WINDOW - ($now - min($arr)))];
        }
        $arr[] = $now;
        if (@file_put_contents($path, json_encode($arr)) === false) {
            return [null, 'write'];
        }
        return [true, 0];
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

function cs_has_ctl(string $s, bool $allowNewlines): bool
{
    return (bool) preg_match($allowNewlines ? '/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/' : '/[\x00-\x1F\x7F]/', $s);
}

function cs_mb_len(string $s): int
{
    return function_exists('mb_strlen') ? mb_strlen($s, 'UTF-8') : strlen(utf8_decode($s));
}

function cs_encode_header(string $s): string
{
    return '=?UTF-8?B?' . base64_encode($s) . '?=';
}

// ------------------------------------------------------------------ requete
try {
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
        cs_fail(405, 'method_not_allowed', [], ['Allow: POST']);
    }

    $ctype = strtolower(trim((string) ($_SERVER['CONTENT_TYPE'] ?? '')));
    if (!preg_match('#^application/x-www-form-urlencoded(\s*;\s*charset=("?)utf-8\2)?$#', $ctype)) {
        cs_fail(415, 'unsupported_type');
    }

    $declared = $_SERVER['CONTENT_LENGTH'] ?? null;
    if (is_string($declared) && ctype_digit($declared) && (int) $declared > CS_MAX_BODY) {
        cs_fail(413, 'too_large');
    }
    $raw = file_get_contents('php://input', false, null, 0, CS_MAX_BODY + 1);
    if ($raw === false) {
        cs_fail(400, 'bad_request');
    }
    if (strlen($raw) > CS_MAX_BODY) {
        cs_fail(413, 'too_large');
    }

    // Origine : refuser toute origine croisee quand l'information est presente.
    $origin = $_SERVER['HTTP_ORIGIN'] ?? null;
    if (is_string($origin) && $origin !== '') {
        if (!in_array($origin, cs_allowed_origins(), true)) {
            cs_fail(403, 'forbidden_origin');
        }
    } elseif (is_string($ref = $_SERVER['HTTP_REFERER'] ?? null) && $ref !== '') {
        $p = parse_url($ref);
        $refOrigin = isset($p['scheme'], $p['host']) ? $p['scheme'] . '://' . $p['host'] . (isset($p['port']) ? ':' . $p['port'] : '') : '';
        if (!in_array($refOrigin, cs_allowed_origins(), true)) {
            cs_fail(403, 'forbidden_origin');
        }
    }
    $sfs = $_SERVER['HTTP_SEC_FETCH_SITE'] ?? null;
    if (is_string($sfs) && !in_array($sfs, ['same-origin', 'none'], true)) {
        cs_fail(403, 'forbidden_origin');
    }

    // Limiteur : chaque tentative compte (valide ou non). Stockage prive indisponible -> refus (pas de contournement).
    $why = null;
    $dir = cs_state_dir($why);
    if ($dir === null) {
        cs_unavailable('storage:' . $why);
    }
    $source = (string) ($_SERVER['REMOTE_ADDR'] ?? 'unknown'); // jamais X-Forwarded-For
    [$allowed, $retry] = cs_rate_limit($dir, $source);
    if ($allowed === null) {
        cs_unavailable('storage:' . $retry);
    }
    if ($allowed === false) {
        cs_fail(429, 'rate_limited', [], ['Retry-After: ' . $retry]);
    }

    // Parsing strict.
    $data = [];
    parse_str($raw, $data);
    foreach ($data as $v) {
        if (!is_string($v)) {
            cs_fail(400, 'bad_request');
        }
    }
    if (count($data) > 12) {
        cs_fail(400, 'bad_request');
    }
    foreach ($data as $v) {
        if (!preg_match('//u', $v)) {
            cs_fail(400, 'bad_request');
        }
    }

    $get = static fn(string $k): string => $data[$k] ?? '';
    if ($get('website') !== '') {
        cs_fail(422, 'rejected');
    }

    $name = trim($get('name'));
    $org = trim($get('org'));
    $email = trim($get('email'));
    $need = $get('need');
    $message = str_replace(["\r\n", "\r"], "\n", trim($get('message')));

    $errors = [];
    if ($name === '' || cs_mb_len($name) > 100 || cs_has_ctl($name, false)) {
        $errors['name'] = $name === '' ? 'required' : 'invalid';
    }
    if ($org !== '' && (cs_mb_len($org) > 120 || cs_has_ctl($org, false))) {
        $errors['org'] = 'invalid';
    }
    if ($email === '') {
        $errors['email'] = 'required';
    } elseif (strlen($email) > 254 || cs_has_ctl($email, false) || filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
        $errors['email'] = 'invalid';
    }
    if (!in_array($need, CS_NEEDS, true)) {
        $errors['need'] = 'invalid';
    }
    if ($message === '') {
        $errors['message'] = 'required';
    } elseif (cs_mb_len($message) < 10) {
        $errors['message'] = 'too_short';
    } elseif (cs_mb_len($message) > 4000 || cs_has_ctl($message, true)) {
        $errors['message'] = 'invalid';
    }
    if ($errors !== []) {
        cs_fail(422, 'validation', ['fields' => $errors]);
    }

    // Message texte brut, fins de ligne CRLF controlees, aucun HTML interprete.
    $lines = [
        'Nouvelle demande via le formulaire du site cantrelle-studio.com',
        '',
        'Nom : ' . $name,
        'Organisation : ' . ($org !== '' ? $org : '(non renseignée)'),
        'E-mail : ' . $email,
        'Type de besoin : ' . $need,
        '',
        'Message :',
        $message,
    ];
    $bodyText = str_replace("\n", "\r\n", implode("\n", $lines));
    $bodyQp = quoted_printable_encode($bodyText);

    $subject = cs_encode_header('Contact site — ' . $need);
    $headers = implode("\r\n", [
        'From: ' . cs_encode_header(CS_FROM_NAME) . ' <' . CS_FROM . '>',
        'Reply-To: ' . $email,
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: quoted-printable',
        'Date: ' . gmdate('D, d M Y H:i:s', cs_now()) . ' +0000',
        'Message-ID: <' . bin2hex(random_bytes(16)) . '@cantrelle-studio.com>', // genere ici, aucune donnee saisie
    ]);

    [$okGlobal, $retryG] = cs_global_reserve($dir);
    if ($okGlobal === null) {
        cs_unavailable('storage:' . $retryG);
    }
    if ($okGlobal === false) {
        cs_fail(429, 'rate_limited', [], ['Retry-After: ' . $retryG]);
    }

    $sent = false;
    try {
        $sent = cs_deliver(CS_TO, $subject, $bodyQp, $headers);
    } catch (Throwable $e) {
        $sent = false;
    }
    if (!$sent) {
        cs_unavailable('transport');
    }
    cs_respond(200, ['ok' => true]);
} catch (Throwable $e) {
    cs_unavailable('internal');
}
