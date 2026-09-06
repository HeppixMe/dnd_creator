// Wählbare Merkmale und Übungen - die Auswahlebene, die bisher fehlte.
//
// js/data-choices.js führt seit Langem, WAS man bei "Kampfstil", "Metamagie",
// "Schauerliche Anrufungen" und den übrigen Merkmalen wählen darf. Diese
// Listen waren aber reine Anzeige: im Nachschlagen standen sie da, wählen
// konnte man nichts. Auf dem Charakterbogen stand am Ende "Kampfstil" - nicht,
// WELCHER. Genauso bei den Übungen: "Drei Musikinstrumente nach Wahl" blieb
// als Satz stehen, statt drei benannte Instrumente zu ergeben.
//
// Diese Datei macht aus den Listen echte Entscheidungen:
//
//   MERKMALSWAHLEN   welche Klasse auf welcher Stufe wie viele Einträge
//                    welchen Merkmals wählt (SRD 5.1).
//   UEBUNGSWAHLEN    die "nach Wahl"-Übungen aus Klasse und Hintergrund,
//                    aufgelöst in die tatsächlich wählbaren Gegenstände.
//
// Gespeichert wird am Charakter:
//   character.featureChoices   { "<klasse>:<stufe>:<merkmal>:<n>": [Namen] }
//   character.toolChoices      { "<herkunft>:<index>": "<Item-Slug>" }
//   character.draconicAncestry "Rot" (Drachengeborener)
//
// Alles davon ist optional: ein Charakter ohne diese Felder verhält sich wie
// vorher, nur eben ohne benannte Wahlen.
(function () {
  const D = () => window.DND_DATA;
  const R = () => window.DND_RULES;
  const C = () => window.DND_CHOICES;

  // ------------------------------------------------------- Merkmalswahlen
  // Kampfstil-Listen unterscheiden sich je Klasse: der Waldläufer hat keinen
  // Schutz- und keinen Großwaffenstil, der Paladin keinen Bogenschießen- und
  // keinen Zweiwaffenstil.
  const STIL_RANGER = ["Bogenschießen", "Duellieren", "Verteidigung", "Zweiwaffenkampf"];
  const STIL_PALADIN = ["Duellieren", "Kampf mit großen Waffen", "Schutz", "Verteidigung"];

  const MERKMALSWAHLEN = {
    fighter: [
      { level: 1, merkmal: "Kampfstil", anzahl: 1 },
      { level: 3, merkmal: "Manöver", anzahl: 3, unterklasse: "battle-master" },
      { level: 7, merkmal: "Manöver", anzahl: 2, unterklasse: "battle-master" },
      { level: 10, merkmal: "Manöver", anzahl: 2, unterklasse: "battle-master" },
      { level: 15, merkmal: "Manöver", anzahl: 2, unterklasse: "battle-master" },
    ],
    ranger: [
      { level: 1, merkmal: "Favorisierter Feind", anzahl: 1 },
      { level: 1, merkmal: "Erkundeter Lebensraum", anzahl: 1 },
      { level: 2, merkmal: "Kampfstil", anzahl: 1, nur: STIL_RANGER },
      { level: 6, merkmal: "Favorisierter Feind", anzahl: 1 },
      { level: 6, merkmal: "Erkundeter Lebensraum", anzahl: 1 },
      { level: 10, merkmal: "Erkundeter Lebensraum", anzahl: 1 },
      { level: 14, merkmal: "Favorisierter Feind", anzahl: 1 },
    ],
    paladin: [{ level: 2, merkmal: "Kampfstil", anzahl: 1, nur: STIL_PALADIN }],
    bard: [
      { level: 3, merkmal: "Fachkenntnis", anzahl: 2 },
      { level: 10, merkmal: "Fachkenntnis", anzahl: 2 },
    ],
    rogue: [
      { level: 1, merkmal: "Fachkenntnis", anzahl: 2 },
      { level: 6, merkmal: "Fachkenntnis", anzahl: 2 },
    ],
    sorcerer: [
      { level: 3, merkmal: "Metamagie", anzahl: 2 },
      { level: 10, merkmal: "Metamagie", anzahl: 1 },
      { level: 17, merkmal: "Metamagie", anzahl: 1 },
    ],
    warlock: [
      { level: 2, merkmal: "Schauerliche Anrufungen", anzahl: 2 },
      { level: 3, merkmal: "Paktgabe", anzahl: 1 },
      { level: 5, merkmal: "Schauerliche Anrufungen", anzahl: 1 },
      { level: 7, merkmal: "Schauerliche Anrufungen", anzahl: 1 },
      { level: 9, merkmal: "Schauerliche Anrufungen", anzahl: 1 },
      { level: 12, merkmal: "Schauerliche Anrufungen", anzahl: 1 },
      { level: 15, merkmal: "Schauerliche Anrufungen", anzahl: 1 },
      { level: 18, merkmal: "Schauerliche Anrufungen", anzahl: 1 },
    ],
    druid: [{ level: 3, merkmal: "Landschaft des Zirkels", anzahl: 1, unterklasse: "circle-of-the-land" }],
  };

  // Fachkenntnis wählt aus den Fertigkeiten, in denen der Charakter GEÜBT
  // ist - nicht aus allen. Der Schurke darf zusätzlich das Diebeswerkzeug
  // nehmen. Deshalb hängt diese eine Liste am Charakter, nicht an einer
  // festen Tabelle.
  function fachkenntnisOptionen(character, classSlug) {
    const geuebt = new Set(character?.skillProficiencies || []);
    const bg = (D().backgrounds || []).find((b) => b.slug === character?.background);
    for (const name of bg?.skillProficiencies || []) {
      const hit = R().skillByName(name);
      if (hit) geuebt.add(hit.key);
    }
    const namen = R().SKILLS.filter((s) => geuebt.has(s.key)).map((s) => s.de);
    if (classSlug === "rogue") namen.push("Diebeswerkzeug");
    return namen;
  }

  function optionenFuer(character, wahl, classSlug) {
    if (wahl.merkmal === "Fachkenntnis") return fachkenntnisOptionen(character, classSlug);
    const eintrag = C()?.MERKMALE[wahl.merkmal];
    const alle = (eintrag?.punkte || []).map(([name]) => name);
    return wahl.nur ? alle.filter((n) => wahl.nur.includes(n)) : alle;
  }

  const schluessel = (classSlug, w, i) => `${classSlug}:${w.level}:${w.merkmal}:${i}`;

  // Alle Wahlen, die dieser Charakter auf seiner jetzigen Stufe offen oder
  // getroffen hat - je Klasseneintrag, damit Multiklassen stimmen.
  function slotsFor(character) {
    const out = [];
    for (const e of R().cappedEntries(character)) {
      const liste = MERKMALSWAHLEN[e.classSlug] || [];
      liste.forEach((w, i) => {
        if (w.level > e.level) return;
        if (w.unterklasse && e.subclass !== w.unterklasse) return;
        const optionen = optionenFuer(character, w, e.classSlug);
        if (!optionen.length) return;
        const key = schluessel(e.classSlug, w, i);
        const gewaehlt = ((character?.featureChoices || {})[key] || []).filter((n) => optionen.includes(n));
        // Nie mehr verlangen, als es ueberhaupt zu waehlen gibt. Sonst
        // blockiert etwa die Fachkenntnis eines frisch dazugenommenen
        // Schurken den Stufenaufstieg, solange der Charakter erst eine
        // Fertigkeitsuebung hat - eine Sackgasse ohne Ausweg.
        const anzahl = Math.min(w.anzahl, optionen.length);
        out.push({
          key, classSlug: e.classSlug, level: w.level, merkmal: w.merkmal,
          anzahl, optionen, gewaehlt,
          titel: C()?.MERKMALE[w.merkmal]?.titel || w.merkmal,
          hinweis: C()?.MERKMALE[w.merkmal]?.hinweis || "",
          beschreibungen: Object.fromEntries((C()?.MERKMALE[w.merkmal]?.punkte || [])),
          offen: Math.max(0, anzahl - gewaehlt.length),
        });
      });
    }
    return out;
  }

  // Eine Wahl darf nicht zweimal dasselbe enthalten, und was auf einer
  // früheren Stufe schon gewählt wurde, ist weg (Metamagie, Anrufungen,
  // Fachkenntnis, Lebensraum). Kampfstil und Paktgabe sind Einzelwahlen.
  function bereitsVergeben(character, slot) {
    const belegt = new Set();
    for (const s of slotsFor(character)) {
      if (s.key === slot.key) continue;
      if (s.classSlug !== slot.classSlug || s.merkmal !== slot.merkmal) continue;
      s.gewaehlt.forEach((n) => belegt.add(n));
    }
    return belegt;
  }

  // Was davon auf den Bogen gehört: "Kampfstil: Verteidigung" statt nur
  // "Kampfstil".
  function featureLines(character) {
    return slotsFor(character)
      .filter((s) => s.gewaehlt.length)
      .map((s) => `${s.merkmal}: ${s.gewaehlt.join(", ")}`);
  }

  // ------------------------------------------------------- Übungen n. Wahl
  // Die Textbausteine im Datensatz auf die Warengruppen von js/startkit.js
  // abbilden. Mehrzahl ("Drei Musikinstrumente") ergibt mehrere Wahlen.
  const ZAHLWORT = { ein: 1, eine: 1, zwei: 2, drei: 3, vier: 4 };
  function deuten(text) {
    const t = String(text || "");
    if (!/Wahl/i.test(t)) return null;
    const zahl = ZAHLWORT[(t.match(/^(Ein|Eine|Zwei|Drei|Vier)\b/i)?.[1] || "ein").toLowerCase()] || 1;
    const gruppen = [];
    if (/Musikinstrument/i.test(t)) gruppen.push("instrument");
    if (/Handwerkszeug/i.test(t)) gruppen.push("artisan");
    if (/Glücksspielset/i.test(t)) gruppen.push("gaming");
    if (/ungewöhnliche Waffe/i.test(t)) gruppen.push("martial");
    if (!gruppen.length) return null;
    return { anzahl: zahl, gruppen, text: t };
  }

  function toolSlots(character) {
    const K = window.DND_STARTKIT;
    if (!K) return [];
    const out = [];
    const sammeln = (herkunft, texte) => {
      (texte || []).forEach((text, i) => {
        const d = deuten(text);
        if (!d) return;
        const optionen = d.gruppen.flatMap((g) => K.groupItems(g));
        if (!optionen.length) return;
        for (let n = 0; n < d.anzahl; n++) {
          const key = `${herkunft}:${i}:${n}`;
          out.push({
            key, herkunft, text: d.text, optionen,
            gewaehlt: (character?.toolChoices || {})[key] || "",
          });
        }
      });
    };
    const erste = R().cappedEntries(character)[0];
    sammeln("class", [...(R().rulesFor(erste?.classSlug)?.tools || []), ...(R().rulesFor(erste?.classSlug)?.weapons || [])]);
    const bg = (D().backgrounds || []).find((b) => b.slug === character?.background);
    sammeln("background", bg?.toolProficiencies || []);
    return out;
  }

  // Die gewählten Übungen als Namen - für den Bogen und die Übersicht.
  function toolNames(character) {
    return toolSlots(character)
      .map((s) => (s.gewaehlt ? R().resolveItem(s.gewaehlt)?.name : ""))
      .filter(Boolean);
  }

  // ------------------------------------------------------- Drachenabstammung
  function ancestrySlot(character) {
    const race = (D().races || []).find((r) => r.slug === character?.race);
    if (!race || !/dragonborn/.test(race.slug)) return null;
    const eintrag = C()?.MERKMALE["Odemwaffe"];
    return {
      titel: eintrag?.titel || "Drachenabstammung",
      hinweis: eintrag?.hinweis || "",
      optionen: (eintrag?.punkte || []).map(([name, text]) => ({ name, text })),
      gewaehlt: character?.draconicAncestry || "",
    };
  }
  // Schadensart und Form der Odemwaffe - daraus wird auch die Resistenz.
  function ancestryDetails(character) {
    const slot = ancestrySlot(character);
    if (!slot?.gewaehlt) return null;
    const treffer = slot.optionen.find((o) => o.name === slot.gewaehlt);
    if (!treffer) return null;
    const [schaden, form, rw] = treffer.text.split("·").map((x) => x.trim());
    return { abstammung: treffer.name, schaden, form, rettungswurf: rw };
  }

  window.DND_CHOICEPICK = {
    MERKMALSWAHLEN, slotsFor, optionenFuer, bereitsVergeben, featureLines,
    toolSlots, toolNames, ancestrySlot, ancestryDetails, deuten,
  };
})();
