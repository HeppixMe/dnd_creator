<?php
declare(strict_types=1);
require __DIR__ . '/_bootstrap.php';

require_post();
$body = read_json_body();
$username = normalize_username($body['username'] ?? null);
$password = $body['password'] ?? '';
if (!is_string($password) || $password === '') {
    fail('Passwort fehlt.');
}
$key = username_key($username);

$stored = with_users(function (array &$users, bool &$changed) use ($key, $password): ?array {
    $user = $users[$key] ?? null;

    $warten = anmeldung_gesperrt($users, $key);
    if ($warten > 0) {
        // Erst protokollieren, dann aussteigen: fail() beendet die Anfrage,
        // und ein Versuch gegen ein gesperrtes Konto ist genau der, den man
        // im Protokoll sehen will.
        log_event('gesperrt', is_array($user) ? (string) ($user['username'] ?? $key) : $key);
        fail('Zu viele Fehlversuche. Bitte in ' . minuten($warten) . ' Minuten erneut versuchen.', 429);
    }

    // Auch bei unbekanntem Benutzer denselben Rechenaufwand treiben, damit die
    // Antwortzeit nicht verraet, ob es das Konto ueberhaupt gibt.
    //
    // Frueher stand hier ein fest eingetragener Vergleichs-Hash. Der war
    // schlicht kaputt (63 statt 60 Zeichen, password_get_info() meldet
    // "unknown"), und ein ungueltiger Hash laesst password_verify() sofort
    // aussteigen: gemessen 46 ms fuer ein unbekanntes Konto gegen 184 ms fuer
    // ein bekanntes mit falschem Passwort. Genau der Unterschied, den diese
    // Zeile verhindern sollte. password_hash() mit denselben Vorgaben kostet
    // dasselbe wie ein echtes password_verify() - unabhaengig davon, welchen
    // Kostenfaktor PASSWORD_DEFAULT auf diesem Hosting gerade hat.
    $hash = is_array($user) ? (string) ($user['hash'] ?? '') : '';
    if ($hash !== '') {
        $ok = password_verify($password, $hash);
    } else {
        password_hash($password, PASSWORD_DEFAULT);
        $ok = false;
    }

    if (!$ok) {
        fehlversuch_zaehlen($users, $changed, $key, is_array($user));
        return null;
    }

    fehlversuche_vergessen($users, $changed, $key);
    if (password_needs_rehash($hash, PASSWORD_DEFAULT)) {
        $users[$key]['hash'] = password_hash($password, PASSWORD_DEFAULT);
        $changed = true;
    }
    // Die frueheren Sperrfelder am Konto selbst gibt es nicht mehr - die
    // Bremse liegt jetzt unter RATE_KEY. Alte Eintraege beim Anmelden
    // wegraeumen.
    if (array_key_exists('failed', $users[$key]) || array_key_exists('lockedUntil', $users[$key])) {
        unset($users[$key]['failed'], $users[$key]['lockedUntil']);
        $changed = true;
    }
    return ['username' => (string) $user['username'], 'sitzung' => sitzungs_generation($user)];
});

if ($stored === null) {
    // Bei einem unbekannten Konto steht hier der VERSUCHTE Name - gerade der
    // ist interessant, wenn jemand Namen durchprobiert.
    log_event('fehlschlag', $username);
    fail('Benutzername oder Passwort stimmt nicht.', 401);
}

sitzung_binden($stored['username'], $stored['sitzung']);

log_event('anmeldung', $stored['username']);

send_json(['ok' => true, 'username' => $stored['username']]);
