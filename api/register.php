<?php
declare(strict_types=1);
require __DIR__ . '/_bootstrap.php';

require_post();
$body = read_json_body();
$username = normalize_username($body['username'] ?? null);
$password = validate_password($body['password'] ?? null);
$key = username_key($username);

$hash = password_hash($password, PASSWORD_DEFAULT);
if ($hash === false) {
    fail('Konto konnte nicht angelegt werden.', 500);
}

// Erst die Bremse, und zwar in einem eigenen Durchgang: fail() steigt sofort
// aus, und der Speicher wird erst NACH der Funktion zurueckgeschrieben - im
// selben Durchgang gezaehlt, wuerde jeder abgebrochene Versuch ungezaehlt
// bleiben (etwa der auf einen schon vergebenen Namen).
//
// Zwei Toepfe: einer je Absenderadresse und einer fuer alle zusammen. Erst
// beide pruefen, dann beide zaehlen - sonst verbrauchte ein am gemeinsamen
// Topf gescheiterter Versuch trotzdem das Kontingent der Adresse.
$erlaubt = with_users(function (array &$users, bool &$changed): bool {
    rate_aufraeumen($users, $changed);
    $eigen = 'register:' . client_fingerprint();
    $alle = 'register-alle';
    if (rate_rest($users, $eigen, REGISTER_MAX) > 0 || rate_rest($users, $alle, REGISTER_GLOBAL_MAX) > 0) {
        return false;
    }
    rate_zaehlen($users, $changed, $eigen, REGISTER_WINDOW);
    rate_zaehlen($users, $changed, $alle, REGISTER_GLOBAL_WINDOW);
    return true;
});
if (!$erlaubt) {
    fail('Zu viele neue Konten von dieser Verbindung. Bitte später erneut versuchen.', 429);
}

with_users(function (array &$users, bool &$changed) use ($key, $username, $hash): void {
    if (isset($users[$key])) {
        fail('Dieser Benutzername ist schon vergeben.', 409);
    }
    $users[$key] = [
        'username' => $username,
        'hash' => $hash,
        'createdAt' => gmdate('c'),
        'sitzung' => 0,
    ];
    $changed = true;
});

sitzung_binden($username, 0);

log_event('konto-neu', $username);

send_json(['ok' => true, 'username' => $username], 201);
