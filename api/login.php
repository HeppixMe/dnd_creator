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

$stored = with_users(function (array &$users, bool &$changed) use ($key, $password): ?string {
    $user = $users[$key] ?? null;
    $now = time();

    if (is_array($user) && (int) ($user['lockedUntil'] ?? 0) > $now) {
        $minutes = (int) ceil(((int) $user['lockedUntil'] - $now) / 60);
        // Erst protokollieren, dann aussteigen: fail() beendet die Anfrage,
        // und ein Versuch gegen ein gesperrtes Konto ist genau der, den man
        // in den Analysewerten sehen will.
        log_event('gesperrt', (string) ($user['username'] ?? $key));
        fail('Zu viele Fehlversuche. Bitte in ' . $minutes . ' Minuten erneut versuchen.', 429);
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
        if (is_array($user)) {
            $failed = (int) ($user['failed'] ?? 0) + 1;
            $users[$key]['failed'] = $failed;
            if ($failed >= MAX_FAILED) {
                $users[$key]['failed'] = 0;
                $users[$key]['lockedUntil'] = $now + LOCKOUT_SECONDS;
            }
            $changed = true;
        }
        return null;
    }

    if (password_needs_rehash($hash, PASSWORD_DEFAULT)) {
        $users[$key]['hash'] = password_hash($password, PASSWORD_DEFAULT);
        $changed = true;
    }
    if ((int) ($user['failed'] ?? 0) !== 0 || (int) ($user['lockedUntil'] ?? 0) !== 0) {
        $users[$key]['failed'] = 0;
        $users[$key]['lockedUntil'] = 0;
        $changed = true;
    }
    return (string) $user['username'];
});

if ($stored === null) {
    // Bei einem unbekannten Konto steht hier der VERSUCHTE Name - gerade der
    // ist interessant, wenn jemand Namen durchprobiert.
    log_event('fehlschlag', $username);
    fail('Benutzername oder Passwort stimmt nicht.', 401);
}

start_session();
session_regenerate_id(true);
$_SESSION['username'] = $stored;

log_event('anmeldung', $stored);

send_json(['ok' => true, 'username' => $stored]);
