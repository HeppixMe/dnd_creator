// In den Charakterbogen hineinmalen - mit dem Apple Pencil.
//
// Der Bogen besteht aus drei Ebenen je Seite: das gerasterte Seitenbild, die
// Formularebene von pdf.js mit echten Eingabefeldern, und seit js/sheet-ink.js
// darüber die Zeichenebene. Daran hängen vier Dinge, die hier geprüft werden:
//
//   1. Die Ebene darf den Bogen nicht unbedienbar machen. Sie nimmt Zeiger
//      nur an, solange der Zeichenmodus läuft; sonst liegt sie durchsichtig
//      und unbeteiligt über den Formularfeldern.
//   2. Die Punkte stehen in PDF-PUNKTEN, nicht in Bildschirmpunkten. Nur
//      dann liegt ein Strich nach einem Neuzeichnen mit anderem Maßstab
//      wieder an derselben Stelle.
//   3. HANDBALLENERKENNUNG. Wer mit dem Pencil schreibt, legt die Hand auf.
//      Sobald ein Stift gesehen wurde, zeichnen Berührungen nicht mehr - der
//      Finger bleibt nur auf Geräten ohne Stift ein Malwerkzeug.
//   4. Was gemalt ist, muss in die heruntergeladene Datei kommen.
//
// Gezeichnet wird hier mit synthetischen Pointer Events (`pointerType: "pen"`
// samt `pressure`) - echte Stifteingabe lässt sich im Testbrowser nicht
// erzeugen.
import { BASE, BROWSER } from "../helfer/umgebung.mjs";
import { chromium } from "playwright";
const B = BASE + "/index.html";

const b = await chromium.launch(BROWSER);
const p = await b.newPage({ viewport: { width: 1400, height: 1100 } });
const errs = [];
p.on("pageerror", (e) => errs.push("PAGEERROR: " + e.message));
p.on("console", (m) => { if (m.type() === "error") errs.push("CONSOLE: " + m.text()); });
const step = async (l, fn) => { try { await fn(); console.log("  ok   " + l); }
  catch (e) { console.log("  FAIL " + l + " :: " + String(e.message).split(String.fromCharCode(10)).slice(0, 3).join(" | ")); errs.push(l); } };

const CID = "ink-held";
const HELD = {
  id: CID, name: "Malerin", className: "fighter", subclass: "champion", targetLevel: 3,
  classes: [{ classSlug: "fighter", level: 3, subclass: "champion" }],
  race: "human", background: "soldier", alignment: "",
  abilities: { strength: 16, dexterity: 12, constitution: 14, intelligence: 10, wisdom: 10, charisma: 10 },
  featChoices: {}, asiChoices: {}, skillProficiencies: [], languages: ["Gemeinsprache"],
  inventory: [], knownSpellIds: [], notes: [], conditions: [],
  hp: { current: 28, max: 28, temp: 0 }, spellSlots: {}, currency: {},
};

const sprache = async (code) => {
  await p.goto(B);
  await p.evaluate((c) => localStorage.setItem("dnd:sprache", c), code);
};

// Bogen auf der Charakterseite öffnen und warten, bis alle Seiten stehen.
const oeffneBogen = async () => {
  // Erst weg von der Charakterseite: ein goto auf denselben Hash laedt nicht
  // neu, und die alte Zeichenebene blieb mit dem alten Charakterobjekt stehen.
  await p.goto(B + "#/");
  await p.evaluate((h) => {
    const spr = localStorage.getItem("dnd:sprache");
    localStorage.clear();
    if (spr) localStorage.setItem("dnd:sprache", spr);
    localStorage.setItem("dnd:characters", JSON.stringify([h]));
  }, HELD);
  await p.goto(B + "#/characters/" + CID);
  // Erzwungener Neuaufbau: ein Hashwechsel allein laedt nicht neu, und die
  // Sprachwahl aus dem Speicher wird nur beim Start gelesen.
  await p.reload();
  await p.waitForSelector(".sheet-pages", { timeout: 60000 });
  await p.waitForFunction(() => document.querySelector(".sheet-pages")?.dataset.ready === "1",
    null, { timeout: 60000 });
  await p.waitForSelector(".ink-bar", { timeout: 20000 });
  await p.waitForTimeout(300);
};

// Einen Strich auf Seite `seite` ziehen. Die Punkte sind Bruchteile der
// Seitenbreite/-höhe, damit der Maßstab keine Rolle spielt.
const strich = (seite, punkte, art = "pen", druck = 0.8) => p.evaluate((o) => {
  const canvas = document.querySelectorAll(".sheet-ink")[o.seite - 1];
  if (!canvas) throw new Error("keine Zeichenebene für Seite " + o.seite);
  const r = canvas.getBoundingClientRect();
  const ev = (typ, fx, fy) => canvas.dispatchEvent(new PointerEvent(typ, {
    bubbles: true, cancelable: true, pointerId: o.id, pointerType: o.art,
    pressure: o.druck, clientX: r.left + fx * r.width, clientY: r.top + fy * r.height,
  }));
  ev("pointerdown", o.punkte[0][0], o.punkte[0][1]);
  for (const [fx, fy] of o.punkte.slice(1)) ev("pointermove", fx, fy);
  ev("pointerup", o.punkte[o.punkte.length - 1][0], o.punkte[o.punkte.length - 1][1]);
  return true;
}, { seite, punkte, art, druck, id: art === "pen" ? 11 : 22 });

const gespeichert = () => p.evaluate((id) =>
  (JSON.parse(localStorage.getItem("dnd:characters") || "[]").find((c) => c.id === id) || {}).ink || null, CID);
const imSpeicher = () => p.evaluate(() => window.DND_INK.anzahl(
  JSON.parse(localStorage.getItem("dnd:characters"))[0]));
const zeichnenAn = async () => {
  await p.click('.ink-bar [data-ink="an"]');
  await p.waitForTimeout(150);
};

await p.goto(B);
await p.evaluate(() => localStorage.clear());
await sprache("de");

// --- Die Ebene und ihre Zurückhaltung -----------------------------------
await step("über jeder Bogenseite liegt eine Zeichenebene", async () => {
  await oeffneBogen();
  const r = await p.evaluate(() => ({
    seiten: document.querySelectorAll(".sheet-page").length,
    ebenen: document.querySelectorAll(".sheet-ink").length,
    // Die Ebene muss die Seite genau überdecken, sonst sitzt jeder Strich
    // versetzt.
    passend: [...document.querySelectorAll(".sheet-page")].every((w) => {
      const c = w.querySelector(".sheet-ink");
      if (!c) return false;
      const a = w.getBoundingClientRect(), bb = c.getBoundingClientRect();
      return Math.abs(a.width - bb.width) < 2 && Math.abs(a.height - bb.height) < 2;
    }),
  }));
  if (!r.seiten) throw new Error("keine Seiten");
  if (r.ebenen !== r.seiten) throw new Error(r.ebenen + " Ebenen auf " + r.seiten + " Seiten");
  if (!r.passend) throw new Error("Ebene deckt die Seite nicht");
});

await step("ausgeschaltet nimmt sie keine Zeiger an", async () => {
  const r = await p.evaluate(() => {
    const c = document.querySelector(".sheet-ink");
    return { zeiger: getComputedStyle(c).pointerEvents,
             aktiv: document.querySelector(".sheet-pages").classList.contains("ink-aktiv"),
             werkzeuge: !!document.querySelector(".ink-tools")?.hidden };
  });
  if (r.zeiger !== "none") throw new Error("pointer-events: " + r.zeiger);
  if (r.aktiv) throw new Error("Zeichenmodus läuft von selbst");
  if (!r.werkzeuge) throw new Error("Werkzeuge sind sichtbar, obwohl aus");
});

await step("ein Formularfeld bleibt bedienbar, solange nicht gezeichnet wird", async () => {
  const ok = await p.evaluate(() => {
    const felder = [...document.querySelectorAll(
      ".annotationLayer input:not([type=checkbox]):not([type=radio])")];
    if (!felder.length) return "kein Feld";
    // Der Bogen ist laenger als das Fenster. Geprueft wird am ersten Feld,
    // das wirklich sichtbar ist - sonst gibt elementFromPoint null zurueck
    // und die Pruefung sagt nichts aus.
    for (const feld of felder) {
      const r = feld.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue;
      const oben = document.elementFromPoint(x, y);
      if (oben === feld || feld.contains(oben) || oben?.contains(feld)) return true;
      return "verdeckt von " + (oben ? (oben.className || oben.tagName) : "null");
    }
    return "kein sichtbares Feld im Fenster";
  });
  if (ok !== true) throw new Error(String(ok));
});

await step("eingeschaltet nimmt sie Zeiger an und zeigt die Werkzeuge", async () => {
  await zeichnenAn();
  const r = await p.evaluate(() => ({
    zeiger: getComputedStyle(document.querySelector(".sheet-ink")).pointerEvents,
    aktiv: document.querySelector(".sheet-pages").classList.contains("ink-aktiv"),
    werkzeuge: !document.querySelector(".ink-tools").hidden,
    // Ohne das rollt Safari die Seite, statt zu zeichnen.
    touch: getComputedStyle(document.querySelector(".sheet-ink")).touchAction,
  }));
  if (r.zeiger !== "auto") throw new Error("pointer-events: " + r.zeiger);
  if (!r.aktiv) throw new Error("Klasse ink-aktiv fehlt");
  if (!r.werkzeuge) throw new Error("Werkzeuge bleiben verborgen");
  if (r.touch !== "none") throw new Error("touch-action: " + r.touch);
});

// --- Zeichnen ------------------------------------------------------------
await step("ein Stiftstrich entsteht und wird gespeichert", async () => {
  await strich(1, [[0.2, 0.2], [0.3, 0.25], [0.4, 0.3], [0.5, 0.35]]);
  await p.waitForTimeout(700);
  const ink = await gespeichert();
  if (!ink || !ink["1"]) throw new Error("nichts gespeichert: " + JSON.stringify(ink));
  const s = ink["1"][0];
  if (ink["1"].length !== 1) throw new Error(ink["1"].length + " Striche");
  if (s.punkte.length < 3) throw new Error("nur " + s.punkte.length + " Punkte");
  if (s.farbe !== "tinte" || s.breite !== "mittel") throw new Error(JSON.stringify([s.farbe, s.breite]));
  // Der Druck des Stifts steht am Punkt - daraus macht die Ebene die Breite.
  if (!s.punkte.every((pt) => pt[2] > 0.7 && pt[2] <= 1)) throw new Error("Druck: " + JSON.stringify(s.punkte[0]));
});

await step("die Punkte stehen in PDF-Punkten, nicht in Bildschirmpunkten", async () => {
  const r = await p.evaluate((id) => {
    const c = JSON.parse(localStorage.getItem("dnd:characters")).find((x) => x.id === id);
    const pt = c.ink["1"][0].punkte[0];
    const wrap = document.querySelector(".sheet-page");
    const scale = Number(wrap.style.getPropertyValue("--scale-factor"));
    const r = wrap.getBoundingClientRect();
    return { pt, scale, breitePx: r.width, hoehePx: r.height,
             breitePt: r.width / scale, hoehePt: r.height / scale };
  }, CID);
  // Erster Punkt lag bei 20 % / 20 % der Seite.
  const sollX = r.breitePt * 0.2, sollY = r.hoehePt * 0.2;
  if (Math.abs(r.pt[0] - sollX) > 2) throw new Error(`x ${r.pt[0]} statt ~${sollX.toFixed(1)}`);
  if (Math.abs(r.pt[1] - sollY) > 2) throw new Error(`y ${r.pt[1]} statt ~${sollY.toFixed(1)}`);
  // DIN-A4-Bogen: rund 595 x 842 Punkte. Bildschirmpunkte wären bei diesem
  // Maßstab deutlich mehr - daran ist die Verwechslung messbar.
  if (r.breitePt < 500 || r.breitePt > 700) throw new Error("Seitenbreite in Punkten: " + r.breitePt);
  if (r.scale !== 1 && Math.abs(r.pt[0] - r.breitePx * 0.2) < 2) {
    throw new Error("Punkt steht in Bildschirmpunkten");
  }
});

await step("auch die zweite Seite nimmt Striche an, getrennt gezählt", async () => {
  await strich(2, [[0.3, 0.3], [0.45, 0.4], [0.6, 0.5]]);
  await p.waitForTimeout(700);
  const ink = await gespeichert();
  if (!ink["2"]) throw new Error("Seite 2 leer: " + JSON.stringify(Object.keys(ink)));
  if (ink["1"].length !== 1 || ink["2"].length !== 1) {
    throw new Error("Verteilung: " + JSON.stringify({ s1: ink["1"].length, s2: ink["2"].length }));
  }
});

// --- Handballenerkennung -------------------------------------------------
await step("nach einem Stiftstrich malt eine Berührung nicht mehr", async () => {
  const vorher = await imSpeicher();
  await strich(1, [[0.6, 0.6], [0.7, 0.65], [0.8, 0.7]], "touch");
  await p.waitForTimeout(700);
  const nachher = await imSpeicher();
  if (nachher !== vorher) throw new Error(`${vorher} -> ${nachher}: der Handballen hat gemalt`);
});

await step("ohne Stift im Spiel malt der Finger", async () => {
  await oeffneBogen();
  await zeichnenAn();
  await strich(1, [[0.25, 0.25], [0.35, 0.3], [0.45, 0.35]], "touch");
  await p.waitForTimeout(700);
  const n = await imSpeicher();
  if (n !== 1) throw new Error("Striche: " + n);
});

// --- Werkzeuge -----------------------------------------------------------
await step("Farbe und Breite gelten für den nächsten Strich", async () => {
  await p.click('[data-ink-farbe="rot"]');
  await p.click('[data-ink-breite="breit"]');
  await strich(1, [[0.5, 0.5], [0.6, 0.55], [0.7, 0.6]]);
  await p.waitForTimeout(700);
  const ink = await gespeichert();
  const s = ink["1"][ink["1"].length - 1];
  if (s.farbe !== "rot" || s.breite !== "breit") throw new Error(JSON.stringify([s.farbe, s.breite]));
});

await step("Zurück nimmt den letzten Strich weg", async () => {
  const vorher = await imSpeicher();
  await p.click('[data-ink="zurueck"]');
  await p.waitForTimeout(700);
  const nachher = await imSpeicher();
  if (nachher !== vorher - 1) throw new Error(`${vorher} -> ${nachher}`);
});

await step("der Radierer nimmt einen Strich weg, den er kreuzt", async () => {
  await oeffneBogen();
  await zeichnenAn();
  await strich(1, [[0.3, 0.3], [0.4, 0.3], [0.5, 0.3]]);
  await p.waitForTimeout(700);
  if (await imSpeicher() !== 1) throw new Error("Strich fehlt");
  await p.click('[data-ink-werkzeug="radierer"]');
  // Mitten über den Strich.
  await strich(1, [[0.4, 0.3], [0.41, 0.3]]);
  await p.waitForTimeout(700);
  const n = await imSpeicher();
  if (n !== 0) throw new Error("noch " + n + " Striche");
});

await step("der Radierer lässt liegen, was er nicht trifft", async () => {
  await p.click('[data-ink-werkzeug="radierer"]');  // zurück auf Stift
  await strich(1, [[0.2, 0.2], [0.3, 0.2]]);
  await p.waitForTimeout(700);
  await p.click('[data-ink-werkzeug="radierer"]');
  await strich(1, [[0.8, 0.8], [0.81, 0.8]]);
  await p.waitForTimeout(700);
  if (await imSpeicher() !== 1) throw new Error("Strich verloren");
});

await step("Alles löschen leert den Bogen und den Charakter", async () => {
  await p.click('[data-ink="leeren"]');
  await p.waitForTimeout(700);
  const ink = await gespeichert();
  if (ink) throw new Error("ink bleibt: " + JSON.stringify(ink));
});

// --- Über ein Neuzeichnen hinweg ----------------------------------------
await step("Striche überleben das Neuladen und liegen wieder gleich", async () => {
  await oeffneBogen();
  await zeichnenAn();
  await strich(1, [[0.3, 0.4], [0.4, 0.45], [0.5, 0.5]]);
  await p.waitForTimeout(700);
  const vorher = (await gespeichert())["1"][0].punkte;
  await p.reload();
  await p.waitForSelector(".sheet-pages", { timeout: 60000 });
  await p.waitForFunction(() => document.querySelector(".sheet-pages")?.dataset.ready === "1",
    null, { timeout: 60000 });
  await p.waitForTimeout(600);
  const nachher = (await gespeichert())["1"][0].punkte;
  if (JSON.stringify(vorher) !== JSON.stringify(nachher)) throw new Error("Punkte verschoben");
  // Und die Ebene zeigt sie auch: irgendein Bildpunkt ist nicht mehr leer.
  const gemalt = await p.evaluate(() => {
    const c = document.querySelector(".sheet-ink");
    const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 0) return true;
    return false;
  });
  if (!gemalt) throw new Error("die Ebene ist leer");
});

// --- In die Datei ---------------------------------------------------------
await step("das Gemalte kommt in die heruntergeladene Datei", async () => {
  const r = await p.evaluate(async (id) => {
    const c = JSON.parse(localStorage.getItem("dnd:characters")).find((x) => x.id === id);
    const ohne = await window.DND_SHEET.fillSheet(c);
    const mit = await window.DND_SHEET.fillSheet(c, { mitTinte: true });
    return { ohne: ohne.length, mit: mit.length, striche: window.DND_INK.anzahl(c) };
  }, CID);
  if (!r.striche) throw new Error("kein Strich zum Malen");
  if (!(r.mit > r.ohne)) throw new Error(`mit ${r.mit} nicht größer als ohne ${r.ohne}`);
});

await step("ohne Striche bleibt die Datei, wie sie war", async () => {
  const r = await p.evaluate(async (id) => {
    const c = JSON.parse(localStorage.getItem("dnd:characters")).find((x) => x.id === id);
    delete c.ink;
    const ohne = await window.DND_SHEET.fillSheet(c);
    const mit = await window.DND_SHEET.fillSheet(c, { mitTinte: true });
    return { ohne: ohne.length, mit: mit.length };
  }, CID);
  // Zwei Laeufe sind nie byte-identisch - das Dokument traegt wechselnde
  // Kennungen. Entscheidend ist, dass nichts Nennenswertes dazukommt.
  if (Math.abs(r.mit - r.ohne) > 200) throw new Error(`${r.ohne} -> ${r.mit}`);
});

// --- Englisch ------------------------------------------------------------
await step("die Leiste steht auf Englisch ohne deutsche Reste", async () => {
  await sprache("en");
  await oeffneBogen();
  await zeichnenAn();
  const t = await p.evaluate(() => {
    const bar = document.querySelector(".ink-bar");
    const titel = [...bar.querySelectorAll("[title]")].map((e) => e.getAttribute("title"));
    return { text: bar.textContent.replace(/\s+/g, " ").trim(), titel };
  });
  if (!/Draw/.test(t.text)) throw new Error("Zeichnen: " + t.text);
  if (!/Eraser/.test(t.text)) throw new Error("Radierer: " + t.text);
  if (!/Undo/.test(t.text)) throw new Error("Zurück: " + t.text);
  if (!/Delete all/.test(t.text)) throw new Error("Löschen: " + t.text);
  for (const rest of ["Zeichnen", "Radierer", "Zurück", "Alles löschen", "fein", "mittel", "breit"]) {
    if (t.text.includes(rest)) throw new Error("deutsch geblieben: " + rest);
  }
  for (const rest of ["Tinte", "Rot", "Blau", "Grün", "Radierer"]) {
    if (t.titel.includes(rest)) throw new Error("Titel deutsch geblieben: " + rest);
  }
  if (!t.titel.includes("Ink")) throw new Error("Titel: " + JSON.stringify(t.titel));
});

await step("die Zahl der Striche wird englisch gezählt", async () => {
  await strich(1, [[0.3, 0.3], [0.4, 0.35]]);
  await strich(1, [[0.5, 0.3], [0.6, 0.35]]);
  await p.waitForTimeout(800);
  const r = await p.evaluate(() => ({
    zahl: document.querySelector(".ink-zahl").textContent.trim(),
    aktiv: document.querySelector(".sheet-pages").classList.contains("ink-aktiv"),
    werkzeuge: !document.querySelector(".ink-tools").hidden,
    ebenen: document.querySelectorAll(".sheet-ink").length,
    zeiger: getComputedStyle(document.querySelector(".sheet-ink")).pointerEvents,
  }));
  if (r.zahl !== "2 strokes") throw new Error("Zahl: " + JSON.stringify(r));
});

await sprache("de");
await b.close();
console.log(errs.length ? "FAILS: " + errs.length : "alle ok");
process.exit(errs.length ? 1 : 0);
