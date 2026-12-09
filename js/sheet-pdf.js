// Befüllt die echte Charakterbogen-PDF (AcroForm) mit den Werten eines
// Charakters. Kein HTML-Nachbau – die Vorlage ist die vom Nutzer gelieferte
// DE_Character_Sheet.pdf, eingebettet in js/sheet-template.js.
//
// Die Zuordnung der 144 generisch benannten "Check Box n"-Felder wurde
// einmalig über die /Rect-Koordinaten der Widgets ermittelt (jeder Übungspunkt
// sitzt exakt 10pt links neben seinem Fertigkeits-/Rettungswurf-Feld) und ist
// hier als feste Tabelle eingefroren – zur Laufzeit wird nichts geraten.
window.DND_SHEET = (function () {
  const PROF_DOT = {"SAVE_DEX":"Check Box11","ACROBATICS":"Check Box8","SLEIGHT OF HAND":"Check Box9","STEALTH":"Check Box10","SAVE_CON":"Check Box7","PERSUASION":"Check Box2","PERFORMANCE":"Check Box3","DECEPTION":"Check Box5","INTIMIDATE":"Check Box4","SAVE_CHA":"Check Box6","SURVIVAL":"Check Box16","PERCEPTION":"Check Box14","MEDICINE":"Check Box12","INSIGHT":"Check Box13","ANIMAL HANDLING":"Check Box15","SAVE_WIS":"Check Box17","RELIGION":"Check Box23","NATURE":"Check Box22","HISTORY":"Check Box20","ARCANA":"Check Box24","SAVE_INT":"Check Box25","SAVE_STR":"Check Box18","ATHLETICS":"Check Box19","INVESTIGATION":"Check Box21"};

  const SLOT_PIPS = {1:["Check Box52","Check Box46","Check Box40","Check Box37"],2:["Check Box49","Check Box38","Check Box43"],3:["Check Box47","Check Box44","Check Box41"],4:["Check Box50","Check Box53","Check Box39"],5:["Check Box48","Check Box45","Check Box42"],6:["Check Box51","Check Box54"],7:["Check Box55","Check Box56"],8:["Check Box58"],9:["Check Box57"]};

  const ATTUNEMENT_CHK = {1:"Check Box63",2:"Check Box62",3:"Check Box61"};
  const ARMOR_CHK = ["Check Box33","Check Box34","Check Box35","Check Box36"]; // leicht, mittel, schwer, Schild
  const INSPIRATION_CHK = "Check Box1";
  // Das Weisheits-Rettungswurf-Feld trägt in der Vorlage keinen sprechenden
  // Namen – es heißt "Text Field71".
  const WIS_SAVE_FIELD = "Text Field71";

  // Je Zeile: [Grad, Name, Aufwand, Reichweite, Notizen, chkKonzentration, chkRitual, chkMaterial]
  // in visueller Reihenfolge von oben nach unten.
  const SPELL_ROWS = [["SPELL LEVEL","SPELL NAME","CASTING TIME","RANGE","SPELL NOTES","Check Box0","Check Box59","Check Box60"],["SPELL LEVEL0","SPELL NAME0","CASTING TIME0","RANGE0","SPELL NOTES0","Check Box64","Check Box65","Check Box66"],["SPELL LEVEL1","SPELL NAME1","CASTING TIME1","RANGE1","SPELL NOTES1","Check Box67","Check Box68","Check Box69"],["SPELL LEVEL4","SPELL NAME4","CASTING TIME4","RANGE4","SPELL NOTES4","Check Box70","Check Box71","Check Box72"],["SPELL LEVEL3","SPELL NAME3","CASTING TIME3","RANGE3","SPELL NOTES3","Check Box73","Check Box74","Check Box75"],["SPELL LEVEL2","SPELL NAME2","CASTING TIME2","RANGE2","SPELL NOTES2","Check Box76","Check Box77","Check Box78"],["SPELL LEVEL7","SPELL NAME7","CASTING TIME7","RANGE7","SPELL NOTES7","Check Box79","Check Box80","Check Box81"],["SPELL LEVEL6","SPELL NAME6","CASTING TIME6","RANGE6","SPELL NOTES6","Check Box85","Check Box86","Check Box87"],["SPELL LEVEL5","SPELL NAME5","CASTING TIME5","RANGE5","SPELL NOTES5","Check Box82","Check Box83","Check Box84"],["SPELL LEVEL10","SPELL NAME10","CASTING TIME10","RANGE10","SPELL NOTES10","Check Box88","Check Box89","Check Box90"],["SPELL LEVEL9","SPELL NAME9","CASTING TIME9","RANGE9","SPELL NOTES9","Check Box91","Check Box92","Check Box93"],["SPELL LEVEL8","SPELL NAME8","CASTING TIME8","RANGE8","SPELL NOTES8","Check Box94","Check Box95","Check Box96"],["SPELL LEVEL13","SPELL NAME13","CASTING TIME13","RANGE13","SPELL NOTES13","Check Box97","Check Box98","Check Box99"],["SPELL LEVEL12","SPELL NAME12","CASTING TIME12","RANGE12","SPELL NOTES12","Check Box100","Check Box101","Check Box102"],["SPELL LEVEL11","SPELL NAME11","CASTING TIME11","RANGE11","SPELL NOTES11","Check Box103","Check Box104","Check Box105"],["SPELL LEVEL16","SPELL NAME16","CASTING TIME16","RANGE16","SPELL NOTES16","Check Box106","Check Box107","Check Box108"],["SPELL LEVEL15","SPELL NAME15","CASTING TIME15","RANGE15","SPELL NOTES15","Check Box109","Check Box110","Check Box111"],["SPELL LEVEL14","SPELL NAME14","CASTING TIME14","RANGE14","SPELL NOTES14","Check Box112","Check Box113","Check Box114"],["SPELL LEVEL19","SPELL NAME19","CASTING TIME19","RANGE19","SPELL NOTES19","Check Box115","Check Box116","Check Box117"],["SPELL LEVEL18","SPELL NAME18","CASTING TIME18","RANGE18","SPELL NOTES18","Check Box118","Check Box119","Check Box120"],["SPELL LEVEL17","SPELL NAME17","CASTING TIME17","RANGE17","SPELL NOTES17","Check Box121","Check Box122","Check Box123"],["SPELL LEVEL22","SPELL NAME22","CASTING TIME22","RANGE22","SPELL NOTES22","Check Box124","Check Box125","Check Box126"],["SPELL LEVEL21","SPELL NAME21","CASTING TIME21","RANGE21","SPELL NOTES21","Check Box127","Check Box128","Check Box129"],["SPELL LEVEL20","SPELL NAME20","CASTING TIME20","RANGE20","SPELL NOTES20","Check Box130","Check Box131","Check Box132"],["SPELL LEVEL25","SPELL NAME25","CASTING TIME25","RANGE25","SPELL NOTES25","Check Box133","Check Box134","Check Box135"],["SPELL LEVEL24","SPELL NAME24","CASTING TIME24","RANGE24","SPELL NOTES24","Check Box136","Check Box137","Check Box138"],["SPELL LEVEL23","SPELL NAME23","CASTING TIME23","RANGE23","SPELL NOTES23","Check Box139","Check Box140","Check Box141"],["SPELL LEVEL28","SPELL NAME28","CASTING TIME28","RANGE28","SPELL NOTES28","Check Box142","Check Box143","Check Box144"],["SPELL LEVEL27","SPELL NAME27","CASTING TIME27","RANGE27","SPELL NOTES27","Check Box145","Check Box146","Check Box147"],["SPELL LEVEL26","SPELL NAME26","CASTING TIME26","RANGE26","SPELL NOTES26","Check Box148","Check Box150","Check Box26"]];

  const ABK2KEY = { STR: "strength", DEX: "dexterity", CON: "constitution", INT: "intelligence", WIS: "wisdom", CHA: "charisma" };

  // --- Vorlage + Bibliothek bei Bedarf nachladen (spart ~3,4 MB beim Start) ---
  // Je Quelle wird das Promise gemerkt, nicht nur das <script>-Tag. Sonst sieht
  // ein zweiter, paralleler Aufruf das bereits eingehängte, aber noch NICHT
  // fertig geladene Tag und löst sofort auf - das Skript hat sein Global dann
  // noch nicht gesetzt und ensureDeps wirft fälschlich "nicht verfügbar".
  // Der Play-Screen löst genau das aus (direktes Rendern + debounced Refresh).
  const pending = new Map();
  function loadScript(src) {
    if (pending.has(src)) return pending.get(src);
    const promise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.dataset.lazy = src;
      s.onload = () => resolve();
      s.onerror = () => {
        pending.delete(src); // erneuter Versuch soll möglich bleiben
        reject(new Error(`Konnte ${src} nicht laden`));
      };
      document.head.appendChild(s);
    });
    pending.set(src, promise);
    return promise;
  }
  // Welche Vorlage? Die Beschriftungen des Bogens stecken im Hintergrundbild,
  // nicht in den Feldern - ein englischer Bogen braucht also eine eigene
  // Vorlagendatei. Liegt sie (noch) nicht vor, wird der deutsche Bogen
  // gefüllt: die Feldnamen sind in beiden Dateien dieselben, es fehlt nur die
  // englische Beschriftung. Lieber ein ausgefüllter deutscher Bogen als
  // keiner.
  //
  // Englische Vorlage nachlegen: js/sheet-template-en.js mit
  // `window.DND_SHEET_TEMPLATE_EN = "<base64 der EN_Character_Sheet.pdf>"`,
  // dazu den Eintrag in der ASSETS-Liste von sw.js.
  const VORLAGEN = {
    de: { global: "DND_SHEET_TEMPLATE", datei: "js/sheet-template.js" },
    // Der englische Bogen hat eigene Feldnamen und einen anderen Aufbau -
    // deshalb kommt die Zuordnung (js/sheet-fields-en.js) mit.
    en: {
      global: "DND_SHEET_TEMPLATE_EN", datei: "js/sheet-template-en.js",
      zusatz: { global: "DND_SHEET_FIELDS_EN", datei: "js/sheet-fields-en.js" },
    },
  };
  function vorlageWahl() {
    const en = !!(window.DND_I18N && window.DND_I18N.istEnglisch());
    return en ? VORLAGEN.en : VORLAGEN.de;
  }
  async function ladeVorlage(wahl) {
    if (!window[wahl.global]) {
      try { await loadScript(wahl.datei); } catch { /* gibt es nicht - der Aufrufer entscheidet */ }
    }
    if (!window[wahl.global]) return null;
    // Ohne Feldzuordnung waere die Vorlage nicht zu befuellen - dann lieber
    // den deutschen Bogen.
    if (wahl.zusatz && !window[wahl.zusatz.global]) {
      try { await loadScript(wahl.zusatz.datei); } catch { /* s.o. */ }
      if (!window[wahl.zusatz.global]) return null;
    }
    return window[wahl.global];
  }
  // Welche Vorlage am Ende benutzt wurde - der Bogen-Bildschirm zeigt einen
  // Hinweis, wenn auf Englisch der deutsche Bogen herhalten musste.
  let letzteVorlage = "de";
  async function holeVorlage() {
    const wahl = vorlageWahl();
    let b64 = await ladeVorlage(wahl);
    if (b64) { letzteVorlage = wahl === VORLAGEN.en ? "en" : "de"; return b64; }
    if (wahl !== VORLAGEN.de) {
      b64 = await ladeVorlage(VORLAGEN.de);
      letzteVorlage = "de";
      if (b64) return b64;
    }
    throw new Error("PDF-Vorlage nicht verfügbar");
  }
  async function ensureDeps() {
    if (!window.PDFLib) await loadScript("vendor/pdf-lib.min.js");
    if (!window.PDFLib) throw new Error("pdf-lib nicht verfügbar");
    await holeVorlage();
  }
  // Umgekehrter Weg: aus einem Feldnamen der aktuellen Vorlage den
  // kanonischen machen. Der Speichern-Knopf im Bogen vergleicht die
  // eingetippten Werte mit seiner Tabelle, und die ist auf die deutschen
  // Feldnamen geschrieben. Ohne diese Uebersetzung liefe das Speichern im
  // englischen Bogen ins Leere.
  let umkehrCache = null;
  function kanonischerFeldname(name) {
    if (letzteVorlage !== "en") return name;
    const F = window.DND_SHEET_FIELDS_EN;
    if (!F) return name;
    if (!umkehrCache) {
      umkehrCache = new Map();
      for (const [kanon, en] of Object.entries(F.einfach)) if (!umkehrCache.has(en)) umkehrCache.set(en, kanon);
    }
    return umkehrCache.get(name) || name;
  }

  function base64ToBytes(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  const sgn = (n) => (n >= 0 ? `+${n}` : `${n}`);

  // Darf dieses Schild ueberhaupt zaehlen?
  //
  // Frueher genuegte es, dass irgendwo im Inventar ein Schild lag - dann gab
  // es +2 Ruestungsklasse, auch wenn es unangelegt im Rucksack steckte oder
  // beide Haende am Zweihaender waren. Geprueft wird jetzt:
  //   * angelegt        ein Schild im Gepaeck schuetzt nicht
  //   * Hand frei       eine zweihaendig gefuehrte Waffe belegt beide Haende
  //   * nur eines       zwei Schilde geben nicht +4
  // Fehlende Uebung ist ausdruecklich KEIN Ausschluss: nach den Regeln gilt
  // der Ruestungsschutz auch ungeuebt, man handelt sich nur Nachteile ein.
  // Das wird gemeldet, nicht weggerechnet.
  function shieldCheck(character, profs) {
    const R = window.DND_RULES;
    const inv = character.inventory || [];
    const eintraege = inv.map((entry) => ({ entry, item: R.resolveItem(entry.itemSlug) }))
      .filter((x) => x.item?.stats?.type === "schild");
    const angelegt = eintraege.filter((x) => x.entry.equipped);
    const probleme = [];
    const hinweise = [];

    if (!eintraege.length) return { counts: false, bonus: 0, probleme, hinweise, vorhanden: false };
    if (!angelegt.length) {
      return {
        counts: false, bonus: 0, vorhanden: true, hinweise,
        probleme: ["Das Schild liegt im Gepäck. Angelegt gibt es Rüstungsklasse, im Rucksack nicht."],
      };
    }

    // Zweihaendig gefuehrte Waffe: dann ist keine Hand mehr fuer das Schild
    // frei. "Vielseitig" zaehlt hier nicht - die Waffe LAESST sich zweihaendig
    // fuehren, muss es aber nicht.
    const zweihand = inv
      .map((entry) => ({ entry, item: R.resolveItem(entry.itemSlug) }))
      .find((x) => x.entry.equipped && (x.item?.stats?.properties || []).includes("Zweihändig"));
    if (zweihand) {
      probleme.push(`Beide Hände liegen an „${zweihand.item.name}“ (zweihändig) – daneben lässt sich kein Schild führen.`);
    }

    if (angelegt.length > 1) {
      hinweise.push("Mehr als ein Schild angelegt – es zählt nur das beste.");
    }
    if (!(profs?.armor || []).includes("shield")) {
      hinweise.push("Du bist mit Schilden nicht geübt: Der Schutz gilt trotzdem, aber du hast Nachteil auf Würfe mit Stärke und Geschicklichkeit und kannst nicht zaubern.");
    }

    const bonus = Math.max(...angelegt.map((x) => Number(x.item.stats.armorClass) || 2));
    return { counts: !probleme.length, bonus, vorhanden: true, probleme, hinweise };
  }

  // --- Abgeleitete Werte aus dem Charakter berechnen ---
  // Multiklassen-fähig: `entries` (aus R.classEntries, rückwärtskompatibel
  // aus className/subclass/targetLevel abgeleitet, falls `classes[]` fehlt)
  // ist die alleinige Quelle für Klassen/Stufen. Alle bisherigen Rückgabe-
  // felder (cls, rules, ...) bleiben erhalten und beziehen sich weiterhin auf
  // die ERSTE Klasse, damit views-character.js unverändert funktioniert.
  function derive(character) {
    const LIB = window.DND_LIB, R = window.DND_RULES, D = window.DND_DATA;
    // cappedEntries statt classEntries: die Gesamtstufe ist bei 20 gedeckelt,
    // also duerfen die Klassenstufen, aus denen Trefferpunkte und Merkmale
    // entstehen, nicht darueber hinauslaufen.
    const entries = R.cappedEntries(character);
    const level = entries.length ? R.totalLevel(character) : 1;
    const first = entries[0] || null;
    const cls = first ? D.classes.find((c) => c.slug === first.classSlug) || null : null;
    const race = D.races.find((r) => r.slug === character.race) || null;
    const bg = D.backgrounds.find((b) => b.slug === character.background) || null;
    const rules = first ? R.rulesFor(first.classSlug) || {} : {};
    const pb = LIB.proficiencyBonus(level);

    // Attributswerte inkl. Volksboni und Attributssteigerungen (ASI). Der
    // reguläre Weg über ASI kann einen Wert nie über 20 heben.
    // Halbtalente ("Schauspieler": Charisma +1) zaehlen wie eine Steigerung -
    // auch sie kommen nie ueber 20.
    // Nur Steigerungen und Talente von Stufen, die der Charakter jetzt auch
    // hat: sonst wirkte die Wahl einer Stufe 16 weiter, nachdem der
    // Stufenregler auf 4 gestellt wurde.
    // Das Volk kommt mit hinein: der Mensch in der Variante bringt einen
    // Talent-Slot mit, der an keiner Klassenstufe haengt.
    const gueltigeSlots = R.slotKeysFor(entries, character.race);
    const asiBonus = R.asiBonusTotals(character.asiChoices, gueltigeSlots);
    const featBonus = R.featBonusTotals(character.featChoices, gueltigeSlots);
    // Volksboni: die festen aus dem Datensatz plus die frei gewaehlten
    // (Halbelf: zwei Attribute nach Wahl +1).
    const raceBonus = R.raceAbilityTotals(race, character.raceAbilityChoices);
    const scores = {};
    for (const a of R.ABILITIES) {
      const base = (character.abilities?.[a.abk.toLowerCase()] ?? character.abilities?.[a.key] ?? 10) + (raceBonus[a.key] || 0);
      scores[a.key] = R.finalAbilityScore(a.key, base, (asiBonus[a.key] || 0) + (featBonus[a.key] || 0), entries);
    }
    const mod = (k) => LIB.abilityMod(scores[k]);

    // Rettungswurf-Übungen kommen nur aus der ERSTEN Klasse (5e-Regel).
    const saveProfs = new Set(rules.savingThrows || cls?.savingThrowProficiencies || []);
    const skillProfs = new Set(character.skillProficiencies || []);
    for (const s of bg?.skillProficiencies || []) {
      const hit = R.skillByName(s);
      if (hit) skillProfs.add(hit.key);
    }

    // Übungen: volle Übungen der ersten Klasse + reduzierte Multiklassen-
    // Übungen jeder weiteren Klasse (MULTICLASS_PROFS), nie Schwere Rüstung.
    const armorProfs = new Set(rules.armor || []);
    const weaponProfs = new Set(rules.weapons || []);
    // Dazu die Uebungen aus dem Volk (Elfen-Waffentraining, Zwergische
    // Kampfausbildung, Ruestungsuebung des Bergzwergs).
    const volksUebung = R.raceProficiencies(character.race);
    volksUebung.weapons.forEach((w) => weaponProfs.add(w));
    volksUebung.armor.forEach((a) => armorProfs.add(a));
    // "Drei Musikinstrumente nach Wahl" wird durch die drei benannten
    // Instrumente ersetzt, sobald sie gewaehlt sind.
    // "Drei Musikinstrumente nach Wahl" wird durch die drei benannten
    // Instrumente ersetzt, sobald sie gewaehlt sind. Die Werkzeuguebungen des
    // HINTERGRUNDS kamen bisher gar nicht auf den Bogen - ein Soldat war laut
    // Regelwerk mit Landfahrzeugen geuebt, laut Bogen mit nichts.
    const ohneWahltext = (liste) => (liste || []).filter((t) => !window.DND_CHOICEPICK?.deuten(t));
    const toolProfs = new Set([...ohneWahltext(rules.tools), ...ohneWahltext(bg?.toolProficiencies)]);
    for (const name of window.DND_CHOICEPICK?.toolNames(character) || []) toolProfs.add(name);
    for (let i = 1; i < entries.length; i++) {
      const mc = R.MULTICLASS_PROFS[entries[i].classSlug];
      if (!mc) continue;
      (mc.armor || []).forEach((a) => armorProfs.add(a));
      (mc.weapons || []).forEach((w) => weaponProfs.add(w));
      (mc.tools || []).forEach((t) => toolProfs.add(t));
    }
    const combinedProfs = { armor: [...armorProfs], weapons: [...weaponProfs], tools: [...toolProfs] };

    // Trefferwuerfel und Konstitution plus alles, was je Stufe obendrauf
    // kommt: "Robust", Zwergenzaehigkeit, Drachenzaehigkeit. Die Rechnung
    // steht in R.maxHpFor() - vorher stand sie hier und an zwei weiteren
    // Stellen getrennt, und die liefen auseinander.
    const hp = R.maxHpFor(character, entries, mod("constitution"));
    const chosenFeats = R.featsOf(character.featChoices, gueltigeSlots);
    // Merkmale plus die getroffenen Wahlen: auf dem Bogen soll "Kampfstil:
    // Verteidigung" stehen, nicht nur "Kampfstil".
    const features = LIB.deriveFeatures(entries, character.levelChoices);
    // Stufenabhaengige Werte an den Merkmalsnamen haengen: auf dem Bogen soll
    // "Hinterhältiger Angriff: 3W6" stehen, nicht nur der Name - der Schaden
    // ist ja gerade das, wonach man im Kampf sucht.
    const skaliert = R.classScaling(entries);
    for (const [merkmal, wert] of Object.entries(skaliert)) {
      const idx = features.findIndex((f) => f === merkmal);
      if (idx < 0) continue;
      // Fuehrt der Datensatz die Steigerung schon als eigene Merkmale
      // ("Bardische Inspiration (W10)"), waere unsere Zeile eine zweite
      // Wahrheit daneben - dann bleibt es beim blossen Namen.
      if (features.some((f) => f.startsWith(merkmal + " ("))) continue;
      features[idx] = `${merkmal}: ${wert}`;
    }
    const wahlen = window.DND_CHOICEPICK?.featureLines(character) || [];
    for (const zeile of wahlen) {
      const merkmal = zeile.split(":")[0];
      const idx = features.findIndex((f) => f === merkmal);
      if (idx >= 0) features[idx] = zeile;      // benannte Fassung ersetzt die nackte
      else features.push(zeile);
    }
    const drache = window.DND_CHOICEPICK?.ancestryDetails(character);
    if (drache) {
      const zeile = `Odemwaffe (${drache.abstammung}): ${drache.schaden}, ${drache.form}, ${drache.rettungswurf}`;
      const idx = features.findIndex((f) => f === "Odemwaffe");
      if (idx >= 0) features[idx] = zeile; else features.push(zeile);
      features.push(`Schadensresistenz: ${drache.schaden}`);
    }
    const snapshot = { level, proficiencyBonus: pb, hitPoints: hp, features, knownSpellSlugs: character.knownSpellIds || [] };
    const bewegungsabzug = R.armorSpeedPenalty(character, scores.strength);
    // Belastung durch das getragene Gewicht - die Traglastanzeige rechnet sie
    // ohnehin aus und warnt davor; jetzt zieht die Bewegungsrate auch mit.
    const belastung = R.encumbrance(character, scores.strength, race?.size);

    // Rüstungsklasse - gerechnet wird sie in R.armorClass, damit sie nur an
    // einer Stelle steht (der Bogen, die Werteleiste und die Gruppenübersicht
    // zeigen alle dieselbe Zahl).
    //
    // Beim Schild wurde frueher nur gefragt, ob eines im Inventar LIEGT -
    // nicht, ob es angelegt ist, ob man damit geuebt ist und ob ueberhaupt
    // eine Hand frei ist. Ein Schild im Rucksack gab also +2 Ruestungsklasse.
    // `shieldCheck` prueft das und sagt auch, woran es scheitert.
    const shield = shieldCheck(character, combinedProfs);
    const acKampfstile = (window.DND_CHOICEPICK?.featureLines(character) || [])
      .filter((z) => z.startsWith("Kampfstil: "))
      .map((z) => z.slice("Kampfstil: ".length).trim());
    const rk = R.armorClass(character, {
      mods: { dexterity: mod("dexterity"), constitution: mod("constitution"), wisdom: mod("wisdom") },
      entries, kampfstile: acKampfstile,
      schildBonus: shield.counts ? shield.bonus : 0,
    });
    const ac = rk.wert;
    // Kampfkunst des Moenchs gilt nur ohne Ruestung und ohne Schild.
    const ohneRuestung = !rk.ruestung && !shield.counts;
    const initiative = R.initiativeBonus(character, mod("dexterity"), pb, chosenFeats.map((f) => f.feat.slug));

    // Zauberwirken: bei genau einer Klasse exakt wie bisher (auch der
    // Sonderfall reiner Hexenmeister, dessen Paktplätze direkt in den
    // LVLn-TOTAL-Feldern erscheinen). Bei mehreren Klassen wird die
    // kombinierte Multiklassen-Zauberplatz-Tabelle verwendet und die
    // Paktmagie des Hexenmeisters separat geführt (die echte 5e-Regel: sie
    // zählt nicht in die kombinierten Plätze hinein).
    let slots, pact = null;
    if (entries.length <= 1) {
      // Die Unterklasse mitgeben: beim Orden der ruchlosen Seele steckt das
      // Zauberwirken in ihr, nicht in der Klasse.
      slots = first ? R.spellSlotsFor(first.classSlug, first.level, first.subclass) : new Array(9).fill(0);
    } else {
      slots = R.multiclassSpellSlots(entries);
      pact = R.pactSlots(entries);
    }

    // Alle zauberwirkenden Klassen mit eigenem SG/Angriffsbonus (für die
    // Merkmalszeile bei mehreren Zauberklassen) - inkl. Hexenmeister.
    const casterDetails = entries
      .map((e) => {
        const er = R.rulesFor(e.classSlug);
        if (!er?.caster) return null;
        const name = (D.classes.find((c) => c.slug === e.classSlug) || {}).name || e.classSlug;
        const abilityMod = mod(er.caster.ability);
        return { classSlug: e.classSlug, name, ability: er.caster.ability, dc: 8 + pb + abilityMod, attack: pb + abilityMod, level: e.level };
      })
      .filter(Boolean);

    // Für Kopfzeilen-Felder (SPELLCASTING ABILITY/MOD/SG/Angriff), die es nur
    // einmal auf dem Bogen gibt: die Klasse mit den meisten Zaubererstufen,
    // Hexenmeister nur falls er die einzige zauberwirkende Klasse ist.
    const primaryCaster =
      casterDetails.filter((c) => c.classSlug !== "warlock").sort((a, b) => b.level - a.level)[0] ||
      casterDetails.find((c) => c.classSlug === "warlock") || null;
    const castAbility = primaryCaster?.ability || null;
    const castMod = castAbility ? mod(castAbility) : 0;

    // Bei nur einer Klasse genügt der Name (die Stufe steht schon im
    // "Level"-Feld); erst bei echtem Multiklassen wird sie je Klasse angehängt.
    const classLine = entries
      .map((e) => {
        const name = (D.classes.find((c) => c.slug === e.classSlug) || {}).name || e.classSlug;
        return entries.length > 1 ? `${name} ${e.level}` : name;
      })
      .join(" / ");
    const subclassLine = entries
      .map((e) => (D.classes.find((c) => c.slug === e.classSlug)?.subclasses || []).find((s) => s.slug === e.subclass)?.name || null)
      .filter(Boolean)
      .join(" / ");
    const hitDiceLine = entries.map((e) => `${e.level}d${R.hitDieFor(e.classSlug)}`).join(" + ");

    const base = {
      level, cls, race, bg, rules, pb, scores, mod, saveProfs, skillProfs, snapshot,
      ac, acKontext: { entries, kampfstile: acKampfstile, schildBonus: shield.counts ? shield.bonus : 0 },
      caster: primaryCaster ? { ability: primaryCaster.ability } : null, castAbility, castMod,
      spellSaveDc: castAbility ? 8 + pb + castMod : null,
      spellAttack: castAbility ? pb + castMod : null,
      slots,
      // Hoechster Zaubergrad, den der Charakter JETZT wirken kann - aus den
      // tatsaechlichen Plaetzen, damit Multiklassen und die separat gefuehrte
      // Paktmagie des Hexenmeisters beide zaehlen. Der Assistent laesst
      // bewusst alle Zauber bis Stufe 20 auswaehlen; auf den Bogen gehoert
      // nur, was auf dieser Stufe auch wirkbar ist.
      maxSpellLevel: Math.max(
        slots.reduce((m, count, i) => (count > 0 ? i + 1 : m), 0),
        pact?.level || 0,
        // Mystische Arkana: ein Hexenmeister ab Stufe 11 wirkt Grad 6 bis 9,
        // obwohl seine Paktplaetze bei Grad 5 stehenbleiben.
        ...entries.map((e) => R.maxSpellLevelFor(e.classSlug, e.level)),
      ),
      passivePerception: 10 + mod("wisdom") + R.skillProficiencyBonus(character, "perception", pb, skillProfs),
      // Bewegungsrate in Metern. Die Datensaetze fuehren sie in Fuss; hier ist
      // die einzige Stelle, an der umgerechnet wird - alles Weitere (Bogen,
      // Anzeige, Ueberschreibungen) rechnet danach metrisch.
      // Schwere Ruestung ohne die noetige Staerke kostet 3 m.
      speed: Math.max(0, R.metersFromFeet(race?.speed) - bewegungsabzug.abzug - belastung.abzug),
      speedBasis: R.metersFromFeet(race?.speed), bewegungsabzug, belastung,
      // Neu (additiv, Multiklassen):
      entries, combinedProfs, casterDetails, pact, classLine, subclassLine, hitDiceLine,
      chosenFeats, shield, ohneRuestung, initiative,
    };
    return applyOverrides(base, character);
  }

  // --- Von Hand gesetzte Werte -------------------------------------------
  // Fast alles auf dem Bogen ist ABGELEITET: Ruestungsklasse aus der Ruestung,
  // Uebungsbonus aus der Stufe, Rettungswuerfe aus Attribut und Uebung. Wer so
  // einen Wert ueberschreibt, umgeht die Regeln - manchmal aber zu Recht
  // (Hausregel, ein magischer Gegenstand, den die App nicht kennt, ein Fehler
  // in unseren Daten). Deshalb: moeglich, aber nur nach ausdruecklicher
  // Bestaetigung und sichtbar als Abweichung markiert (js/views-character.js).
  //
  // Die Ueberschreibungen greifen ganz am Ende, damit alles davor unveraendert
  // aus den Regeln kommt und eine entfernte Ueberschreibung sofort wieder den
  // regelkonformen Wert zeigt.
  //
  // `maxHp` steht bewusst NICHT hier: Trefferpunkte liegen direkt am Charakter
  // (character.hp) und sind ganz normal veraenderbar, keine abgeleitete Groesse.
  const OVERRIDE_KEYS = ["ac", "pb", "speed", "initiative", "passivePerception", "spellSaveDc", "spellAttack"];

  function applyOverrides(base, character) {
    const R = window.DND_RULES;
    const ov = character?.overrides;
    if (!ov || typeof ov !== "object") return base;
    const d = { ...base };

    if (ov.scores && typeof ov.scores === "object") {
      d.scores = { ...d.scores };
      for (const [key, value] of Object.entries(ov.scores)) {
        const n = Number(value);
        if (Number.isFinite(n)) d.scores[key] = n;
      }
      // Modifikator, Rettungswuerfe und Fertigkeiten haengen an den Werten und
      // muessen mitziehen - sonst stuenden auf dem Bogen Zahlen, die nicht
      // zueinander passen.
      d.mod = (key) => window.DND_LIB.abilityMod(d.scores[key] ?? 10);

      // Und alles, was an einem Modifikator haengt, muss mitziehen. Bisher
      // wurde nur die passive Wahrnehmung nachgerechnet - wer seine
      // Geschicklichkeit ueberschrieb, behielt deshalb die alte
      // Ruestungsklasse, und wer sein Zauberattribut ueberschrieb, den alten
      // Zauber-SG. Auf dem Bogen standen dann Zahlen, die nicht zueinander
      // passten.
      // Die Ruestungsklasse wird neu gerechnet, nicht nachkorrigiert: wie oft
      // ein Attribut in ihr steckt, haengt von der Ruestung ab. Schwere
      // Ruestung kennt die Geschicklichkeit gar nicht, die Ungepanzerte
      // Verteidigung des Barbaren dafuer zusaetzlich die Konstitution.
      d.ac = window.DND_RULES.armorClass(character, {
        mods: { dexterity: d.mod("dexterity"), constitution: d.mod("constitution"), wisdom: d.mod("wisdom") },
        ...(base.acKontext || {}),
      }).wert;
      // Dasselbe fuer die Bewegungsrate: ob die Staerke fuer die schwere
      // Ruestung reicht, haengt am (jetzt geaenderten) Staerkewert.
      if (base.speedBasis != null) {
        d.bewegungsabzug = window.DND_RULES.armorSpeedPenalty(character, d.scores.strength);
        d.belastung = window.DND_RULES.encumbrance(character, d.scores.strength, base.race?.size);
        d.speed = Math.max(0, base.speedBasis - d.bewegungsabzug.abzug - d.belastung.abzug);
      }
      if (d.castAbility) {
        d.castMod = d.mod(d.castAbility);
        d.spellSaveDc = 8 + d.pb + d.castMod;
        d.spellAttack = d.pb + d.castMod;
      }
      d.initiative = R.initiativeBonus(character, d.mod("dexterity"), d.pb, (base.chosenFeats || []).map((f) => f.feat.slug));
      d.casterDetails = (base.casterDetails || []).map((c) => {
        const m = d.mod(c.ability);
        return { ...c, dc: 8 + d.pb + m, attack: d.pb + m };
      });
    }
    for (const key of OVERRIDE_KEYS) {
      const n = Number(ov[key]);
      if (ov[key] != null && ov[key] !== "" && Number.isFinite(n)) d[key] = n;
    }
    // Was aus den Modifikatoren folgt, danach neu rechnen - sonst passte die
    // passive Wahrnehmung nicht mehr zur ueberschriebenen Weisheit.
    if (ov.passivePerception == null || ov.passivePerception === "" || !Number.isFinite(Number(ov.passivePerception))) {
      d.passivePerception = 10 + d.mod("wisdom")
        + R.skillProficiencyBonus(character, "perception", d.pb, d.skillProfs);
    }
    d.overridden = new Set([
      ...Object.keys(ov.scores || {}).map((k) => `scores.${k}`),
      ...OVERRIDE_KEYS.filter((k) => ov[k] != null && ov[k] !== ""),
    ]);
    return d;
  }

  // --- Formular befüllen ---
  // `opts.values` ueberschreibt einzelne Felder nach dem Befuellen - so
  // landet im Download genau das, was gerade im Bogen auf dem Bildschirm
  // steht (js/sheet-view.js liefert die Werte).
  async function fillSheet(character, opts = {}) {
    await ensureDeps();
    const { PDFDocument } = window.PDFLib;
    const R = window.DND_RULES, D = window.DND_DATA;
    const doc = await PDFDocument.load(base64ToBytes(await holeVorlage()));
    const form = doc.getForm();
    const d = derive(character);

    // Gesammelt statt sofort geschrieben.
    //
    // Der englische Bogen hat andere Feldnamen UND einen anderen Aufbau: drei
    // Waffenzeilen statt sechs, Zauberlisten nach Grad statt dreissig freier
    // Zeilen, eine Zeile fuer Klasse und Stufe statt drei Felder. Wuerde hier
    // direkt ins Formular geschrieben, muesste jede der rund hundert
    // Schreibstellen beide Faelle kennen. Stattdessen sammeln sie unter den
    // KANONISCHEN Namen (denen der deutschen Vorlage), und ganz am Ende
    // traegt sie entweder `schreibeDeutsch` eins zu eins ein oder
    // `schreibeEnglisch` ueber die Zuordnung aus js/sheet-fields-en.js.
    const gesammelt = new Map();
    const gehakt = new Map();
    const set = (name, value) => { if (name) gesammelt.set(name, value == null ? "" : String(value)); };
    const check = (name, on) => { if (name) gehakt.set(name, !!on); };
    const text = (feld, wert) => {
      if (!feld) return;
      try { form.getTextField(feld).setText(wert == null ? "" : String(wert)); } catch { /* Feld fehlt in der Vorlage */ }
    };
    const hake = (feld, on) => {
      if (!feld) return;
      try { const f = form.getCheckBox(feld); on ? f.check() : f.uncheck(); } catch { /* dito */ }
    };

    // Erst alles leeren, dann fuellen.
    //
    // Die Vorlage bringt Beispielwerte mit ("WEAPON", "NAME", "CLASS",
    // "1234567895123" ...). Sie sitzen nicht am Feld selbst, sondern an dessen
    // Widget-Kindern (/Kids -> /V). setText() schreibt nur das /V des
    // Elternfeldes und erzeugt das Erscheinungsbild neu - das SIEHT dann
    // richtig aus, aber die Formulardaten bleiben stehen. In einem anderen
    // Betrachter (oder in unserer eigenen Bogenansicht, die die Felder als
    // echte Eingabefelder rendert) tauchen die Beispiele wieder auf.
    //
    // Deshalb: einmal ueber alle Felder UND ihre Widgets, beide leeren.
    const { PDFName } = window.PDFLib;
    for (const field of form.getFields()) {
      try {
        if (typeof field.setText === "function") field.setText("");
        else if (typeof field.uncheck === "function") field.uncheck();
      } catch { /* Feldtyp, den wir nicht befuellen - dann bleibt er, wie er ist */ }
      // Der eigentliche Punkt: den Wert auch an den Kindern loeschen.
      try {
        for (const widget of field.acroField.getWidgets()) widget.dict.delete(PDFName.of("V"));
      } catch { /* ohne Widgets gibt es auch nichts zu leeren */ }
    }

    // Kopfzeile
    set("Name", character.name);
    set("Class", d.classLine || d.cls?.name || "");
    set("Subclass", d.subclassLine || "");
    set("Level", d.level);
    set("Background", d.bg?.name || "");
    set("Species", d.race?.name || "");
    set("Alignment", character.alignment || "");
    set("XP Points", character.xp ?? "");
    set("SIZE", d.race?.size || "");

    // Attribute + Rettungswürfe
    for (const a of R.ABILITIES) {
      set(`${a.abk} SCORE`, d.scores[a.key]);
      set(`${a.abk} MOD`, sgn(d.mod(a.key)));
      const prof = d.saveProfs.has(a.key);
      const saveField = a.abk === "WIS" ? WIS_SAVE_FIELD : `${a.abk} SAVE`;
      set(saveField, sgn(d.mod(a.key) + (prof ? d.pb : 0)));
      check(PROF_DOT[`SAVE_${a.abk}`], prof);
    }

    // Fertigkeiten. Nicht stur "geuebt oder nicht": Fachkenntnis verdoppelt
    // den Uebungsbonus, Vielseitigkeit und Bemerkenswerter Athlet geben die
    // Haelfte auf Proben ohne Uebung - siehe R.skillProficiencyBonus.
    for (const s of R.SKILLS) {
      const prof = d.skillProfs.has(s.key);
      set(s.pdf, sgn(d.mod(s.ability) + R.skillProficiencyBonus(character, s.key, d.pb, d.skillProfs)));
      // Der Punkt am Rand meint weiterhin "geuebt". Fachkenntnis steckt in
      // der Zahl daneben; ein zweiter Punkt ist im Bogen nicht vorgesehen.
      check(PROF_DOT[s.pdf], prof);
    }

    // Kampfwerte
    set("PROF BONUS", sgn(d.pb));
    set("Armor Class", d.ac);
    // d.initiative statt des blossen GE-Modifikators: nur so erscheinen
    // "Wachsam", Vielseitigkeit und eine bewusste Ueberschreibung im Bogen.
    set("init", sgn(d.initiative ?? d.mod("dexterity")));
    // d.speed statt d.race.speed: nur so wirkt eine bewusste Abweichung, die
    // ueber den Speichern-Knopf im Bogen gesetzt wurde, auch im Bogen.
    set("SPEED", d.speed == null ? "" : R.formatMeters(d.speed));
    set("PASSIVE PERCEPTION", d.passivePerception);
    const maxHp = character.hp?.max ?? d.snapshot.hitPoints;
    set("Max HP", maxHp);
    set("Current HP", character.hp?.current ?? maxHp);
    set("Temp HP", character.hp?.temp || "");
    set("Max HD", d.hitDiceLine || `${d.level}d${d.cls?.hitDie || 8}`);
    set("Spent HD", character.spentHitDice || "");
    check(INSPIRATION_CHK, !!character.inspiration);

    // Todesrettungswürfe
    const ds = character.deathSaves || { successes: 0, failures: 0 };
    ["SUCCESS LEFT L chk", "SUCCESS CTR chk", "SUCCESS RIGHT chk"].forEach((n, i) => check(n, i < (ds.successes || 0)));
    ["FAILURE LEFT chk", "FAILURE CTR chk", "FAILURE RIGHT chk"].forEach((n, i) => check(n, i < (ds.failures || 0)));

    // Übungen (erste Klasse voll + reduzierte Multiklassen-Übungen weiterer
    // Klassen, bereits in d.combinedProfs zusammengeführt)
    const armor = new Set(d.combinedProfs.armor);
    ["light", "medium", "heavy", "shield"].forEach((k, i) => check(ARMOR_CHK[i], armor.has(k)));
    check("shield chk", armor.has("shield"));
    set("WEAPON PROF", d.combinedProfs.weapons.join(", "));
    // Fachkenntnis auf einem Werkzeug (beim Schurken das Diebeswerkzeug)
    // hat im Bogen kein eigenes Feld - sie steht deshalb am Namen.
    const werkzeugFach = R.expertiseTools(character);
    set("TOOL PROF", d.combinedProfs.tools
      .map((t) => (werkzeugFach.has(t) ? `${t} (Fachkenntnis)` : t)).join(", "));
    set("LANGUAGES", (character.languages || []).join(", "));

    // Merkmale (alle Klassen + Unterklassen), plus bei mehreren Zauber-
    // klassen eine Zeile mit deren einzelnen SG/Angriffsboni, und bei
    // Paktmagie neben anderem Zauberwirken eine eigene Zeile dafür.
    const extraLines = [];
    if (d.casterDetails.length > 1) {
      extraLines.push("Zauber-SG: " + d.casterDetails.map((c) => `${c.name} ${c.dc} (${sgn(c.attack)})`).join(", "));
    }
    if (d.pact) extraLines.push(`Paktmagie: ${d.pact.count} Plätze Grad ${d.pact.level} (separat von obigen Zauberplätzen)`);
    const feats = [...(d.snapshot.features || []), ...extraLines];
    const half = Math.ceil(feats.length / 2);
    set("CLASS FEATURES 1", feats.slice(0, half).join("\n"));
    set("CLASS FEATURES 2", feats.slice(half).join("\n"));
    set("SPECIES TRAITS", (d.race?.traits || []).join("\n"));
    // Talente: Name, bei Halbtalenten mit dem gewaehlten Attribut dahinter.
    set("FEATS", d.chosenFeats
      .map((f) => f.feat.name + (f.ability
        ? ` (${R.ABILITIES.find((a) => a.key === f.ability)?.de || f.ability} +1)` : ""))
      .join("\n"));

    // Waffen. Die Vorlage hat sechs Zeilen; die letzte bleibt fuer den
    // unbewaffneten Angriff frei, denn den hat jeder Charakter immer dabei
    // und er stand bisher nirgends auf dem Bogen. Nur wer sechs oder mehr
    // Waffen mit sich fuehrt, verdraengt ihn - dann ist die Zeile fuer eine
    // echte Waffe nuetzlicher.
    const WAFFENZEILEN = 6;
    const weapons = (character.inventory || [])
      .map((e) => ({ entry: e, item: R.resolveItem(e.itemSlug) }))
      .filter((x) => x.item?.category === "Waffe")
      .slice(0, WAFFENZEILEN);
    // Angriffsbonus, Schaden und Notizen rechnet R.weaponLine - eine Stelle
    // fuer alle Sonderfaelle (Fernkampf, Finesse, Kampfkunst, vielseitig,
    // magischer Bonus, Kampfstile).
    const monkLevel = R.classEntries(character).find((e) => e.classSlug === "monk")?.level || 0;
    const kampfstile = (window.DND_CHOICEPICK?.featureLines(character) || [])
      .filter((z) => z.startsWith("Kampfstil: "))
      .map((z) => z.slice("Kampfstil: ".length).trim());
    const waffenKontext = {
      mods: { strength: d.mod("strength"), dexterity: d.mod("dexterity") },
      pb: d.pb, monkLevel, kampfstile,
      uebungen: d.combinedProfs.weapons,
      ohneRuestung: d.ohneRuestung,
    };
    weapons.forEach(({ item }, i) => {
      const n = i + 1;
      const zeile = R.weaponLine(item, waffenKontext);
      set(`NAME - WEAPON ${n}`, zeile.name);
      set(`BONUS/DC - WEAPON ${n}`, sgn(zeile.attackBonus));
      set(`DAMAGE/TYPE - WEAPON ${n}`, zeile.damage);
      set(`NOTES - WEAPON ${n}`, zeile.note);
    });
    if (weapons.length < WAFFENZEILEN) {
      const u = R.unarmedStrike(character, {
        strength: d.mod("strength"), dexterity: d.mod("dexterity"), pb: d.pb,
        ohneRuestung: d.ohneRuestung,
        kneipenschlaeger: d.chosenFeats.some((f) => f.feat.slug === "tavern-brawler"),
      });
      const n = weapons.length + 1;
      set(`NAME - WEAPON ${n}`, u.name);
      set(`BONUS/DC - WEAPON ${n}`, sgn(u.attackBonus));
      set(`DAMAGE/TYPE - WEAPON ${n}`, u.damage);
      set(`NOTES - WEAPON ${n}`, u.note);
    }

    // Zauberwirken
    if (d.castAbility) {
      const abk = R.ABILITIES.find((a) => a.key === d.castAbility);
      set("SPELLCASTING ABILITY", abk?.de || "");
      set("SPELLCASTING MOD", sgn(d.castMod));
      set("SPELL SAVE DC", d.spellSaveDc);
      set("SPELL ATTACK BONUS", sgn(d.spellAttack));
      for (let lvl = 1; lvl <= 9; lvl++) {
        const total = d.slots[lvl - 1] || 0;
        set(`LVL${lvl} TOTAL`, total || "");
        const used = character.spellSlots?.[lvl] || 0;
        (SLOT_PIPS[lvl] || []).forEach((cb, i) => check(cb, i < used));
      }
    }

    // Zauberliste: Zaubertricks zuerst, danach nach Grad sortiert.
    //
    // Nur was auf dieser Stufe wirkbar ist. Im Assistenten laesst sich der
    // gesamte Vorrat bis Stufe 20 vormerken - auf dem Bogen stuenden sonst
    // Zauber, fuer die es noch gar keinen Platz gibt, und verdraengten dabei
    // die tatsaechlich nutzbaren aus den begrenzten Zeilen.
    //
    // Auf den Bogen gehoert, was VORBEREITET ist - nicht der ganze Vorrat.
    // R.activeSpells() nimmt dafuer die Auswahl des Charakters und haelt sich
    // dabei an die Kappen der jeweiligen Klasse. Fehlt die Auswahl (aelterer
    // Datensatz), verhaelt es sich wie bisher: alles Wirkbare aus dem Vorrat.
    const known = R.activeSpells(character, {
      intelligence: d.mod("intelligence"), wisdom: d.mod("wisdom"), charisma: d.mod("charisma"),
    });
    known.slice(0, SPELL_ROWS.length).forEach((sp, i) => {
      const [lvlF, nameF, timeF, rangeF, notesF, conc, ritual, material] = SPELL_ROWS[i];
      set(lvlF, sp.level === 0 ? "Z" : sp.level);
      set(nameF, sp.name);
      set(timeF, sp.castingTime);
      set(rangeF, sp.range);
      set(notesF, sp.duration);
      check(conc, /Konzentration|Concentration/i.test(sp.duration || ""));
      // Das Ritual-Kaestchen blieb bisher immer leer ("data.js fuehrt kein
      // Ritual-Flag") - der Bestand fuehrt es sehr wohl, in `mechanics.rit`,
      // und das Nachschlagen zeigt es auch. Nur der Bogen wusste nichts davon,
      // obwohl gerade dort steht, was man ohne Zauberplatz wirken darf.
      check(ritual, !!sp.mechanics?.rit);
      check(material, /M/.test(sp.components || ""));
    });

    // Ausrüstung, Attunement, Münzen, Rollenspiel
    const equipLines = (character.inventory || []).map((e) => {
      const item = R.resolveItem(e.itemSlug);
      return `${e.quantity > 1 ? e.quantity + "× " : ""}${item?.name || e.name || e.itemSlug}`;
    });
    set("EQUIPMENT", equipLines.join("\n"));
    (character.attunement || []).slice(0, 3).forEach((name, i) => {
      set(`ATTUNMENT ${i + 1}`, name);
      check(ATTUNEMENT_CHK[i + 1], !!name);
    });
    for (const c of ["cp", "sp", "ep", "gp", "pp"]) set(c.toUpperCase(), character.currency?.[c] || "");
    // Persoenliche Angaben mit in das Aussehen-Feld schreiben: der Bogen hat
    // dafuer keine eigenen Kaestchen (nur SIZE, das vom Volk kommt), sonst
    // gingen Geschlecht, Alter, Haarfarbe usw. beim Drucken verloren.
    const traits = [
      ["Geschlecht", character.gender], ["Alter", character.age],
      ["Größe", character.height], ["Gewicht", character.weight],
      ["Augen", character.eyes], ["Haare", character.hair], ["Haut", character.skin],
    ].filter(([, v]) => v && String(v).trim()).map(([k, v]) => `${k}: ${String(v).trim()}`);
    set("APPEARANCE", [traits.join(" · "), character.appearance || ""].filter(Boolean).join("\n"));
    // Die deutsche Vorlage hat fuer Persoenlichkeitsmerkmal, Ideal, Bindung
    // und Makel keine eigenen Kaesten - anders als der englische Bogen. Sie
    // kommen deshalb beschriftet in dasselbe Feld wie die Geschichte, und zwar
    // davor: sie sind die kurzen, am Tisch nachgeschlagenen Angaben.
    const persona = [
      ["Persönlichkeitsmerkmal", character.personalityTrait], ["Ideal", character.ideal],
      ["Bindung", character.bond], ["Makel", character.flaw],
    ].filter(([, v]) => v && String(v).trim()).map(([k, v]) => `${k}: ${String(v).trim()}`);
    set("BACKSTORY / PERSONALITY", [persona.join("\n"), character.backstory, d.bg?.feature].filter(Boolean).join("\n\n"));

    // --- Eintragen ---------------------------------------------------------
    function schreibeDeutsch() {
      for (const [name, wert] of gesammelt) text(name, wert);
      for (const [name, on] of gehakt) hake(name, on);
    }

    // Der englische Bogen: die 1:1-Namen kommen aus der Zuordnung, dazu die
    // Stellen, an denen sich der Aufbau unterscheidet.
    function schreibeEnglisch(F) {
      // Werte, die aus den Daten und Regeln kommen, sind deutsch ("1W8
      // Hiebschaden", "Einfache Waffen", Merkmalsnamen). Im Dokument nimmt der
      // Beobachter sie mit; ein PDF ist kein Dokument, also hier.
      const ue = (v) => (window.DND_I18N ? window.DND_I18N.uebersetze(v) : v);
      const schreib = (feld, wert) => text(feld, ue(wert));
      const nimm = (kanon) => ue(gesammelt.get(kanon) || "");
      // Diese kanonischen Felder werden unten eigens behandelt und duerfen
      // nicht zusaetzlich eins zu eins geschrieben werden.
      const sonderfaelle = new Set(["Class", "Subclass", "Level", "BACKSTORY / PERSONALITY"]);

      for (const [kanon, en] of Object.entries(F.einfach)) {
        if (sonderfaelle.has(kanon)) continue;
        if (gesammelt.has(kanon)) schreib(en, gesammelt.get(kanon));
      }

      // Mehrere kanonische Felder in einem englischen Kasten (Merkmale,
      // Uebungen, Ausruestung).
      const sammel = {};
      const anhaengen = (en, wert) => {
        const v = String(wert == null ? "" : wert).trim();
        if (v) (sammel[en] = sammel[en] || []).push(v);
      };
      for (const [kanon, en] of Object.entries(F.anhaengen)) anhaengen(en, gesammelt.get(kanon));

      // Klasse, Unterklasse und Stufe stehen in EINER Zeile.
      const klasseZeile = [nimm("Class"), nimm("Subclass") ? "(" + nimm("Subclass") + ")" : "", nimm("Level")]
        .filter(Boolean).join(" ");
      schreib(F.weiter.ClassLevel, klasseZeile);

      // Ruestungsuebungen haben im englischen Bogen kein eigenes Kaestchen -
      // sie kommen zu den uebrigen Uebungen, sonst gingen sie verloren.
      const RUESTUNG_EN = ["Light armor", "Medium armor", "Heavy armor", "Shields"];
      const getragen = ARMOR_CHK.map((cb, i) => (gehakt.get(cb) ? RUESTUNG_EN[i] : null)).filter(Boolean);
      if (getragen.length) anhaengen(F.anhaengen["WEAPON PROF"], "Armor: " + getragen.join(", "));
      // Groesse hat auch keinen Kasten - sie steht bei den Merkmalen.
      if (nimm("SIZE")) anhaengen(F.anhaengen["SPECIES TRAITS"], "Size: " + nimm("SIZE"));

      // Uebungs-Punkte bei Rettungswuerfen und Fertigkeiten
      for (const a of R.ABILITIES) {
        const kanon = a.abk === "WIS" ? WIS_SAVE_FIELD : a.abk + " SAVE";
        const z = F.rettung[kanon];
        if (z) hake(z.box, gehakt.get(PROF_DOT["SAVE_" + a.abk]) === true);
      }
      for (const sk of R.SKILLS) {
        const z = F.fertigkeit[sk.pdf];
        if (z) hake(z.box, gehakt.get(PROF_DOT[sk.pdf]) === true);
      }

      // Todesrettungswuerfe, Inspiration
      ["SUCCESS LEFT L chk", "SUCCESS CTR chk", "SUCCESS RIGHT chk"]
        .forEach((n, i) => hake(F.tod.erfolg[i], gehakt.get(n) === true));
      ["FAILURE LEFT chk", "FAILURE CTR chk", "FAILURE RIGHT chk"]
        .forEach((n, i) => hake(F.tod.fehlschlag[i], gehakt.get(n) === true));
      // Inspiration ist hier ein Textfeld, kein Kaestchen.
      schreib(F.weiter.inspiration, gehakt.get(INSPIRATION_CHK) ? "X" : "");

      // Trefferwuerfel: die deutsche Vorlage fragt nach den VERBRAUCHTEN, der
      // englische Bogen nach den uebrigen.
      const gesamtHd = Number(d.level) || 0;
      const verbraucht = Number(character.spentHitDice) || 0;
      schreib(F.weiter.trefferwuerfelRest, gesamtHd ? String(Math.max(0, gesamtHd - verbraucht)) : "");

      // Waffen: drei Zeilen statt sechs. Was nicht hineinpasst - und die
      // Notizen, fuer die es keine Spalte gibt - kommt in den Kasten
      // "Attacks & Spellcasting" darunter.
      const weitere = [];
      for (let n = 1; n <= 6; n++) {
        const name = nimm("NAME - WEAPON " + n);
        if (!name) continue;
        const bonus = nimm("BONUS/DC - WEAPON " + n);
        const schaden = nimm("DAMAGE/TYPE - WEAPON " + n);
        const notiz = nimm("NOTES - WEAPON " + n);
        const zeile = F.waffen[n - 1];
        if (zeile) {
          schreib(zeile.name, name);
          schreib(zeile.bonus, bonus);
          schreib(zeile.schaden, schaden);
          if (notiz) weitere.push(name + ": " + notiz);
        } else {
          weitere.push([name, bonus, schaden, notiz].filter(Boolean).join("  "));
        }
      }
      if (weitere.length) schreib(F.weiter.weitereAngriffe, weitere.join("\n"));

      // Zauberwirken
      schreib(F.weiter.zauberklasse, d.casterDetails?.[0]?.name || d.cls?.name || "");
      for (let lvl = 1; lvl <= 9; lvl++) {
        const total = Number(nimm("LVL" + lvl + " TOTAL")) || 0;
        const benutzt = (SLOT_PIPS[lvl] || []).filter((cb) => gehakt.get(cb) === true).length;
        schreib(F.plaetze[lvl].total, total || "");
        schreib(F.plaetze[lvl].rest, total ? String(Math.max(0, total - benutzt)) : "");
      }
      // Zauber: der englische Bogen hat Listen je Grad. Die gesammelten
      // Zeilen tragen ihren Grad selbst mit, lassen sich also umsortieren.
      // Konzentration und Ritual haben dort keine Spalte - sie stehen als
      // (C) und (R) am Namen.
      const nachGrad = {};
      SPELL_ROWS.forEach((zeile) => {
        const [lvlF, nameF, , , , conc, ritual] = zeile;
        const name = nimm(nameF);
        if (!name) return;
        const rohGrad = nimm(lvlF);
        const g = rohGrad === "Z" ? 0 : Number(rohGrad) || 0;
        const marken = [gehakt.get(conc) ? "C" : null, gehakt.get(ritual) ? "R" : null].filter(Boolean);
        (nachGrad[g] = nachGrad[g] || []).push(marken.length ? name + " (" + marken.join(",") + ")" : name);
      });
      for (const [g, namen] of Object.entries(nachGrad)) {
        const zeilen = F.zauber[g] || [];
        namen.slice(0, zeilen.length).forEach((name, i) => {
          schreib(zeilen[i].name, name);
          // Der Kreis bedeutet "vorbereitet" - auf dem Bogen steht ohnehin nur
          // Vorbereitetes, Zaubertricks brauchen ihn nicht.
          if (Number(g) > 0) hake(zeilen[i].box, true);
        });
      }

      // Seite 2: hier gibt es eigene Kaesten fuer Alter, Groesse, Augen und
      // die vier Rollenspiel-Angaben. In der deutschen Vorlage stecken sie in
      // zwei Sammelfeldern - deshalb hier direkt aus dem Charakter.
      schreib(F.weiter.nameSeite2, character.name || "");
      schreib(F.weiter.alter, character.age || "");
      schreib(F.weiter.groesse, character.height || "");
      schreib(F.weiter.gewicht, character.weight || "");
      schreib(F.weiter.augen, character.eyes || "");
      schreib(F.weiter.haut, character.skin || "");
      schreib(F.weiter.haare, character.hair || "");
      schreib(F.weiter.merkmal, character.personalityTrait || "");
      schreib(F.weiter.ideal, character.ideal || "");
      schreib(F.weiter.bindung, character.bond || "");
      schreib(F.weiter.makel, character.flaw || "");
      // Was ohne eigenen Kasten bleibt (Geschlecht, freier Aussehen-Text,
      // Merkmal des Hintergrunds), kommt beschriftet zur Geschichte.
      const nachtrag = [];
      if (character.gender) nachtrag.push("Gender: " + String(character.gender).trim());
      if (character.appearance) nachtrag.push("Appearance: " + String(character.appearance).trim());
      if (d.bg?.feature) nachtrag.push(d.bg.feature);
      schreib(F.einfach["BACKSTORY / PERSONALITY"],
        [character.backstory || "", nachtrag.join("\n")].filter(Boolean).join("\n\n"));

      for (const [en, teile] of Object.entries(sammel)) schreib(en, teile.join("\n"));
    }

    const felderEn = window.DND_SHEET_FIELDS_EN;
    if (letzteVorlage === "en" && felderEn) schreibeEnglisch(felderEn);
    else schreibeDeutsch();

    // Zuletzt das, was im Bogen auf dem Bildschirm steht - es ist juenger als
    // alles Abgeleitete und soll deshalb gewinnen.
    for (const [name, value] of Object.entries(opts.values || {})) {
      try {
        const field = form.getField(name);
        if (typeof value === "boolean") {
          if (typeof field.check === "function") value ? field.check() : field.uncheck();
        } else if (typeof field.setText === "function") {
          field.setText(String(value));
        }
      } catch { /* Feld gibt es nicht mehr oder ist keins zum Schreiben */ }
    }

    // Werte in die Seitendarstellung einbrennen, damit sie überall sichtbar
    // sind (auch in Viewern, die /NeedAppearances ignorieren). Die Felder
    // bleiben dabei echte Formularfelder - der heruntergeladene Bogen ist in
    // jedem PDF-Programm weiter ausfuellbar, nichts wird eingefroren.
    form.updateFieldAppearances();
    // Handschriftliches aus js/sheet-ink.js in die Seiten malen. Nur auf
    // Anforderung: die Bildschirmansicht zeichnet die Striche selbst auf
    // ihre eigene Ebene, dort stuenden sie sonst doppelt.
    if (opts.mitTinte) maleTinte(doc, character);
    // Ohne Titel zeigt der eingebettete PDF-Viewer die Blob-UUID an.
    doc.setTitle(character.name || "Charakterbogen");
    doc.setSubject(`${d.cls?.name || ""} · ${d.race?.name || ""}`);
    return doc.save();
  }

  // --- Handschriftliches in die Datei malen -------------------------------
  //
  // js/sheet-ink.js speichert die Striche in PDF-PUNKTEN, gezaehlt von der
  // linken OBEREN Ecke nach unten - so rechnet pdf.js, das die Striche auf
  // dem Bildschirm entgegennimmt. PDF selbst zaehlt von der linken UNTEREN
  // Ecke nach oben. Deshalb die Spiegelung an der Seitenhoehe; ohne sie
  // stuende jeder Strich auf dem Kopf am falschen Rand.
  //
  // Gemalt wird segmentweise, weil die Strichbreite mit dem Druck des Stifts
  // wechselt und ein Pfad nur eine Breite tragen kann. Damit die Datei nicht
  // aufgeht, wird die Breite in Stufen von einem Zehntelpunkt gerundet und
  // aufeinanderfolgende Segmente gleicher Breite zu EINEM Pfad
  // zusammengefasst.
  function maleTinte(doc, character) {
    const INK = window.DND_INK;
    if (!INK) return;
    const alle = character?.ink || {};
    if (!Object.keys(alle).length) return;
    const { rgb } = window.PDFLib;
    const farbe = (css) => {
      const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(css);
      if (!m) return rgb(0, 0, 0);
      return rgb(parseInt(m[1], 16) / 255, parseInt(m[2], 16) / 255, parseInt(m[3], 16) / 255);
    };
    const seiten = doc.getPages();
    for (const [nr, striche] of Object.entries(alle)) {
      const page = seiten[Number(nr) - 1];
      if (!page || !Array.isArray(striche)) continue;
      const hoehe = page.getSize().height;
      for (const strich of striche) {
        const punkte = Array.isArray(strich?.punkte) ? strich.punkte : [];
        if (!punkte.length) continue;
        const grund = INK.breiteVon(strich.breite).pt;
        const farbwert = farbe(INK.farbeVon(strich.farbe).css);
        const dicke = (a, b) => Math.max(0.1,
          Math.round(grund * INK.druckBreite((a[2] + b[2]) / 2) * 10) / 10);
        if (punkte.length === 1) {
          const r = Math.max(0.1, grund * INK.druckBreite(punkte[0][2]) / 2);
          page.drawCircle({ x: punkte[0][0], y: hoehe - punkte[0][1], size: r, color: farbwert });
          continue;
        }
        // Laeufe gleicher Breite zu einem Pfad zusammenfassen.
        let lauf = [punkte[0]];
        let breite = dicke(punkte[0], punkte[1]);
        const schreibe = () => {
          if (lauf.length < 2) return;
          const d = lauf.map((p, i) => `${i ? "L" : "M"}${p[0]} ${p[1]}`).join(" ");
          page.drawSvgPath(d, {
            x: 0, y: hoehe, borderColor: farbwert, borderWidth: breite,
            borderLineCap: 1, color: undefined,
          });
        };
        for (let i = 1; i < punkte.length; i++) {
          const b = dicke(punkte[i - 1], punkte[i]);
          if (b !== breite) {
            schreibe();
            // Der neue Lauf beginnt am letzten Punkt des alten, sonst klafft
            // eine Luecke.
            lauf = [punkte[i - 1]];
            breite = b;
          }
          lauf.push(punkte[i]);
        }
        schreibe();
      }
    }
  }

  async function toBlobUrl(character) {
    const bytes = await fillSheet(character, { mitTinte: true });
    return URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
  }

  // Der Dateiname ist der Charaktername.
  //
  // Zwei Fallen stecken darin:
  //   * Frueher lief der Name durch /[^\w\-]+/, und `\w` kennt nur ASCII -
  //     aus "Grüne Hexe" wurde "Gr_ne_Hexe".
  //   * Umlaute einfach stehen zu lassen, hilft aber auch nicht: enthaelt das
  //     download-Attribut ein Nicht-ASCII-Zeichen, verwirft Chromium den
  //     Namen KOMPLETT und legt die Datei als "download" ab (nachgemessen).
  // Deshalb werden Umlaute lesbar umgeschrieben (ü -> ue) statt ersetzt oder
  // stehen gelassen - so heisst die Datei so nah am Charakternamen, wie der
  // Browser es zulaesst.
  const UMLAUTE = { "ä": "ae", "ö": "oe", "ü": "ue", "Ä": "Ae", "Ö": "Oe", "Ü": "Ue", "ß": "ss" };
  function fileNameFor(character) {
    const sauber = String(character.name || "").trim()
      .replace(/[äöüÄÖÜß]/g, (c) => UMLAUTE[c])
      // Restliche Akzente abtrennen und wegwerfen (é -> e).
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      // Was danach noch kein ASCII ist, kann kein Dateiname tragen.
      .replace(/[^\x20-\x7E]+/g, "")
      .replace(/[\\/:*?"<>|]+/g, " ")   // in Dateinamen verbotene Zeichen
      .replace(/\s+/g, " ")
      .replace(/^[.\s]+|[.\s]+$/g, "")  // fuehrende/abschliessende Punkte
      .slice(0, 120);
    return (sauber || "Charakterbogen") + ".pdf";
  }

  // `opts.values` sind die Feldwerte, wie sie gerade auf dem Bildschirm
  // stehen (siehe js/sheet-view.js). Damit wandert auch das in die Datei,
  // was man in den Bogen getippt, aber noch nicht in den Charakter
  // uebernommen hat.
  async function download(character, opts = {}) {
    // In die Datei gehoert das Gemalte mit - es ist Teil des Bogens.
    const bytes = await fillSheet(character, { ...opts, mitTinte: true });
    const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = fileNameFor(character);
    // Der Link muss im Dokument haengen: ein loser Knoten loest in einigen
    // Browsern gar keinen Download aus.
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    // Erst spaeter aufraeumen: nimmt man den Link sofort wieder aus dem
    // Dokument, verwirft der Browser mitunter den Dateinamen und speichert
    // die Datei als "download".
    setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 10000);
  }

  return { fillSheet, toBlobUrl, download, fileNameFor, derive, ensureDeps, maleTinte,
           vorlageSprache: () => letzteVorlage, kanonischerFeldname,
           _mapping: { PROF_DOT, SLOT_PIPS, SPELL_ROWS, ARMOR_CHK, ATTUNEMENT_CHK, INSPIRATION_CHK, WIS_SAVE_FIELD } };
})();
