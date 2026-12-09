// Regression: Ein Würfel, der nur angetippt wird, darf die Seite nicht sperren.
//
// Solange ein Würfel in der Hand ist, steht der Body auf pointer-events: none.
// Kommt das Loslassen dann nicht beim Würfel an (Zeigerfang schlägt fehl,
// Berührung wird abgebrochen), blieb die Sperre für immer - die Seite war tot.
import { BASE, BROWSER } from "../helfer/umgebung.mjs";
import { chromium } from "playwright";
const B = BASE + "/index.html";
const b = await chromium.launch(BROWSER);
const p = await b.newPage({ viewport: { width: 1200, height: 900 } });
const fehler = [];
p.on("pageerror", (e) => fehler.push("PAGEERROR: " + e.message));
const step = async (l, fn) => { try { await fn(); console.log("  ok   " + l); } catch (e) { console.log("  FAIL " + l + " :: " + e.message.split("\n")[0]); fehler.push(l); } };

const CHAR = { id: "tip", name: "Tipper", className: "fighter", subclass: "champion", targetLevel: 3, race: "human", background: "soldier", abilities: { str: 16, dex: 12, con: 14, int: 10, wis: 10, cha: 10 }, inventory: [], knownSpellIds: [], notes: [], conditions: [], hp: { current: 28, max: 28, temp: 0 }, spellSlots: {}, asiChoices: {} };
async function open() {
  await p.goto(B);
  await p.evaluate((c) => localStorage.setItem("dnd:characters", JSON.stringify([c])), CHAR);
  await p.goto(B + "#/characters/tip/play");
  await p.waitForSelector(".dice-bowl");
  await p.waitForTimeout(400);
}
const gesperrt = () => p.evaluate(() => document.body.classList.contains("wuerfel-in-hand"));

await step("echter Klick auf den Würfel lässt die Seite frei", async () => {
  await open();
  await p.click('.die-slot[data-die="20"]');
  await p.waitForTimeout(300);
  if (await gesperrt()) throw new Error("Sperre bleibt nach Klick");
});
await step("Loslassen irgendwo anders (nicht am Würfel) hebt die Sperre auf", async () => {
  await open();
  await p.evaluate(() => {
    const slot = document.querySelector('.die-slot[data-die="20"]');
    const r = slot.getBoundingClientRect();
    slot.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 77, isPrimary: true, bubbles: true, cancelable: true, clientX: r.x + 5, clientY: r.y + 5, button: 0, buttons: 1 }));
  });
  if (!(await gesperrt())) throw new Error("Sperre gar nicht gesetzt - Test sinnlos");
  await p.evaluate(() => document.documentElement.dispatchEvent(new PointerEvent("pointerup", { pointerId: 77, isPrimary: true, bubbles: true, button: 0 })));
  if (await gesperrt()) throw new Error("Seite bleibt gesperrt");
  if (await p.$(".die-ghost")) throw new Error("Geister-Würfel bleibt stehen");
});
await step("abgebrochene Berührung hebt die Sperre auf", async () => {
  await open();
  await p.evaluate(() => {
    const slot = document.querySelector('.die-slot[data-die="12"]');
    slot.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 78, isPrimary: true, bubbles: true, cancelable: true, clientX: 50, clientY: 50, button: 0, buttons: 1 }));
    document.documentElement.dispatchEvent(new PointerEvent("pointercancel", { pointerId: 78, bubbles: true }));
  });
  if (await gesperrt()) throw new Error("Seite bleibt gesperrt");
});
await step("Fensterwechsel (blur) hebt die Sperre auf", async () => {
  await open();
  await p.evaluate(() => {
    document.querySelector('.die-slot[data-die="8"]').dispatchEvent(new PointerEvent("pointerdown", { pointerId: 79, isPrimary: true, bubbles: true, cancelable: true, clientX: 50, clientY: 50, button: 0, buttons: 1 }));
    window.dispatchEvent(new Event("blur"));
  });
  if (await gesperrt()) throw new Error("Seite bleibt gesperrt");
});
await step("danach lässt sich wieder würfeln", async () => {
  await p.click('.die-slot[data-die="6"]');
  await p.waitForFunction(() => document.querySelectorAll("#dice-bowl-floor .die3d").length > 0, null, { timeout: 5000 });
});
await step("keine Skriptfehler", async () => { if (fehler.length) throw new Error(fehler.join("; ")); });
await b.close();
process.exit(fehler.length ? 1 : 0);
