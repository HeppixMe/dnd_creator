// Härtung des Backends.
//
//  - health.php verrät keine Pfade, keine PHP-Version, keine Kontenzahl und
//    schreibt nichts auf den Server
//  - die Anmeldebremse sperrt ein Konto nur für die Adresse, von der die
//    Fehlversuche kommen - ein Fremder kann es nicht mehr für alle aussperren
//  - Password-Spraying über viele Konten wird je Adresse gebremst
//  - die Abfrage des aktuellen Passworts in den Einstellungen ist gebremst
//  - ein Passwortwechsel beendet alle anderen Sitzungen des Kontos
//  - die Charakterablage hat eine Gesamtgrenze
import { PHP_BASE, BROWSER, REPO } from "../helfer/umgebung.mjs";
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const DATA = path.join(REPO, "api", "data");
const USER_FILE = path.join(DATA, "users.json");

// Die Bremse liegt in users.json unter "#bremse". Diese Suite verbraucht sie
// absichtlich; danach wird sie zurückgesetzt, damit nachfolgende Konto-Suiten
// nicht dagegen laufen.
function bremseZuruecksetzen() {
  if (!fs.existsSync(USER_FILE)) return;
  try {
    const users = JSON.parse(fs.readFileSync(USER_FILE, "utf8"));
    if (users && typeof users === "object" && users["#bremse"]) {
      delete users["#bremse"];
      fs.writeFileSync(USER_FILE, JSON.stringify(users, null, 2));
    }
  } catch { /* leer oder kaputt: dann gibt es keinen Zähler */ }
}

// Die Bremse selbst ohne Server prüfen: die Funktionen aus _bootstrap.php in
// der PHP-Kommandozeile, mit wechselnder Absenderadresse. Über den Testserver
// kämen alle Anfragen von 127.0.0.1 - zwei Adressen lassen sich dort nicht
// darstellen.
function php(code) {
  const kopf = `require ${JSON.stringify(path.join(REPO, "api", "_bootstrap.php"))};\n`
    + "function adresse(string $ip): void { $_SERVER['REMOTE_ADDR'] = $ip; }\n";
  return execFileSync("php", ["-r", kopf + code], { encoding: "utf8" }).trim();
}

const b = await chromium.launch(BROWSER);
const errs = [];
const step = async (l, fn) => { try { await fn(); console.log("  ok   " + l); }
  catch (e) { console.log("  FAIL " + l + " :: " + String(e.message).split("\n").slice(0, 3).join(" | ")); errs.push(l); } };

// Endpunkte aus der Seite heraus rufen, damit Herkunft und Cookies stimmen.
const ruf = (page, pfad, body) => page.evaluate(async ({ u, b: bd }) => {
  const res = await fetch(u, {
    method: bd === undefined ? "GET" : "POST",
    headers: bd === undefined ? {} : { "Content-Type": "application/json" },
    body: bd === undefined ? undefined : JSON.stringify(bd),
    credentials: "same-origin", cache: "no-store",
  });
  let d = null;
  try { d = await res.json(); } catch { d = null; }
  return { status: res.status, data: d };
}, { u: PHP_BASE + pfad, b: body });

const neueSeite = async () => {
  const ctx = await b.newContext();
  const p = await ctx.newPage();
  // Irgendeine Seite des Servers genügt als Herkunft; die App selbst wird
  // hier nicht gebraucht.
  await p.goto(PHP_BASE + "/manifest.webmanifest");
  return p;
};

const stempel = Date.now().toString(36).slice(-6);
const PW = "geheim12345";
bremseZuruecksetzen();

// --- health.php --------------------------------------------------------
await step("health.php nennt keine Pfade, keine PHP-Version und keine Kontenzahl", async () => {
  const p = await neueSeite();
  const vorher = fs.existsSync(DATA) ? fs.readdirSync(DATA).sort().join(",") : "";
  const r = await ruf(p, "/api/health.php");
  if (r.status !== 200 || !r.data) throw new Error("Status " + r.status);
  const text = JSON.stringify(r.data);
  if (text.includes(REPO)) throw new Error("Serverpfad in der Ausgabe");
  if (/"pfad"|"version"|"anzahl"/.test(text)) throw new Error("verratene Felder: " + text);
  if (!r.data.pruefungen?.datenordner || !("ok" in r.data.pruefungen.datenordner)) throw new Error("Prüfungen fehlen: " + text);
  const nachher = fs.existsSync(DATA) ? fs.readdirSync(DATA).sort().join(",") : "";
  if (vorher !== nachher) throw new Error(`hat im Datenordner geschrieben: ${vorher} -> ${nachher}`);
  await p.context().close();
});

// --- Anmeldebremse (ohne Server) ----------------------------------------
await step("Fehlversuche sperren ein Konto nur für die Adresse, von der sie kommen", async () => {
  const aus = php(`
    $u = []; $c = false;
    adresse('198.51.100.1');
    for ($i = 0; $i < MAX_FAILED; $i++) fehlversuch_zaehlen($u, $c, 'anna', true);
    $a = anmeldung_gesperrt($u, 'anna');
    adresse('198.51.100.2');
    $b = anmeldung_gesperrt($u, 'anna');
    echo ($a > 0 ? 'A-gesperrt' : 'A-frei') . ' ' . ($b > 0 ? 'B-gesperrt' : 'B-frei');
  `);
  if (aus !== "A-gesperrt B-frei") throw new Error(aus);
});

await step("vor der Grenze ist noch nichts gesperrt", async () => {
  const aus = php(`
    $u = []; $c = false; adresse('198.51.100.1');
    for ($i = 0; $i < MAX_FAILED - 1; $i++) fehlversuch_zaehlen($u, $c, 'anna', true);
    echo anmeldung_gesperrt($u, 'anna') > 0 ? 'gesperrt' : 'frei';
  `);
  if (aus !== "frei") throw new Error(aus);
});

await step("Password-Spraying über viele Konten wird je Adresse gebremst", async () => {
  const aus = php(`
    $u = []; $c = false; adresse('198.51.100.7');
    for ($i = 0; $i < LOGIN_IP_MAX; $i++) fehlversuch_zaehlen($u, $c, 'konto' . $i, $i % 2 === 0);
    $selbe = anmeldung_gesperrt($u, 'ganzneu') > 0;
    adresse('198.51.100.8');
    $andere = anmeldung_gesperrt($u, 'ganzneu') > 0;
    echo ($selbe ? 'selbe-gesperrt' : 'selbe-frei') . ' ' . ($andere ? 'andere-gesperrt' : 'andere-frei');
  `);
  if (aus !== "selbe-gesperrt andere-frei") throw new Error(aus);
});

await step("ein auf viele Adressen verteilter Angriff sperrt das Konto trotzdem", async () => {
  const aus = php(`
    $u = []; $c = false;
    for ($i = 0; $i < ACCOUNT_FAILED_MAX; $i++) { adresse('10.0.' . intdiv($i, 250) . '.' . ($i % 250)); fehlversuch_zaehlen($u, $c, 'anna', true); }
    adresse('203.0.113.99');
    echo anmeldung_gesperrt($u, 'anna') > 0 ? 'gesperrt' : 'frei';
  `);
  if (aus !== "gesperrt") throw new Error(aus);
});

await step("unbekannte Namen legen keine Kontozähler an", async () => {
  const aus = php(`
    $u = []; $c = false; adresse('198.51.100.9');
    fehlversuch_zaehlen($u, $c, 'gibtsnicht', false);
    echo count($u[RATE_KEY]);
  `);
  if (aus !== "1") throw new Error("Einträge: " + aus);
});

// --- Anmeldebremse über den Server --------------------------------------
await step("ein gesperrtes Konto meldet sich nach Ablauf wieder an (alte Sperrfelder stören nicht)", async () => {
  const p = await neueSeite();
  const name = "alt" + stempel;
  const r = await ruf(p, "/api/register.php", { username: name, password: PW });
  if (r.status !== 201) throw new Error("Anlegen: " + r.status + " " + JSON.stringify(r.data));
  // Ein Konto aus der Zeit vor dieser Änderung: mit den früheren Feldern.
  const users = JSON.parse(fs.readFileSync(USER_FILE, "utf8"));
  users[name.toLowerCase()].failed = 3;
  users[name.toLowerCase()].lockedUntil = 0;
  delete users[name.toLowerCase()].sitzung;
  fs.writeFileSync(USER_FILE, JSON.stringify(users, null, 2));
  const l = await ruf(p, "/api/login.php", { username: name, password: PW });
  if (l.status !== 200) throw new Error("Anmeldung: " + l.status);
  const nachher = JSON.parse(fs.readFileSync(USER_FILE, "utf8"))[name.toLowerCase()];
  if ("failed" in nachher || "lockedUntil" in nachher) throw new Error("alte Felder nicht aufgeräumt");
  const me = await ruf(p, "/api/me.php");
  if (me.data?.username !== name) throw new Error("Sitzung gilt nicht: " + JSON.stringify(me.data));
  await p.context().close();
});

// --- Aktuelles Passwort in den Einstellungen ----------------------------
await step("das aktuelle Passwort lässt sich nicht beliebig durchprobieren", async () => {
  bremseZuruecksetzen();
  const p = await neueSeite();
  const name = "probe" + stempel;
  const r = await ruf(p, "/api/register.php", { username: name, password: PW });
  if (r.status !== 201) throw new Error("Anlegen: " + r.status + " " + JSON.stringify(r.data));
  for (let i = 0; i < 8; i++) {
    const f = await ruf(p, "/api/account.php", { action: "password", currentPassword: "falsch" + i + "xx", newPassword: "nochgeheimer99" });
    if (f.status !== 403) throw new Error(`Versuch ${i + 1}: ${f.status}`);
  }
  // Jetzt ist Schluss - auch mit dem richtigen Passwort.
  const g = await ruf(p, "/api/account.php", { action: "password", currentPassword: PW, newPassword: "nochgeheimer99" });
  if (g.status !== 429) throw new Error("nicht gebremst: " + g.status);
  await p.context().close();
  bremseZuruecksetzen();
});

// --- Passwortwechsel beendet andere Sitzungen ---------------------------
await step("ein Passwortwechsel meldet die anderen Geräte ab, das eigene nicht", async () => {
  const a = await neueSeite();
  const c = await neueSeite();
  const name = "zwei" + stempel;
  const r = await ruf(a, "/api/register.php", { username: name, password: PW });
  if (r.status !== 201) throw new Error("Anlegen: " + r.status);
  const l = await ruf(c, "/api/login.php", { username: name, password: PW });
  if (l.status !== 200) throw new Error("zweites Gerät: " + l.status);
  if ((await ruf(c, "/api/me.php")).data?.username !== name) throw new Error("zweites Gerät nicht angemeldet");

  const w = await ruf(a, "/api/account.php", { action: "password", currentPassword: PW, newPassword: "nochgeheimer99" });
  if (w.status !== 200) throw new Error("Wechsel: " + w.status + " " + JSON.stringify(w.data));

  const meA = await ruf(a, "/api/me.php");
  if (meA.data?.username !== name) throw new Error("eigene Sitzung verloren: " + JSON.stringify(meA.data));
  const meC = await ruf(c, "/api/me.php");
  if (meC.data?.username !== null) throw new Error("anderes Gerät noch angemeldet: " + JSON.stringify(meC.data));
  const s = await ruf(c, "/api/sync.php");
  if (s.status !== 401) throw new Error("Abgleich vom anderen Gerät: " + s.status);

  // Mit dem neuen Passwort kommt das andere Gerät wieder hinein.
  const l2 = await ruf(c, "/api/login.php", { username: name, password: "nochgeheimer99" });
  if (l2.status !== 200) throw new Error("Neuanmeldung: " + l2.status);
  await a.context().close(); await c.context().close();
});

// --- Gesamtgrenze der Charakterablage -----------------------------------
await step("ist die Ablage voll, wächst kein Stand mehr - kleiner werden geht", async () => {
  const p = await neueSeite();
  const name = "voll" + stempel;
  const r = await ruf(p, "/api/register.php", { username: name, password: PW });
  if (r.status !== 201) throw new Error("Anlegen: " + r.status);
  const erst = await ruf(p, "/api/sync.php", { rev: 0, data: { characters: ["x".repeat(2000)] } });
  if (erst.status !== 200) throw new Error("erster Abgleich: " + erst.status);

  // Eine Füllerdatei als dünn besetzte Datei: filesize() meldet 500 MB, auf
  // der Platte belegt sie nichts.
  const fueller = path.join(DATA, "chars", "zzzz-fueller-test.json");
  fs.writeFileSync(fueller, "");
  fs.truncateSync(fueller, 500 * 1024 * 1024);
  try {
    const mehr = await ruf(p, "/api/sync.php", { rev: erst.data.rev, data: { characters: ["x".repeat(8000)] } });
    if (mehr.status !== 507) throw new Error("gewachsener Stand angenommen: " + mehr.status);
    const weniger = await ruf(p, "/api/sync.php", { rev: erst.data.rev, data: { characters: [] } });
    if (weniger.status !== 200) throw new Error("kleinerer Stand abgewiesen: " + weniger.status);
  } finally {
    fs.rmSync(fueller, { force: true });
  }
  await p.context().close();
});

bremseZuruecksetzen();
await b.close();
process.exit(errs.length ? 1 : 0);
