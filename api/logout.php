<?php
declare(strict_types=1);
require __DIR__ . '/_bootstrap.php';

require_post();
start_session();
// Noch vor dem Leeren der Sitzung: danach weiss niemand mehr, wer sich
// abgemeldet hat.
$konto = current_user();
if ($konto !== null) {
    log_event('abmeldung', $konto);
}
$_SESSION = [];
if (ini_get('session.use_cookies')) {
    $params = session_get_cookie_params();
    setcookie(session_name(), '', [
        'expires' => time() - 42000,
        'path' => $params['path'],
        'httponly' => true,
        'samesite' => 'Lax',
        'secure' => $params['secure'],
    ]);
}
session_destroy();

send_json(['ok' => true]);
