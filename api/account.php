<?php
// Konto aendern: Passwort oder Benutzername.
//
// Bewusst zwei getrennte Vorgaenge in einer Datei, weil beide dasselbe
// verlangen: das AKTUELLE Passwort. Wer den Rechner unbeaufsichtigt laesst,
// soll nicht erleben, dass jemand mit der offenen Sitzung eben das Passwort
// austauscht und ihn damit aussperrt.
declare(strict_types=1);
require __DIR__ . '/_bootstrap.php';

require_post();
$aktuell = current_user();
if ($aktuell === null) {
    fail('Nicht angemeldet.', 401);
}

$body = read_json_body();
$aktion = is_string($body['action'] ?? null) ? $body['action'] : '';
$altesPasswort = $body['currentPassword'] ?? '';
if (!is_string($altesPasswort) || $altesPasswort === '') {
    fail('Bitte dein aktuelles Passwort eingeben.');
}

$key = username_key($aktuell);

// Erst pruefen, ob das aktuelle Passwort stimmt - fuer beide Vorgaenge gleich.
$passt = with_users(function (array &$users, bool &$changed) use ($key, $altesPasswort): bool {
    $user = $users[$key] ?? null;
    if (!is_array($user)) {
        return false;
    }
    return password_verify($altesPasswort, (string) ($user['hash'] ?? ''));
});
if (!$passt) {
    fail('Das aktuelle Passwort stimmt nicht.', 403);
}

if ($aktion === 'password') {
    $neu = validate_password($body['newPassword'] ?? null);
    if ($neu === $altesPasswort) {
        fail('Das neue Passwort ist dasselbe wie das alte.');
    }
    $hash = password_hash($neu, PASSWORD_DEFAULT);
    if ($hash === false) {
        fail('Passwort konnte nicht gesetzt werden.', 500);
    }
    with_users(function (array &$users, bool &$changed) use ($key, $hash): void {
        $users[$key]['hash'] = $hash;
        $users[$key]['failed'] = 0;
        $users[$key]['lockedUntil'] = 0;
        $changed = true;
    });
    // Sitzungskennung wechseln: ein mitgelesenes altes Cookie soll nach einem
    // Passwortwechsel nicht weitergelten.
    start_session();
    session_regenerate_id(true);
    $_SESSION['username'] = $aktuell;
    send_json(['ok' => true, 'username' => $aktuell]);
}

if ($aktion === 'username') {
    $neu = normalize_username($body['newUsername'] ?? null);
    $neuKey = username_key($neu);

    // Nur die Schreibweise aendern (Anna -> anna) ist erlaubt und braucht
    // keinen Umzug der Charakterdatei - deren Name haengt am Kleinbuchstaben-
    // Schluessel, der dabei gleich bleibt.
    $nurSchreibweise = $neuKey === $key;

    with_users(function (array &$users, bool &$changed) use ($key, $neuKey, $neu, $nurSchreibweise): void {
        if (!$nurSchreibweise && isset($users[$neuKey])) {
            fail('Dieser Benutzername ist schon vergeben.', 409);
        }
        $eintrag = $users[$key];
        $eintrag['username'] = $neu;
        if ($nurSchreibweise) {
            $users[$key] = $eintrag;
        } else {
            unset($users[$key]);
            $users[$neuKey] = $eintrag;
        }
        $changed = true;
    });

    // Die Charaktere liegen unter einem Hash des Kontonamens (siehe
    // api/sync.php). Aendert sich der Name, muss die Datei mitwandern - sonst
    // stuende man nach dem Umbenennen vor einem leeren Bestand.
    //
    // Frueher stand hier ein stummgeschaltetes @rename(), dessen Ergebnis
    // niemand ansah. Scheiterte der Umzug (Rechte, Platte voll), meldete der
    // Endpunkt trotzdem Erfolg und die Oberflaeche schrieb "Deine Charaktere
    // sind mitgewandert" - waehrend sie in Wahrheit unter dem alten Hash
    // liegen blieben und damit unerreichbar waren. Schlaegt der Umzug fehl,
    // wird die Umbenennung deshalb zurueckgenommen: lieber der alte Name als
    // ein Konto ohne seine Charaktere.
    if (!$nurSchreibweise) {
        $dir = __DIR__ . '/data/chars';
        $altPfad = $dir . '/' . hash('sha256', $key) . '.json';
        $neuPfad = $dir . '/' . hash('sha256', $neuKey) . '.json';
        if (is_file($altPfad) && !@rename($altPfad, $neuPfad)) {
            with_users(function (array &$users, bool &$changed) use ($key, $neuKey, $aktuell): void {
                if (!isset($users[$neuKey])) {
                    return;
                }
                $eintrag = $users[$neuKey];
                $eintrag['username'] = $aktuell;
                unset($users[$neuKey]);
                $users[$key] = $eintrag;
                $changed = true;
            });
            fail('Die Charaktere liessen sich nicht mit umziehen. Der Benutzername wurde deshalb nicht geaendert. '
                . 'Bitte die Schreibrechte auf api/data/chars/ pruefen.', 500);
        }
    }

    start_session();
    session_regenerate_id(true);
    $_SESSION['username'] = $neu;
    send_json(['ok' => true, 'username' => $neu]);
}

fail('Unbekannter Vorgang.');
