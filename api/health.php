<?php
// Selbstdiagnose fuer die Einrichtung auf einem Hosting-Paket.
//
// Im Browser aufrufen: https://deine-domain.de/api/health.php
// Ausgabe ist bewusst schlichtes JSON und nennt genau die Punkte, an denen
// die Anmeldung auf einem Shared-Hoster typischerweise scheitert.
//
// Es werden KEINE Benutzerdaten ausgegeben - nur ob die Datei existiert und
// wie viele Konten angelegt sind.

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

$dataDir  = __DIR__ . '/data';
$userFile = $dataDir . '/users.json';

$checks = [];

// 1. Laeuft ueberhaupt PHP, und in welcher Version?
$phpOk = version_compare(PHP_VERSION, '8.0.0', '>=');
$checks['php'] = [
    'ok'      => $phpOk,
    'version' => PHP_VERSION,
    'hinweis' => $phpOk
        ? 'PHP wird ausgefuehrt und ist neu genug.'
        : 'Zu alt. Im STRATO-Kundenlogin unter "Paket verwalten -> PHP-Version" mindestens PHP 8 einstellen.',
];

// 2. Gibt es die noetigen Funktionen? (password_hash fehlt auf sehr alten Setups)
$fnOk = function_exists('password_hash') && function_exists('random_bytes');
$checks['funktionen'] = [
    'ok'      => $fnOk,
    'hinweis' => $fnOk ? 'password_hash und random_bytes vorhanden.' : 'PHP-Installation unvollstaendig.',
];

// 3. Der wichtigste Punkt: kann der Webserver in api/data/ schreiben?
$dirExists = is_dir($dataDir);
if (!$dirExists) {
    @mkdir($dataDir, 0775, true);
    $dirExists = is_dir($dataDir);
}
$canWrite = false;
$writeNote = '';
if (!$dirExists) {
    $writeNote = 'Ordner api/data/ fehlt und kann nicht angelegt werden. Bitte per FTP anlegen.';
} else {
    $probe = $dataDir . '/.schreibtest';
    $canWrite = @file_put_contents($probe, 'test') !== false;
    @unlink($probe);
    $writeNote = $canWrite
        ? 'Schreibzugriff auf api/data/ funktioniert.'
        : 'Kein Schreibzugriff auf api/data/. Per FTP die Rechte des Ordners auf 755 (oder 775) setzen - '
          . 'ohne Schreibrecht kann kein Konto angelegt werden.';
}
$checks['datenordner'] = [
    'ok'      => $canWrite,
    'pfad'    => $dataDir,
    'hinweis' => $writeNote,
];

// 4. Sitzungen - ohne die bleibt niemand angemeldet.
$sessionOk = false;
$sessionNote = '';
if (session_status() === PHP_SESSION_NONE) {
    $sessionOk = @session_start();
}
if ($sessionOk) {
    $_SESSION['health'] = 1;
    $sessionNote = 'Sitzungen funktionieren.';
    session_write_close();
} else {
    $sessionNote = 'session_start() schlaegt fehl. Meist ist das Sitzungsverzeichnis des Pakets nicht beschreibbar.';
}
$checks['sitzungen'] = ['ok' => $sessionOk, 'hinweis' => $sessionNote];

// 5. Bestehende Konten (nur die Anzahl, niemals Namen oder Hashes).
$accounts = null;
if (is_file($userFile)) {
    $raw = @file_get_contents($userFile);
    $decoded = $raw === false ? null : json_decode($raw, true);
    $accounts = is_array($decoded) ? count($decoded) : 0;
}
$checks['konten'] = [
    'ok'      => true,
    'anzahl'  => $accounts,
    'hinweis' => $accounts === null
        ? 'Noch keine Konten angelegt (users.json existiert noch nicht - das ist vor der ersten Registrierung normal).'
        : 'Angelegte Konten: ' . $accounts,
];

// 6. Die Charakterablage der Konten (api/data/chars/). Ohne sie meldet man
// sich zwar an, sieht auf einem zweiten Geraet aber keine Charaktere.
$charDir = $dataDir . '/chars';
$charOk = false;
$charNote = '';
if (!$canWrite) {
    $charNote = 'Kann nicht geprueft werden, solange api/data/ nicht beschreibbar ist.';
} else {
    if (!is_dir($charDir)) {
        @mkdir($charDir, 0775, true);
    }
    if (!is_dir($charDir)) {
        $charNote = 'Ordner api/data/chars/ fehlt und kann nicht angelegt werden.';
    } else {
        $probe = $charDir . '/.schreibtest';
        $charOk = @file_put_contents($probe, 'test') !== false;
        @unlink($probe);
        $charNote = $charOk
            ? 'Charaktere koennen im Konto gespeichert werden (geraeteuebergreifend).'
            : 'Kein Schreibzugriff auf api/data/chars/. Rechte per FTP auf 755 (oder 775) setzen.';
    }
}
$checks['charakterablage'] = [
    'ok'      => $charOk,
    'pfad'    => $charDir,
    'hinweis' => $charNote,
];

$allOk = $phpOk && $fnOk && $canWrite && $sessionOk && $charOk;

echo json_encode([
    'ok'       => $allOk,
    'ergebnis' => $allOk
        ? 'Alles in Ordnung - die Anmeldung sollte funktionieren.'
        : 'Es fehlt noch etwas - siehe die Punkte mit "ok": false.',
    'pruefungen' => $checks,
], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
