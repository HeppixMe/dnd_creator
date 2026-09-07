<?php
// Gemeinsame Grundlage aller API-Endpunkte.
//
// Bewusst ohne Datenbank: gespeichert wird ausschliesslich Benutzername +
// Passwort-Hash, also eine winzige Datenmenge. Eine JSON-Datei mit
// flock()-Sperre kommt damit problemlos zurecht und spart auf einem
// Standard-Hosting-Paket (STRATO) die komplette Datenbank-Einrichtung -
// es gibt keine Zugangsdaten, die man erst eintragen muesste.
//
// Seit api/sync.php liegt zusaetzlich der Charakterbestand je Konto auf dem
// Server (eine JSON-Datei je Konto unter data/chars/) - anders liesse sich
// derselbe Charakter nicht auf einem zweiten Geraet oeffnen. Personenbezogen
// bleibt davon nur der selbstgewaehlte Benutzername; eine E-Mail-Adresse wird
// weiterhin nirgends erhoben.

declare(strict_types=1);

const USER_FILE = __DIR__ . '/data/users.json';
const USERNAME_MIN = 3;
const USERNAME_MAX = 32;
const PASSWORD_MIN = 8;
const PASSWORD_MAX = 200;
// Brute-Force-Bremse: nach zu vielen Fehlversuchen ist das Konto kurz gesperrt.
const MAX_FAILED = 8;
const LOCKOUT_SECONDS = 900;

// Wie viele Konten sich von derselben Adresse in einem Zeitfenster anlegen
// lassen. Anmeldungen sind je Konto gebremst (MAX_FAILED/LOCKOUT_SECONDS),
// das Anlegen war es bis jetzt gar nicht: ein Skript konnte die
// Benutzerdatei in beliebiger Geschwindigkeit vollschreiben.
// Grosszuegig genug, dass ein Haushalt hinter einem gemeinsamen Anschluss
// nicht ausgesperrt wird, eng genug, dass niemand die Datei vollschreibt.
const REGISTER_MAX = 20;
const REGISTER_WINDOW = 3600;

// --- Session -------------------------------------------------------------
function start_session(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'httponly' => true,
        'samesite' => 'Lax',
        'secure' => $https,
    ]);
    session_name('dndsess');
    session_start();
}

// --- Antworten -----------------------------------------------------------
function send_json(array $payload, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function fail(string $message, int $status = 400): void
{
    send_json(['ok' => false, 'error' => $message], $status);
}

// --- Eingaben ------------------------------------------------------------
function require_post(): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
        fail('Nur POST erlaubt.', 405);
    }
    // Schlanker CSRF-Schutz: ein fremdes Formular kann keinen
    // application/json-Body ohne Preflight senden, und wenn ein Origin-Header
    // mitkommt, muss er zum eigenen Host passen.
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin !== '') {
        $host = $_SERVER['HTTP_HOST'] ?? '';
        $originHost = parse_url($origin, PHP_URL_HOST);
        $originPort = parse_url($origin, PHP_URL_PORT);
        if ($originPort) {
            $originHost .= ':' . $originPort;
        }
        if ($originHost === null || strcasecmp((string) $originHost, $host) !== 0) {
            fail('Ungueltige Herkunft.', 403);
        }
    }
}

function read_json_body(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || $raw === '') {
        return [];
    }
    if (strlen($raw) > 8192) {
        fail('Anfrage zu gross.', 413);
    }
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

// Benutzername ist ausdruecklich KEINE E-Mail-Adresse: @ ist nicht erlaubt,
// damit niemand versehentlich seine Mailadresse als Login hinterlegt.
function normalize_username(mixed $value): string
{
    if (!is_string($value)) {
        fail('Benutzername fehlt.');
    }
    $name = trim($value);
    $len = strlen($name);
    if ($len < USERNAME_MIN || $len > USERNAME_MAX) {
        fail('Benutzername muss zwischen ' . USERNAME_MIN . ' und ' . USERNAME_MAX . ' Zeichen lang sein.');
    }
    if (!preg_match('/^[A-Za-z0-9._-]+$/', $name)) {
        fail('Benutzername darf nur Buchstaben, Ziffern, Punkt, Bindestrich und Unterstrich enthalten - keine E-Mail-Adresse.');
    }
    if (str_contains($name, '@')) {
        fail('Bitte einen Benutzernamen waehlen, keine E-Mail-Adresse.');
    }
    return $name;
}

function username_key(string $name): string
{
    // Gross-/Kleinschreibung soll beim Anmelden egal sein, die gewaehlte
    // Schreibweise bleibt aber erhalten.
    return strtolower($name);
}

function validate_password(mixed $value): string
{
    if (!is_string($value)) {
        fail('Passwort fehlt.');
    }
    $len = strlen($value);
    if ($len < PASSWORD_MIN) {
        fail('Passwort muss mindestens ' . PASSWORD_MIN . ' Zeichen lang sein.');
    }
    if ($len > PASSWORD_MAX) {
        fail('Passwort ist zu lang.');
    }
    return $value;
}

// --- Bremse je Absenderadresse -------------------------------------------
// Liegt im selben Speicher wie die Konten, damit es bei einer Datei und einer
// Sperre bleibt. Der Schluessel beginnt mit "#" - Benutzernamen duerfen nur
// Buchstaben, Ziffern, Punkt, Bindestrich und Unterstrich enthalten, eine
// Verwechslung ist also ausgeschlossen.
//
// Gespeichert wird nicht die Adresse selbst, sondern ihr Hash: fuer die
// Bremse genuegt "dieselbe wie vorhin", und in einer Datei, die ohnehin nur
// Kontonamen enthaelt, haben IP-Adressen nichts verloren.
const RATE_KEY = '#bremse';

function client_fingerprint(): string
{
    $ip = (string) ($_SERVER['REMOTE_ADDR'] ?? '');
    return substr(hash('sha256', 'dnd-creator|' . $ip), 0, 32);
}

// Zaehlt den Versuch mit und meldet, ob das Fenster voll ist.
function rate_limit(array &$users, bool &$changed, string $topf, int $max, int $fenster): bool
{
    $now = time();
    $alle = is_array($users[RATE_KEY] ?? null) ? $users[RATE_KEY] : [];
    // Abgelaufene Eintraege wegraeumen, sonst waechst die Datei ewig.
    foreach ($alle as $k => $e) {
        if (!is_array($e) || (int) ($e['bis'] ?? 0) <= $now) {
            unset($alle[$k]);
            $changed = true;
        }
    }
    $key = $topf . ':' . client_fingerprint();
    $eintrag = $alle[$key] ?? ['anzahl' => 0, 'bis' => $now + $fenster];
    if ((int) $eintrag['anzahl'] >= $max) {
        $users[RATE_KEY] = $alle;
        return false;
    }
    $eintrag['anzahl'] = (int) $eintrag['anzahl'] + 1;
    $alle[$key] = $eintrag;
    $users[RATE_KEY] = $alle;
    $changed = true;
    return true;
}

// --- Benutzerspeicher ----------------------------------------------------
// Alle Zugriffe laufen ueber with_users(): die Datei wird einmal gesperrt,
// gelesen, veraendert und (nur wenn noetig) zurueckgeschrieben. Damit koennen
// sich zwei gleichzeitige Registrierungen nicht gegenseitig ueberschreiben.
function with_users(callable $fn): mixed
{
    $dir = dirname(USER_FILE);
    if (!is_dir($dir) && !mkdir($dir, 0770, true) && !is_dir($dir)) {
        fail('Speicher nicht beschreibbar.', 500);
    }
    $handle = fopen(USER_FILE, 'c+');
    if ($handle === false) {
        fail('Speicher nicht lesbar.', 500);
    }
    try {
        if (!flock($handle, LOCK_EX)) {
            fail('Speicher gerade belegt, bitte erneut versuchen.', 503);
        }
        $raw = stream_get_contents($handle);
        $users = ($raw === false || trim($raw) === '') ? [] : json_decode($raw, true);
        if (!is_array($users)) {
            $users = [];
        }
        $changed = false;
        $result = $fn($users, $changed);
        if ($changed) {
            $encoded = json_encode($users, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
            ftruncate($handle, 0);
            rewind($handle);
            fwrite($handle, (string) $encoded);
            fflush($handle);
        }
        return $result;
    } finally {
        flock($handle, LOCK_UN);
        fclose($handle);
    }
}

function current_user(): ?string
{
    start_session();
    $name = $_SESSION['username'] ?? null;
    return is_string($name) && $name !== '' ? $name : null;
}
