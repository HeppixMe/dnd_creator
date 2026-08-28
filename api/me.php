<?php
declare(strict_types=1);
require __DIR__ . '/_bootstrap.php';

// Dient dem Frontend zugleich als Erreichbarkeitstest: antwortet dieser
// Endpunkt, laeuft die App auf einem PHP-Hosting und die Anmeldung ist aktiv.
// Antwortet er nicht (file://, reiner Statik-Server, offline), laeuft die App
// ohne Anmeldung rein lokal weiter.
send_json(['ok' => true, 'username' => current_user()]);
