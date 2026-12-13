// Testlauf: startet die beiden Server, laesst alle Suiten laufen, zaehlt zusammen.
//
// Frueher lag das als Shell-Skript ausserhalb des Repositorys - dadurch konnte
// niemand ausser dem gerade laufenden Rechner die Tests ueberhaupt starten,
// und die CI hatte nichts, was sie haette aufrufen koennen.
//
// Aufruf:
//   node tests/run.mjs                 alle Suiten
//   node tests/run.mjs e2e_wahlen ...  nur die genannten
//
// Zwei Server werden gebraucht:
//   8933  statisch (python3 -m http.server) - die App selbst
//   8934  PHP (php -S) - Konto, Abgleich, Account-Endpunkte
// Fehlt PHP, laufen die vier PHP-Suiten nicht mit; der Rest schon. Das wird
// am Ende ausgewiesen, statt still durchzugehen.
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const hier = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(hier, "..");
const AUSGABE = path.join(hier, ".ausgabe");
const PORT = Number(process.env.DND_PORT || 8933);
const PHP_PORT = Number(process.env.DND_PHP_PORT || 8934);

// Reihenfolge wie gewachsen: schnelle Regelpruefungen zuerst, die langen
// Oberflaechenlaeufe danach.
const REIHENFOLGE = [
  "roundtrip", "roundtrip_mc", "e2e", "e2e_prA", "e2e_prB", "e2e_lookup2",
  "e2e_spellgroups", "e2e_spells20", "e2e_timeline", "e2e_levelup", "e2e_asi_rest",
  "e2e_optimize", "e2e_limits", "e2e_sheetsave", "e2e_backcompat_run", "e2e_mc3_run",
  "mobile", "e2e_ui2", "e2e_layout", "e2e_layout2", "e2e_sync", "e2e_auth",
  "e2e_pr1", "e2e_pr2", "e2e_pr4", "e2e_alignment", "e2e_lore", "e2e_qty",
  "e2e_resources", "e2e_passtoggle", "e2e_feats", "e2e_feats2", "e2e_asiopen",
  "e2e_spellscroll", "e2e_pdfname", "e2e_shield", "e2e_account", "e2e_units",
  "e2e_spellsextra", "e2e_werte", "e2e_gold", "e2e_favoriten", "e2e_uebersetzung",
  "e2e_dice_physik", "e2e_dice", "e2e_bogenlink", "e2e_suche", "e2e_monstertexte", "e2e_dice_big",
  "e2e_dice_fullscreen", "e2e_wuerfel_tippen", "e2e_audit", "e2e_audit2", "e2e_audit3", "e2e_content2",
  "e2e_zauberwahl", "e2e_stufe_version", "e2e_suchfeld", "e2e_srdinhalt",
  "e2e_startausruestung", "e2e_wahlen", "e2e_regeltexte", "e2e_bogenversatz", "e2e_schaden", "e2e_ruestungsklasse", "e2e_anlegen", "e2e_zauber", "e2e_nachtraege", "e2e_persoenlichkeit", "e2e_spielbereich", "e2e_zeitleiste", "e2e_entwurf", "e2e_unterklassen", "e2e_fachkenntnis", "e2e_fremdzauber", "e2e_unterklassenzauber", "e2e_zauberlisten", "e2e_sprache", "e2e_zauberwerte_sprache", "e2e_bewegungsraten", "e2e_monsterwerte_sprache", "e2e_homebrewvolk", "e2e_schattenelf", "e2e_mensch_variante", "e2e_zauberbuch", "e2e_talent_feenberuehrt", "e2e_trefferpunkte", "e2e_klingensang", "e2e_buecherinhalt", "e2e_regelkorrekturen", "e2e_bogen_zeichnen", "e2e_metamagie", "e2e_zauberstufen", "e2e_anmeldeprotokoll", "e2e_sicherheit", "e2e_registrierbremse",
];
// Diese vier brauchen den PHP-Server.
const BRAUCHT_PHP = new Set(["e2e_sync", "e2e_auth", "e2e_account", "e2e_passtoggle", "e2e_registrierbremse", "e2e_anmeldeprotokoll", "e2e_sicherheit"]);

const vorhanden = fs.readdirSync(path.join(hier, "suiten"))
  .filter((f) => f.endsWith(".mjs")).map((f) => f.slice(0, -4));
const unbekannt = vorhanden.filter((s) => !REIHENFOLGE.includes(s));
const fehlend = REIHENFOLGE.filter((s) => !vorhanden.includes(s));

const gewuenscht = process.argv.slice(2);
const laufen = (gewuenscht.length ? gewuenscht : REIHENFOLGE).filter((s) => vorhanden.includes(s));

function warteAufPort(url, sekunden = 30) {
  return new Promise((fertig, fehler) => {
    const bis = Date.now() + sekunden * 1000;
    (async function versuch() {
      try {
        const a = new AbortController();
        const t = setTimeout(() => a.abort(), 1500);
        const r = await fetch(url, { signal: a.signal });
        clearTimeout(t);
        if (r.ok) return fertig(true);
      } catch { /* noch nicht da */ }
      if (Date.now() > bis) return fehler(new Error("Server antwortet nicht: " + url));
      setTimeout(versuch, 300);
    })();
  });
}

function starte(befehl, argumente) {
  const kind = spawn(befehl, argumente, { cwd: REPO, stdio: "ignore", detached: true });
  kind.unref();
  return kind;
}

function fuehreAus(suite, umgebung) {
  return new Promise((fertig) => {
    const kind = spawn(process.execPath, [path.join(hier, "suiten", suite + ".mjs")], {
      cwd: REPO, env: { ...process.env, ...umgebung },
    });
    let ausgabe = "";
    kind.stdout.on("data", (d) => { ausgabe += d; });
    kind.stderr.on("data", (d) => { ausgabe += d; });
    kind.on("close", (code) => fertig({ code, ausgabe }));
  });
}

const server = [];
const beenden = () => { for (const s of server) { try { process.kill(-s.pid); } catch { /* schon weg */ } } };
process.on("exit", beenden);
process.on("SIGINT", () => { beenden(); process.exit(130); });

fs.mkdirSync(AUSGABE, { recursive: true });

console.log(`Repository: ${REPO}`);
if (fehlend.length) console.log(`Hinweis: ${fehlend.length} Suite(n) aus der Reihenfolge fehlen: ${fehlend.join(", ")}`);
if (unbekannt.length) console.log(`Hinweis: ${unbekannt.length} Suite(n) liegen da, stehen aber nicht in der Reihenfolge: ${unbekannt.join(", ")}`);

// Mit leerem Benutzerspeicher starten. Die Konto-Suiten legen ihre eigenen
// Konten an, und seit es eine Bremse je Absenderadresse gibt (siehe
// api/_bootstrap.php), zaehlt jeder Lauf gegen dasselbe Zeitfenster - ein
// zweiter Lauf innerhalb einer Stunde lief sonst gegen die Bremse.
// Dasselbe gilt fuer das Anmeldeprotokoll: es schreibt jede Anmeldung der
// Suiten mit, und die Protokoll-Suite prueft Zeilen, die sonst vom
// vorherigen Lauf stammen wuerden.
const SERVERDATEN = ["users.json", "anmeldungen.log"]
  .map((f) => path.join(REPO, "api", "data", f));
let geleert = 0;
for (const datei of SERVERDATEN) {
  if (fs.existsSync(datei)) { fs.rmSync(datei); geleert++; }
}
if (geleert) console.log("Serverspeicher der Tests geleert.");

server.push(starte("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"]));
await warteAufPort(`http://127.0.0.1:${PORT}/index.html`);
console.log(`Statischer Server auf ${PORT}.`);

let phpDa = false;
try {
  server.push(starte("php", ["-S", `127.0.0.1:${PHP_PORT}`, "-t", REPO]));
  await warteAufPort(`http://127.0.0.1:${PHP_PORT}/index.html`, 15);
  phpDa = true;
  console.log(`PHP-Server auf ${PHP_PORT}.`);
} catch {
  console.log("PHP nicht verfügbar - die PHP-Suiten werden übersprungen.");
}

const umgebung = {
  DND_BASE: `http://127.0.0.1:${PORT}`,
  DND_PHP_BASE: `http://127.0.0.1:${PHP_PORT}`,
  DND_OUT: AUSGABE,
};

let okGesamt = 0, failGesamt = 0;
const kaputt = [];
const uebersprungen = [];

for (const suite of laufen) {
  if (BRAUCHT_PHP.has(suite) && !phpDa) { uebersprungen.push(suite); continue; }
  const { code, ausgabe } = await fuehreAus(suite, umgebung);
  const ok = (ausgabe.match(/^ {2}ok\b/gm) || []).length;
  const fail = (ausgabe.match(/^ {2}FAIL\b/gm) || []).length;
  okGesamt += ok; failGesamt += fail;
  const schlecht = fail > 0 || code !== 0;
  if (schlecht) kaputt.push({ suite, ausgabe, code });
  console.log(`${schlecht ? "✗" : "✓"} ${suite.padEnd(24)} ok=${String(ok).padStart(3)} FAIL=${fail}${code !== 0 && fail === 0 ? `  (Abbruch, Code ${code})` : ""}`);
}

console.log("");
if (uebersprungen.length) console.log(`Übersprungen (kein PHP): ${uebersprungen.join(", ")}`);
console.log(`${laufen.length - uebersprungen.length} Suiten · ${okGesamt} Prüfungen · ${failGesamt} Fehlschläge`);

if (kaputt.length) {
  console.log("\n--- Fehlschläge im Einzelnen ---");
  for (const k of kaputt) {
    console.log(`\n== ${k.suite} (Code ${k.code})`);
    const zeilen = k.ausgabe.split("\n").filter((z) => /^ {2}FAIL|Error|error/.test(z));
    console.log((zeilen.length ? zeilen : k.ausgabe.split("\n").slice(-25)).join("\n"));
  }
}

beenden();
process.exit(kaputt.length ? 1 : 0);
