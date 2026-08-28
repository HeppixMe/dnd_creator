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
        fail('Zu viele Fehlversuche. Bitte in ' . $minutes . ' Minuten erneut versuchen.', 429);
    }

    // Auch bei unbekanntem Benutzer einen Hash pruefen, damit die Antwortzeit
    // nicht verraet, ob es das Konto ueberhaupt gibt.
    $hash = is_array($user) ? (string) ($user['hash'] ?? '') : '';
    $ok = $hash !== ''
        ? password_verify($password, $hash)
        : (password_verify($password, '$2y$10$usesomesillystringforsalt0000000000000000000000000000000') && false);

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
    fail('Benutzername oder Passwort stimmt nicht.', 401);
}

start_session();
session_regenerate_id(true);
$_SESSION['username'] = $stored;

send_json(['ok' => true, 'username' => $stored]);
