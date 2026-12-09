<?php
declare(strict_types=1);
require __DIR__ . '/_bootstrap.php';

// Charakter-Ablage je Konto.
//
// Bis hierher lagen alle Charaktere ausschliesslich im localStorage des
// jeweiligen Browsers. Wer sich auf einem zweiten Geraet anmeldete, sah
// deshalb eine leere Liste - die Anmeldung sagte nur, WER man ist, und hat
// nie etwas uebertragen. Dieser Endpunkt legt den Datenbestand nun beim
// Konto ab, damit er auf allen Geraeten derselbe ist.
//
// Bewusst weiterhin ohne Datenbank: eine JSON-Datei je Konto mit
// flock()-Sperre reicht fuer diese Datenmengen locker und spart auf einem
// Standard-Hosting-Paket die komplette Datenbank-Einrichtung. Sollte der
// Bestand einmal wirklich gross werden, ist der Umstieg auf MySQL eine reine
// Frage dieses einen Endpunkts - das Frontend merkt davon nichts.
//
// GET  -> { ok, rev, updatedAt, data }        aktuellen Stand holen
// POST -> { rev, data }                       neuen Stand ablegen
//         Antwort { ok, rev, updatedAt }, oder bei veralteter `rev` ein
//         409 mit dem Serverstand, damit der Client zusammenfuehren kann.

const MAX_SYNC_BYTES = 2 * 1024 * 1024;   // 2 MiB je Konto

function sync_file(string $username): string
{
    $dir = __DIR__ . '/data/chars';
    if (!is_dir($dir) && !mkdir($dir, 0770, true) && !is_dir($dir)) {
        fail('Speicher nicht beschreibbar.', 500);
    }
    // Der Dateiname ist ein Hash, kein Benutzername: so kann kein Zeichen aus
    // dem Namen den Pfad verlassen, und wer die Ordnerliste sieht, liest keine
    // Kontonamen mit.
    return $dir . '/' . hash('sha256', username_key($username)) . '.json';
}

// Liest die Ablage einer Person. Fehlt sie, ist das kein Fehler - dann hat
// dieses Konto schlicht noch nichts abgelegt.
function read_store(string $path): array
{
    if (!is_file($path)) {
        return ['rev' => 0, 'updatedAt' => null, 'data' => null];
    }
    $raw = file_get_contents($path);
    $parsed = ($raw === false || trim($raw) === '') ? null : json_decode($raw, true);
    if (!is_array($parsed)) {
        return ['rev' => 0, 'updatedAt' => null, 'data' => null];
    }
    return [
        'rev' => (int) ($parsed['rev'] ?? 0),
        'updatedAt' => $parsed['updatedAt'] ?? null,
        'data' => $parsed['data'] ?? null,
    ];
}

// Belegter Platz der gesamten Charakterablage in Bytes.
function ablage_groesse(string $dir): int
{
    $summe = 0;
    foreach (glob($dir . '/*.json') ?: [] as $datei) {
        $summe += (int) @filesize($datei);
    }
    return $summe;
}

$username = current_user();
if ($username === null) {
    fail('Nicht angemeldet.', 401);
}
$path = sync_file($username);

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET') {
    $store = read_store($path);
    send_json(['ok' => true] + $store);
}

require_post();
// Der Standardrahmen von read_json_body() ist auf Anmeldedaten zugeschnitten
// (8 KiB). Ein Charakterbestand mit Notizen und Zeichnungen ist deutlich
// groesser, deshalb hier der eigene, groessere Rahmen.
$raw = file_get_contents('php://input');
if ($raw === false) {
    fail('Anfrage nicht lesbar.');
}
if (strlen($raw) > MAX_SYNC_BYTES) {
    fail('Zu viele Daten (Grenze: 2 MB je Konto). Bitte alte Zeichnungen oder Notizen entfernen.', 413);
}
$body = json_decode($raw, true);
if (!is_array($body)) {
    fail('Ungueltige Daten.');
}
if (!array_key_exists('data', $body)) {
    fail('Feld "data" fehlt.');
}
$clientRev = (int) ($body['rev'] ?? 0);

// Schreiben unter Sperre: zwei Geraete, die gleichzeitig sichern, duerfen sich
// nicht gegenseitig ueberschreiben. Passt die mitgeschickte Revision nicht
// mehr zur gespeicherten, hat inzwischen jemand anders geschrieben - dann
// bekommt der Client den Serverstand zurueck und fuehrt selbst zusammen.
$dir = dirname($path);
$handle = fopen($path, 'c+');
if ($handle === false) {
    fail('Speicher nicht lesbar.', 500);
}
try {
    if (!flock($handle, LOCK_EX)) {
        fail('Speicher gerade belegt, bitte erneut versuchen.', 503);
    }
    $current = stream_get_contents($handle);
    $parsed = ($current === false || trim($current) === '') ? null : json_decode($current, true);
    $serverRev = is_array($parsed) ? (int) ($parsed['rev'] ?? 0) : 0;

    if ($clientRev !== $serverRev) {
        send_json([
            'ok' => false,
            'error' => 'Stand veraltet.',
            'conflict' => true,
            'rev' => $serverRev,
            'updatedAt' => is_array($parsed) ? ($parsed['updatedAt'] ?? null) : null,
            'data' => is_array($parsed) ? ($parsed['data'] ?? null) : null,
        ], 409);
    }

    // Gesamtgrenze der Ablage: waechst dieser Stand, muss er noch unter
    // CHARS_TOTAL_MAX passen. Kleiner werden darf er immer - sonst kaeme
    // niemand mehr aus einer vollen Ablage heraus.
    $neuGroesse = strlen((string) json_encode($body['data'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)) + 100;
    $altGroesse = $current === false ? 0 : strlen($current);
    if ($neuGroesse > $altGroesse && ablage_groesse(dirname($path)) - $altGroesse + $neuGroesse > CHARS_TOTAL_MAX) {
        fail('Der Speicher des Servers ist voll. Bitte die Seitenbetreiber benachrichtigen.', 507);
    }

    $next = [
        'rev' => $serverRev + 1,
        'updatedAt' => gmdate('c'),
        'data' => $body['data'],
    ];
    $encoded = json_encode($next, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($encoded === false) {
        fail('Daten lassen sich nicht speichern.', 500);
    }
    ftruncate($handle, 0);
    rewind($handle);
    fwrite($handle, $encoded);
    fflush($handle);
    send_json(['ok' => true, 'rev' => $next['rev'], 'updatedAt' => $next['updatedAt']]);
} finally {
    flock($handle, LOCK_UN);
    fclose($handle);
}
