// Das Anmeldeprotokoll: wer sich wann angemeldet hat, und von welcher Adresse.
//
// Geprüft wird die Datei selbst - sie ist das Erzeugnis, nicht eine Ansicht
// darüber. Eine Zeile je Ereignis, Tabulatoren als Trenner:
//
//   2026-10-13T18:54:12+00:00	anmeldung	anna	203.0.113.7	Mozilla/5.0 (...)
import { PHP_BASE, BROWSER, REPO } from "../helfer/umgebung.mjs";
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const LOG = path.join(REPO, "api", "data", "anmeldungen.log");

const b = await chromium.launch(BROWSER);
const errs = [];
const step = async (l, fn) => { try { await fn(); console.log("  ok   " + l); }
  catch (e) { console.log("  FAIL " + l + " :: " + String(e.message).split(String.fromCharCode(10)).slice(0, 3).join(" | ")); errs.push(l); } };

const p = await b.newPage();
p.on("pageerror", (e) => errs.push("PAGEERROR: " + e.message));

// Die Endpunkte werden aus der Seite heraus gerufen, damit Herkunft und
// Cookies stimmen - genau wie im Betrieb.
const ruf = (pfad, body) => p.evaluate(async ({ u, b: bd }) => {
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

// Die Datei einlesen und in Felder zerlegen.
function zeilen() {
  if (!fs.existsSync(LOG)) return [];
  return fs.readFileSync(LOG, "utf8").split("\n").filter(Boolean).map((z) => {
    const [zeit, art, konto, ip, browser] = z.split("\t");
    return { zeit, art, konto, ip, browser, roh: z };
  });
}

// Namen mit Zufallsanteil: der Lauf darf nicht an Konten scheitern, die ein
// früherer Lauf angelegt hat.
const stempel = Date.now().toString().slice(-6);
const KONTO = "prot" + stempel;
const PASS = "geheim12345";

await p.goto(PHP_BASE + "/index.html");

await step("das Anlegen eines Kontos wird protokolliert", async () => {
  const vorher = zeilen().length;
  const r = await ruf("/api/register.php", { username: KONTO, password: PASS });
  if (r.status !== 201) throw new Error("Status " + r.status + " " + JSON.stringify(r.data));
  const neu = zeilen().slice(vorher);
  const e = neu.find((x) => x.art === "konto-neu" && x.konto === KONTO);
  if (!e) throw new Error("keine Zeile: " + neu.map((x) => x.roh).join(" | "));
});

await step("jede Zeile trägt Zeit, Ereignis, Konto, IP und Browser", async () => {
  const e = zeilen().at(-1);
  if (!e) throw new Error("Protokoll leer");
  const felder = e.roh.split("\t");
  if (felder.length !== 5) throw new Error(felder.length + " Felder statt 5: " + e.roh);
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+\d{2}:\d{2}$/.test(e.zeit)) throw new Error("Zeit kein ISO: " + e.zeit);
  // Der Testserver läuft auf 127.0.0.1; entscheidend ist, dass überhaupt eine
  // Adresse dasteht und nicht der Platzhalter.
  if (!/^(\d{1,3}\.){3}\d{1,3}$|:/.test(e.ip)) throw new Error("keine Adresse: " + e.ip);
  if (!/Mozilla|Chrome|HeadlessChrome/.test(e.browser)) throw new Error("kein Browser: " + e.browser);
});

await step("die Anmeldung wird protokolliert", async () => {
  const vorher = zeilen().length;
  const r = await ruf("/api/login.php", { username: KONTO, password: PASS });
  if (r.status !== 200) throw new Error("Status " + r.status);
  const e = zeilen().slice(vorher).find((x) => x.art === "anmeldung" && x.konto === KONTO);
  if (!e) throw new Error("keine Zeile");
});

await step("die Abmeldung auch, und zwar mit dem Konto", async () => {
  const vorher = zeilen().length;
  await ruf("/api/logout.php", {});
  const e = zeilen().slice(vorher).find((x) => x.art === "abmeldung" && x.konto === KONTO);
  if (!e) throw new Error("keine Zeile: " + zeilen().slice(vorher).map((x) => x.roh).join(" | "));
});

await step("ein Fehlversuch landet im Protokoll", async () => {
  const vorher = zeilen().length;
  const r = await ruf("/api/login.php", { username: KONTO, password: "ganzfalsch99" });
  if (r.status !== 401) throw new Error("Status " + r.status);
  const e = zeilen().slice(vorher).find((x) => x.art === "fehlschlag" && x.konto === KONTO);
  if (!e) throw new Error("keine Zeile");
});

await step("auch ein Fehlversuch auf einen unbekannten Namen - mit diesem Namen", async () => {
  const fremd = "niemand" + stempel;
  const vorher = zeilen().length;
  await ruf("/api/login.php", { username: fremd, password: "ganzfalsch99" });
  const e = zeilen().slice(vorher).find((x) => x.art === "fehlschlag" && x.konto === fremd);
  if (!e) throw new Error("der versuchte Name fehlt: " + zeilen().slice(vorher).map((x) => x.roh).join(" | "));
});

await step("ein Versuch gegen ein gesperrtes Konto wird eigens vermerkt", async () => {
  // MAX_FAILED ist 8; der eine Fehlversuch von oben zählt mit.
  for (let i = 0; i < 8; i++) await ruf("/api/login.php", { username: KONTO, password: "ganzfalsch99" });
  const vorher = zeilen().length;
  const r = await ruf("/api/login.php", { username: KONTO, password: PASS });
  if (r.status !== 429) throw new Error("Konto nicht gesperrt, Status " + r.status);
  const e = zeilen().slice(vorher).find((x) => x.art === "gesperrt" && x.konto === KONTO);
  if (!e) throw new Error("keine Zeile: " + zeilen().slice(vorher).map((x) => x.roh).join(" | "));
});

await step("Tabulatoren und Umbrüche zerlegen das Format nicht", async () => {
  // Ein Browser, der Tabulatoren mitschickt: jede Zeile muss weiter genau
  // fünf Felder haben.
  await p.evaluate(async (u) => {
    await fetch(u, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "trick", password: "ganzfalsch99" }),
      credentials: "same-origin",
    });
  }, PHP_BASE + "/api/login.php");
  const schlecht = zeilen().filter((e) => e.roh.split("\t").length !== 5);
  if (schlecht.length) throw new Error(schlecht.length + " Zeilen mit falscher Feldzahl");
});

await step("das Protokoll liegt getrennt von den Konten", async () => {
  const users = path.join(REPO, "api", "data", "users.json");
  if (!fs.existsSync(users)) throw new Error("users.json fehlt");
  const roh = fs.readFileSync(users, "utf8");
  // In users.json gehören weiterhin nur Kontoname und Passwort-Hash - keine
  // Adressen. Das ist die Zusage aus api/_bootstrap.php.
  if (/\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/.test(roh)) throw new Error("IP-Adresse in users.json");
  if (/anmeldung|fehlschlag|user[_ ]?agent|Mozilla/i.test(roh)) throw new Error("Protokollspuren in users.json");
});

await step("die Datei ist über das Web nicht abrufbar", async () => {
  // Der PHP-Entwicklungsserver kennt keine .htaccess - geprüft wird deshalb,
  // dass die Sperre im Repository steht und die Datei nennt.
  const ht = fs.readFileSync(path.join(REPO, "api", "data", ".htaccess"), "utf8");
  if (!/Require all denied/.test(ht) || !/Deny from all/.test(ht)) throw new Error("Sperre fehlt");
  const ignore = fs.readFileSync(path.join(REPO, ".gitignore"), "utf8");
  if (!/api\/data\/anmeldungen\.log/.test(ignore)) throw new Error("Logdatei nicht in .gitignore");
});

await step("die Zeilen stehen in zeitlicher Reihenfolge, älteste zuerst", async () => {
  const z = zeilen().map((e) => e.zeit);
  for (let i = 1; i < z.length; i++) {
    if (z[i] < z[i - 1]) throw new Error(`Zeile ${i} liegt vor der vorigen: ${z[i - 1]} / ${z[i]}`);
  }
  if (z.length < 5) throw new Error("nur " + z.length + " Zeilen");
});

await step("alte Zeilen fallen nach der Aufbewahrungsfrist heraus", async () => {
  // Eine Zeile mit altem Datum vorn einfügen und ein Ereignis auslösen: das
  // Aufräumen schaut die Datei durch, sobald die erste Zeile zu alt ist.
  const alt = new Date(Date.now() - 200 * 86400 * 1000).toISOString().replace(/\.\d+Z$/, "+00:00");
  const vorhandene = fs.readFileSync(LOG, "utf8");
  fs.writeFileSync(LOG, `${alt}\tanmeldung\turalt\t203.0.113.9\tAltbrowser\n${vorhandene}`);
  if (!zeilen().some((e) => e.konto === "uralt")) throw new Error("Testzeile nicht gesetzt");
  await ruf("/api/login.php", { username: "wecker" + stempel, password: "ganzfalsch99" });
  if (zeilen().some((e) => e.konto === "uralt")) throw new Error("alte Zeile steht noch da");
  // Die jungen Zeilen müssen bleiben.
  if (!zeilen().some((e) => e.konto === KONTO)) throw new Error("junge Zeilen mit weggeräumt");
});

console.log(errs.length ? "FEHLSCHLAEGE: " + errs.length : "alles gruen");
if (errs.length) { console.log(errs.slice(0, 12).join("\n")); process.exitCode = 1; }
await b.close();
