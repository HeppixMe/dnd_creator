<?php
// Selbstdiagnose fuer die Einrichtung auf einem Hosting-Paket.
//
// Im Browser aufrufen: https://deine-domain.de/api/health.php
// Ausgabe ist bewusst schlichtes JSON und nennt genau die Punkte, an denen
// die Anmeldung auf einem Shared-Hoster typischerweise scheitert.
//
// Die Seite ist oeffentlich erreichbar und verraet deshalb nichts, was einem
// Angreifer hilft: keine Serverpfade, keine genaue PHP-Version, keine Zahl
// der Konten. Frueher stand all das hier - die Pfade nennen den Aufbau des
// Hosting-Pakets, die Versionsnummer sagt, welche bekannten PHP-Luecken sich
// lohnen. Fuer die Einrichtung genuegt "geht" oder "geht nicht" mit Hinweis.
//
// Sie veraendert auch nichts mehr: kein Anlegen von Ordnern, keine
// Probedateien, keine gespeicherte Sitzung. Jeder Aufruf schrieb vorher
// Dateien auf den Webspace.

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

$dataDir  = __DIR__ . '/data';
$userFile = $dataDir . '/users.json';

$checks = [];

// 1. Laeuft ueberhaupt PHP, und in welcher Version?
$phpOk = version_compare(PHP_VERSION, '8.0.0', '>=');
$checks['php'] = [
    'ok'      => $phpOk,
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
$canWrite = $dirExists && is_writable($dataDir);
if (!$dirExists) {
    $writeNote = 'Ordner api/data/ fehlt. Bitte per FTP anlegen.';
} else {
    $writeNote = $canWrite
        ? 'Schreibzugriff auf api/data/ funktioniert.'
        : 'Kein Schreibzugriff auf api/data/. Per FTP die Rechte des Ordners auf 755 (oder 775) setzen - '
          . 'ohne Schreibrecht kann kein Konto angelegt werden.';
}
$checks['datenordner'] = [
    'ok'      => $canWrite,
    'hinweis' => $writeNote,
];

// 4. Sitzungen - ohne die bleibt niemand angemeldet.
$sessionOk = false;
$sessionNote = '';
if (session_status() === PHP_SESSION_NONE) {
    $sessionOk = @session_start();
}
if ($sessionOk) {
    $sessionNote = 'Sitzungen funktionieren.';
    // Nichts ablegen und die leere Sitzung gleich wieder verwerfen - sonst
    // bliebe nach jedem Aufruf eine Sitzungsdatei auf dem Server liegen.
    session_destroy();
} else {
    $sessionNote = 'session_start() schlaegt fehl. Meist ist das Sitzungsverzeichnis des Pakets nicht beschreibbar.';
}
$checks['sitzungen'] = ['ok' => $sessionOk, 'hinweis' => $sessionNote];

// 5. Ist die Benutzerdatei lesbares JSON? Wie viele Konten es gibt, steht
// hier bewusst nicht mehr.
$usersOk = true;
if (is_file($userFile)) {
    $raw = @file_get_contents($userFile);
    $usersOk = $raw !== false && (trim($raw) === '' || is_array(json_decode($raw, true)));
}
$checks['konten'] = [
    'ok'      => $usersOk,
    'hinweis' => $usersOk
        ? 'Die Benutzerdatei ist in Ordnung (oder entsteht mit der ersten Registrierung).'
        : 'api/data/users.json ist nicht lesbar oder kein gueltiges JSON.',
];

// 6. Die Charakterablage der Konten (api/data/chars/). Ohne sie meldet man
// sich zwar an, sieht auf einem zweiten Geraet aber keine Charaktere.
$charDir = $dataDir . '/chars';
if (!$canWrite) {
    $charOk = false;
    $charNote = 'Kann nicht geprueft werden, solange api/data/ nicht beschreibbar ist.';
} elseif (!is_dir($charDir)) {
    // Legt api/sync.php beim ersten Abgleich selbst an.
    $charOk = true;
    $charNote = 'Ordner api/data/chars/ entsteht beim ersten Abgleich.';
} else {
    $charOk = is_writable($charDir);
    $charNote = $charOk
        ? 'Charaktere koennen im Konto gespeichert werden (geraeteuebergreifend).'
        : 'Kein Schreibzugriff auf api/data/chars/. Rechte per FTP auf 755 (oder 775) setzen.';
}
$checks['charakterablage'] = [
    'ok'      => $charOk,
    'hinweis' => $charNote,
];

$allOk = $phpOk && $fnOk && $canWrite && $sessionOk && $usersOk && $charOk;

echo json_encode([
    'ok'       => $allOk,
    'ergebnis' => $allOk
        ? 'Alles in Ordnung - die Anmeldung sollte funktionieren.'
        : 'Es fehlt noch etwas - siehe die Punkte mit "ok": false.',
    'pruefungen' => $checks,
], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
