// Sprachumschaltung.
//
// Die App ist deutsch gewachsen: die Oberflächentexte stehen als deutsche
// Zeichenketten mitten im Code, und der Datenbestand ist durchgehend
// übersetzt. Eine zweite Sprache nachzurüsten heißt deshalb zweierlei:
//
//   1. Oberfläche  – T("deutscher Text") schlägt die englische Fassung in
//      js/i18n-ui-en.js nach. Der deutsche Text IST der Schlüssel; wo keine
//      Übersetzung steht, bleibt er stehen. So ist die Umstellung Satz für
//      Satz möglich, ohne dass zwischendurch etwas leer bleibt.
//   2. Inhalte     – N(objekt) liefert den Namen, B(objekt) die Beschreibung
//      eines Eintrags aus dem Datenbestand. Auf Englisch kommen sie aus
//      js/i18n-srd-en.js; die SRD-Einträge stammen dort aus der amtlichen
//      Quelle, nicht aus einer Rückübersetzung.
//
// Die Sprache gehört zum Gerät, nicht zum Charakter: ein deutscher und ein
// englischer Spieler sollen denselben Charakter öffnen können.
(function () {
  const KEY = "dnd:sprache";
  const SPRACHEN = [
    { code: "de", name: "Deutsch", html: "de" },
    { code: "en", name: "English", html: "en" },
  ];

  function gespeichert() {
    try { const v = localStorage.getItem(KEY); if (v === "de" || v === "en") return v; } catch { /* privat */ }
    return null;
  }
  // Ohne eigene Wahl bleibt es deutsch.
  //
  // Die Browsersprache wird BEWUSST nicht ausgewertet: dieses Projekt ist
  // deutschsprachig, und ein deutscher Spieler mit englisch eingestelltem
  // Browser (keine Seltenheit) bekäme sonst beim ersten Besuch eine englische
  // Oberfläche, ohne sie bestellt zu haben. Wer Englisch will, stellt es in
  // den Einstellungen ein - die Wahl bleibt dann gespeichert.
  function vorgabe() {
    return "de";
  }

  let aktuell = gespeichert() || vorgabe();

  // Die englischen Tabellen sind zusammen rund 800 KB. Auf Deutsch braucht
  // sie niemand - sie werden deshalb nicht in index.html eingebunden, sondern
  // erst geladen, wenn Englisch eingestellt ist (oder beim Umschalten).
  // Deutsche Nutzer zahlen für die zweite Sprache damit kein einziges Byte.
  const TABELLEN = [
    ["DND_SRD_EN", "js/i18n-srd-en.js"],
    ["DND_UI_EN", "js/i18n-ui-en.js"],
    ["DND_SPELLS_EN", "js/i18n-spells-en.js"],
    ["DND_MONSTERS_EN", "js/i18n-monsters-en.js"],
  ];
  function nachladen(src) {
    return new Promise((fertig) => {
      if (typeof document === "undefined") { fertig(); return; }
      const el = document.createElement("script");
      el.src = src;
      el.async = false;
      // Auch im Fehlerfall weitermachen: ohne Tabelle bleibt die Oberfläche
      // deutsch, das ist besser als eine Seite, die nie fertig wird.
      el.onload = () => fertig();
      el.onerror = () => fertig();
      (document.head || document.documentElement).appendChild(el);
    });
  }
  function ladeTabellen() {
    if (aktuell !== "en") return Promise.resolve();
    return Promise.all(TABELLEN.map(([g, src]) => (window[g] ? Promise.resolve() : nachladen(src))));
  }
  // Steht, sobald die Tabellen da sind. js/app.js wartet darauf, bevor es
  // zum ersten Mal zeichnet.
  let bereit = ladeTabellen();

  const hoerer = new Set();
  async function setze(code) {
    if (!SPRACHEN.some((s) => s.code === code) || code === aktuell) return;
    aktuell = code;
    try { localStorage.setItem(KEY, code); } catch { /* privat */ }
    bereit = ladeTabellen();
    await bereit;
    anwenden();
    wendeDatenAn();
    // Beim Wechsel nach Deutsch hilft kein Nachübersetzen - die Hörer zeichnen
    // neu, und das neue Dokument ist dann deutsch. Nach Englisch übersetzt der
    // Beobachter das Neugezeichnete ohnehin mit.
    for (const fn of hoerer) { try { fn(code); } catch { /* ein kaputter Hörer darf den Rest nicht aufhalten */ } }
  }
  function anwenden() {
    if (typeof document === "undefined") return;
    document.documentElement.setAttribute("lang", aktuell === "en" ? "en" : "de");
  }

  // ---------------------------------------------------------- Oberfläche
  function T(text, ...teile) {
    if (aktuell === "de") return fuege(text, teile);
    const tabelle = window.DND_UI_EN || {};
    // Erst das Wörterbuch, dann die Muster für zusammengesetzte Texte -
    // dieselbe Reihenfolge wie bei der Übersetzung des Dokuments.
    let treffer = tabelle[text];
    if (treffer == null && text != null) treffer = austauschen(String(text).replace(/\s+/g, " ").trim());
    if (treffer == null) { fehlend.add(text); return fuege(text, teile); }
    return fuege(treffer, teile);
  }
  // Platzhalter {0}, {1} ... damit Sätze mit Zahlen nicht zerschnitten werden
  // müssen - "Schritt {0} von {1}" bleibt ein Satz und bleibt übersetzbar.
  function fuege(text, teile) {
    if (!teile.length) return text;
    return String(text).replace(/\{(\d+)\}/g, (ganz, i) => (teile[i] == null ? ganz : String(teile[i])));
  }
  // Was noch keine Übersetzung hat. Die Testsuite liest das aus, damit die
  // Lücke eine Zahl hat statt ein Gefühl.
  const fehlend = new Set();

  // ------------------------------------------------------------- Inhalte
  // Ein Eintrag des Datenbestands (Zauber, Gegenstand, Klasse ...). Auf
  // Deutsch bleibt alles, wie es ist.
  function eintrag(objekt) {
    if (aktuell === "de" || !objekt) return null;
    const slug = objekt.slug || objekt.id;
    if (!slug) return null;
    return (window.DND_SRD_EN?.eintraege || {})[slug] || null;
  }
  function N(objekt) {
    if (!objekt) return "";
    return eintrag(objekt)?.n || objekt.name || "";
  }
  function B(objekt) {
    if (!objekt) return "";
    return eintrag(objekt)?.d || objekt.description || "";
  }
  // Begriffe aus den kleinen Vokabularen (Fertigkeiten, Zustände,
  // Schadensarten ...). `index` ist der Schlüssel der SRD-Schnittstelle.
  function V(bereich, index, deutsch) {
    if (aktuell === "de") return deutsch;
    return (window.DND_SRD_EN?.vokabular || {})[bereich]?.[index]?.n || deutsch;
  }

  // -------------------------------------------------- Inhalte umschalten
  // Die Datenobjekte selbst umstellen, statt jede Aufrufstelle anzufassen.
  // Das ist genau das Muster, mit dem dieses Projekt ohnehin arbeitet: die
  // Overlay-Dateien (js/data-*.js) erweitern DND_DATA an Ort und Stelle.
  // Dadurch zeigen Nachschlagen, Assistent, Spielbereich und Bogen die
  // englischen Namen, ohne dass dort eine Zeile geändert werden muss.
  //
  // Das Deutsche wird nicht überschrieben, sondern unter `_de` beiseite
  // gelegt - sonst wäre der Weg zurück verloren.
  const LISTEN = ["races", "classes", "backgrounds", "spells", "items", "monsters", "feats"];
  function wendeDatenAn() {
    const D = window.DND_DATA;
    if (!D) return 0;
    const tabelle = (window.DND_SRD_EN || {}).eintraege || {};
    let geaendert = 0;
    // js/data-enrich.js baut die Beschreibungen aus `_basis` zusammen. Wo es
    // das getan hat, muss die Übersetzung dorthin - sonst überschreibt der
    // nächste Durchgang sie wieder.
    const hatBasis = (x) => Object.prototype.hasOwnProperty.call(x, "_basis");
    // Welches Feld traegt den Beschreibungstext? Talente fuehren ihren
    // Regeltext in `text`, nicht in `description` - die Detailansicht liest
    // `f.text || f.description`, also gewann das deutsche `text` auch auf
    // englischer Oberflaeche. Und beim Zurueckstellen waere `description`
    // auf undefined gesetzt worden, waehrend `text` englisch stehenbleibt.
    const textFeld = (x) => (hatBasis(x) ? "_basis"
      : (typeof x.text === "string" && x.description == null) ? "text" : "description");
    const setzeText = (x, text) => { x[textFeld(x)] = text; };
    const holeText = (x) => x[textFeld(x)];
    const umstellen = (x) => {
      if (!x || typeof x !== "object") return;
      if (!x._de) x._de = { name: x.name, description: holeText(x) };
      if (aktuell === "en") {
        const en = tabelle[x.slug || x.id];
        if (en) {
          if (en.n) { x.name = en.n; geaendert++; }
          if (en.d) setzeText(x, en.d);
        }
      } else {
        x.name = x._de.name;
        setzeText(x, x._de.description);
      }
    };
    for (const liste of LISTEN) for (const x of D[liste] || []) {
      umstellen(x);
      // Unterklassen hängen an ihrer Klasse und haben eigene Slugs.
      for (const s of x.subclasses || []) umstellen(s);
      for (const s of x.subraces || []) umstellen(s);
    }
    // Die Zauberseite zeigt mehr als Name und Beschreibung: Wirkzeit,
    // Reichweite, Wirkungsdauer, Schule, Materialkomponente und die kompakten
    // Mechanikwerte aus js/data-spell-mechanics.js. Die stehen nicht in der
    // SRD-Tabelle, sondern in js/i18n-spells-en.js - amtlicher SRD-Wortlaut,
    // wo es ihn gibt, eigene Arbeit beim Rest (tools/i18n-spells-en.mjs).
    //
    // Komponenten ("V, S, M") sind in beiden Sprachen gleich und fehlen
    // deshalb in der Tabelle.
    const ZAUBERFELDER = ["school", "castingTime", "range", "duration", "material"];
    const MECHANIKFELDER = ["ok", "sch", "hl", "ber", "hg"];
    const zauberFelder = (window.DND_SPELLS_EN || {}).felder || {};
    for (const sp of D.spells || []) {
      const en = zauberFelder[sp.slug || sp.id];
      if (!sp._deFelder) {
        const sicher = { mechanics: {} };
        for (const f of ZAUBERFELDER) sicher[f] = sp[f];
        for (const f of MECHANIKFELDER) sicher.mechanics[f] = sp.mechanics?.[f];
        sp._deFelder = sicher;
      }
      const quelle = aktuell === "en" ? en : null;
      for (const f of ZAUBERFELDER) {
        const wert = quelle?.[f] != null ? quelle[f] : sp._deFelder[f];
        if (wert != null) { if (sp[f] !== wert) geaendert++; sp[f] = wert; }
      }
      if (sp.mechanics) for (const f of MECHANIKFELDER) {
        const wert = quelle?.mechanics?.[f] != null ? quelle.mechanics[f] : sp._deFelder.mechanics[f];
        if (wert != null) sp.mechanics[f] = wert;
      }
    }
    // Dasselbe für den Statblock der Monster: Typ, Gesinnung, der Zusatz zur
    // Rüstungsklasse, die Trefferwürfel, die Sinne und die Sprachen. Sie
    // stehen in js/i18n-monsters-en.js - amtlicher SRD-Wortlaut, Monster für
    // Monster (tools/i18n-monsters-en.mjs).
    //
    // Die Bewegungsrate fehlt hier bewusst: die übersetzt ein Muster der
    // Oberflächenschicht, weil sie auch bei Homebrew-Monstern ohne Eintrag in
    // der Tabelle funktionieren muss.
    const MONSTERFELDER = ["type", "alignment", "languages", "hitDice", "armorClassDetail", "senses"];
    const MONSTERBLOECKE = ["specialAbilities", "actions", "legendaryActions", "reactions"];
    const monsterFelder = (window.DND_MONSTERS_EN || {}).felder || {};
    for (const mo of D.monsters || []) {
      const en = monsterFelder[mo.slug || mo.id];
      if (!mo._deFelder) {
        const sicher = {};
        for (const f of MONSTERFELDER) sicher[f] = mo[f];
        mo._deFelder = sicher;
      }
      const quelle = aktuell === "en" ? en : null;
      for (const f of MONSTERFELDER) {
        const wert = quelle?.[f] != null ? quelle[f] : mo._deFelder[f];
        if (wert != null) { if (mo[f] !== wert) geaendert++; mo[f] = wert; }
      }
      // Fähigkeiten, Aktionen und Reaktionen: Name und Regeltext jedes
      // Blocks. Die Objekte in der Liste werden an Ort und Stelle geändert,
      // nicht ersetzt - Ansichten halten Verweise darauf.
      for (const f of MONSTERBLOECKE) {
        const liste = mo[f];
        if (!Array.isArray(liste) || !liste.length) continue;
        const en2 = quelle?.bloecke?.[f];
        liste.forEach((b, i) => {
          if (!b || typeof b !== "object") return;
          if (!b._de) b._de = { name: b.name, description: b.description };
          const neu = en2 && en2[i];
          if (neu) {
            if (neu.n) { b.name = neu.n; geaendert++; }
            if (neu.d) b.description = neu.d;
          } else {
            b.name = b._de.name;
            b.description = b._de.description;
          }
        });
      }
    }
    // Die Regeltexte (Zustände, Waffeneigenschaften, Kurzregeln) liegen nicht
    // in DND_DATA, sondern in DND_RULES_TEXT - mit eigenen Slugs und eigener
    // Tabelle. `all` enthält dieselben Objekte wie die Teillisten, einmal
    // umstellen genügt also.
    const RT = window.DND_RULES_TEXT;
    if (RT) {
      const regeln = (window.DND_SRD_EN || {}).regeln || {};
      for (const x of RT.all || []) {
        if (!x._de) x._de = { name: x.name, description: x.description };
        if (aktuell === "en") {
          const en = regeln[x.slug];
          if (en) { if (en.n) { x.name = en.n; geaendert++; } if (en.d) x.description = en.d; }
        } else {
          x.name = x._de.name;
          x.description = x._de.description;
        }
      }
    }
    // Die Beschreibungen entstehen erst aus den Bausteinen in
    // js/data-enrich.js - mit dem englischen Grundtext neu zusammensetzen.
    if (window.DND_ENRICH) {
      try { window.DND_ENRICH.anwenden(); } catch { /* ein Fehler hier darf die Sprache nicht blockieren */ }
    }
    return geaendert;
  }


  // ----------------------------------------------- Oberfläche im Dokument
  // Die Ansichtsdateien tragen ihre deutschen Texte als Zeichenketten mitten
  // im HTML, das sie erzeugen - über 1.300 Stellen in 19.000 Zeilen. Jede
  // einzelne in T() zu fassen hieße, jede Ansicht umzuschreiben, und jede
  // neue Zeile müsste daran denken. Stattdessen übersetzt diese Schicht das
  // fertige Dokument: jeder Textknoten und jedes Text tragende Attribut wird
  // im Wörterbuch nachgeschlagen - beim Start, nach jedem Rendern und über
  // einen MutationObserver auch bei allem, was später dazukommt.
  //
  // Zwei Eigenschaften machen das verlässlich:
  //   * Nachgeschlagen wird immer der VOLLSTÄNDIGE Text eines Knotens, nie
  //     Wort für Wort. Eine Wortersetzung trifft früher oder später etwas,
  //     das sie nicht treffen sollte; ein ganzer Satz trifft nur sich selbst.
  //   * Was weder im Wörterbuch noch in einem Muster steht, bleibt deutsch
  //     stehen und landet in `fehlend`. Die Testsuite liest das aus, damit
  //     die Lücke eine Zahl hat statt ein Gefühl.

  // Zahlen und Einheiten. Die Daten dieses Projekts sind metrisch, die
  // englischen SRD-Texte imperial - in englischer Oberfläche also auch die
  // gerechneten Zahlen, sonst stünde "55 lb" im Text neben "27,6 kg" in der
  // Spalte. Umgerechnet wird mit den Faktoren, die das Projekt ohnehin
  // benutzt (js/rules.js): 1 Fuß = 0,3 m, 1 Pfund = 0,5 kg.
  const zahlDe = (s) => Number(String(s).replace(/\./g, "").replace(",", "."));
  const zahlEn = (n) => {
    const r = Math.round(n * 10) / 10;
    return Number.isInteger(r) ? String(r) : r.toFixed(1);
  };
  const pfund = (kg) => `${zahlEn(zahlDe(kg) * 2)} lb`;
  const fuss = (m) => `${zahlEn(zahlDe(m) / 0.3)} ft`;
  const MUENZE = { KM: "cp", SM: "sp", EM: "ep", GM: "gp", PM: "pp" };
  const geld = (text) => String(text).replace(/([\d.,]+)\s*(KM|SM|EM|GM|PM)\b/g,
    (_, n, w) => `${String(n).replace(/\./g, ",")} ${MUENZE[w]}`);
  // Übersetzt ein Stück Text, wenn es im Wörterbuch steht - sonst bleibt es,
  // wie es ist. Namen aus dem Datenbestand sind an dieser Stelle längst
  // englisch (wendeDatenAn), die brauchen keinen Eintrag.
  const teil = (s) => (window.DND_UI_EN || {})[s] || austauschen(s) || s;

  // Aufzählungen: jedes Glied einzeln nachschlagen. Bleibt eines deutsch,
  // gilt die ganze Aufzählung als nicht übersetzt - eine halb englische
  // Liste wäre schlimmer als eine deutsche.
  function stueck(roh) {
    const k = String(roh).trim();
    const tab = window.DND_UI_EN || {};
    if (tab[k] != null) return tab[k];
    const m = austauschen(k);
    if (m != null) return m;
    if (!deutschVerdaechtig(k)) return k;          // Eigenname oder Zahl
    return null;
  }
  function glieder(text, trenner, verbinder) {
    const teile = String(text).split(trenner);
    if (teile.length < 2) return null;
    const uebersetzt = teile.map(stueck);
    if (uebersetzt.some((x) => x == null)) return null;
    return uebersetzt.join(verbinder);
  }
  const liste = (text) => glieder(text, /,\s*/, ", ") || text;
  // Mit Mittelpunkt getrennte Zeilen ("Klassen · Quelle: HOMEBREW · Hinweis")
  const punkte = (text) => glieder(text, /\s+·\s+/, " · ") || stueck(text) || text;
  const oder = (text) => glieder(text, /\s+oder\s+/, " or ") || stueck(text) || text;
  const ABK = { "STÄ": "STR", "GE": "DEX", "KO": "CON", "INT": "INT", "WEI": "WIS", "CHA": "CHA" };
  const abk = (a) => ABK[a] || a;

  // Die Bewegungsarten der Monster, wie der Datenbestand sie nennt.
  const BEWEGUNGSART = { fliegend: "fly", schwimmend: "swim", kletternd: "climb", grabend: "burrow" };

  // Zusammengesetzte Texte. Der Ansichtscode baut sie aus Zahlen und Namen;
  // als ganze Zeichenkette stehen sie nirgends und können deshalb nicht im
  // Wörterbuch stehen. Reihenfolge zählt: das erste passende Muster gewinnt.
  const MUSTER = [
    [/^Schritt (\d+) von (\d+)$/, (m) => `Step ${m[1]} of ${m[2]}`],
    [/^Grad (\d+)$/, (m) => `Level ${m[1]}`],
    [/^Grad (\d+) · ab Stufe (\d+)$/, (m) => `Level ${m[1]} · from level ${m[2]}`],
    [/^Grad (\d+) \((\d+)\)$/, (m) => `Level ${m[1]} (${m[2]})`],
    [/^Grad (\d+) \((\d+)\) – ab Stufe (\d+)$/, (m) => `Level ${m[1]} (${m[2]}) – from level ${m[3]}`],
    [/^Zaubertricks \((\d+)\)$/, (m) => `Cantrips (${m[1]})`],
    [/^Grad (\d+) – ab Stufe (\d+)$/, (m) => `Level ${m[1]} – from level ${m[2]}`],
    [/^Stufe (\d+)$/, (m) => `Level ${m[1]}`],
    [/^Stufe (\d+)–(\d+)$/, (m) => `Level ${m[1]}–${m[2]}`],
    [/^ab Stufe (\d+)$/, (m) => `from level ${m[1]}`],
    [/^Stufe (\d+) von (\d+)$/, (m) => `Level ${m[1]} of ${m[2]}`],
    [/^(\d+) Einträge$/, (m) => `${m[1]} entries`],
    // Zauberwahl Stufe für Stufe: Zahlen stehen mitten im Satz, als ganze
    // Zeichenkette steht er nirgends - also ein Muster je Satz.
    [/^gewählt: (\d+)$/, (m) => `chosen: ${m[1]}`],
    [/^schon auf Stufe (\d+) gewählt$/, (m) => `already chosen at level ${m[1]}`],
    [/^Es fehlen noch (\d+) Zaubertricks\.$/, (m) => `${m[1]} cantrips are still missing.`],
    [/^Es fehlen noch (\d+) Zauber\.$/, (m) => `${m[1]} spells are still missing.`],
    [/^Bitte wähle noch (\d+) Zaubertricks\.$/, (m) => `Please pick ${m[1]} more cantrips.`],
    [/^Bitte wähle noch (\d+) Zauber\.$/, (m) => `Please pick ${m[1]} more spells.`],
    [/^(.+) nachschlagen$/, (m) => `Look up ${teil(m[1])}`],
    // Zahl der Striche auf dem Bogen (js/sheet-ink.js). "1 Strich" steht als
    // eigener Eintrag im Wörterbuch.
    [/^(\d+) Striche$/, (m) => `${m[1]} strokes`],
    // Freie Zauberpunkte in der Werte-Spalte. "1 Punkt frei" steht als
    // eigener Eintrag im Wörterbuch.
    [/^(\d+) Punkte frei$/, (m) => `${m[1]} points free`],
    // Der Preis einer Metamagie: "2 P".
    [/^(\d+) P$/, (m) => `${m[1]} p`],
    [/^(\d+) gemerkt$/, (m) => `${m[1]} saved`],
    [/^(\d+) von (\d+)$/, (m) => `${m[1]} of ${m[2]}`],
    [/^1 Gegenstand$/, () => "1 item"],
    [/^(\d+) Gegenstände$/, (m) => `${m[1]} items`],
    [/^(\d+) Einträge importiert\. Seite neu laden, um sie zu sehen\.$/,
      (m) => `${m[1]} entries imported. Reload the page to see them.`],
    // Kategorie · Preis ("Ausrüstung · 5 GM")
    [/^(Waffe|Rüstung|Werkzeug|Ausrüstung|Munition|Trick) · (.+)$/, (m) => `${teil(m[1])} · ${geld(m[2])}`],
    [/^([\d.,]+) (KM|SM|EM|GM|PM)$/, (m) => geld(m[0])],
    [/^Gesamtwert:$/, () => "Total value:"],
    // Herausforderungsgrad mit Erfahrungspunkten: "10 (5,900 EP)". Die Zahl
    // ist an dieser Stelle schon englisch formatiert (js/detail-render.js),
    // nur die Abkürzung fehlt noch.
    [/^([\d/]+) \(([\d.,]+) EP\)$/, (m) => `${m[1]} (${m[2]} XP)`],
    // Der Wert einer Materialkomponente, wie der Zauberblock ihn ausgibt.
    [/^\(([\d.,]+) (KM|SM|EM|GM|PM)\)$/, (m) => `(${geld(`${m[1]} ${m[2]}`)})`],
    // Gewichte und Strecken
    [/^([\d.,]+) kg$/, (m) => pfund(m[1])],
    [/^\/ ([\d.,]+) kg$/, (m) => `/ ${pfund(m[1])}`],
    [/^Traglast ([\d.,]+) kg von ([\d.,]+) kg$/, (m) => `Carried ${pfund(m[1])} of ${pfund(m[2])}`],
    [/^belastet – Bewegung −([\d.,]+) m$/, (m) => `encumbered – speed −${fuss(m[1])}`],
    [/^stark belastet – Bewegung −([\d.,]+) m$/, (m) => `heavily encumbered – speed −${fuss(m[1])}`],
    [/^([\d.,]+) m$/, (m) => fuss(m[1])],
    [/^Bewegungsrate ([\d.,]+) m$/, (m) => `Speed ${fuss(m[1])}`],
    // Bewegungsraten der Monster: "9 m, fliegend 18 m (schwebend), grabend
    // 4,5 m". Als Ganzes, und zwar aus zwei Gründen:
    //
    //   * Die allgemeine Listenregel weiter unten trennt an Kommas - und ein
    //     deutsches Dezimalkomma ist für sie ein Trenner. Aus "1,5 m,
    //     fliegend 9 m" wurde dadurch "1, 16.7 ft, fliegend 9 m": die Zahl
    //     zerschnitten, der Rest deutsch.
    //   * Nur wenn JEDER Teil passt, gilt die Zeile als übersetzt. Sonst
    //     bleibt sie ganz deutsch stehen und landet in `fehlend` - eine halb
    //     englische Bewegungsrate wäre schlimmer als eine deutsche.
    //
    // Getrennt wird vor dem Bewegungswort, nicht am Komma: nach einem
    // Dezimalkomma steht nie "fliegend". Der erste Teil darf selbst ein
    // Bewegungswort tragen - ein Fisch hat nur "schwimmend 15 m".
    [/^((fliegend|schwimmend|kletternd|grabend) )?[\d.,]+ m( \(schwebend\))?(, (fliegend|schwimmend|kletternd|grabend) [\d.,]+ m( \(schwebend\))?)*$/,
      (m) => {
        const teile = m[0].split(/,\s+(?=fliegend|schwimmend|kletternd|grabend)/);
        const en = teile.map((t) => {
          const g = /^(fliegend|schwimmend|kletternd|grabend)?\s*([\d.,]+) m( \(schwebend\))?$/.exec(t);
          if (!g) return null;
          const art = g[1] ? `${BEWEGUNGSART[g[1]]} ` : "";
          return `${art}${fuss(g[2])}${g[3] ? " (hover)" : ""}`;
        });
        return en.some((x) => x == null) ? null : en.join(", ");
      }],
    [/^noch ([\d.,]+) kg frei$/, (m) => `${pfund(m[1])} to spare`],
    // Würfel und Schadensarten, wie sie der Bogen ausgibt: "1W8/1W10
    // Hiebschaden", "1 Wucht", "2W6+3 Feuerschaden".
    [/^(\d*W\d+(?:\/\d*W\d+)?(?:\s*[+-]\s*\d+)?) (.+)$/, (m) => {
      const art = stueck(m[2]);
      return art == null ? null : `${m[1].replace(/W/g, "d")} ${art}`;
    }],
    [/^(\d+(?:\s*[+-]\s*\d+)?) (.+)$/, (m) => {
      const art = stueck(m[2]);
      return art == null ? null : `${m[1]} ${art}`;
    }],
    [/^(\d*)W(\d+)$/, (m) => `${m[1]}d${m[2]}`],
    [/^(\d+)W(\d+) pro Klassenstufe$/, (m) => `${m[1]}d${m[2]} per class level`],
    [/^(.+) \(Fachkenntnis\)$/, (m) => {
      const links = stueck(m[1]);
      return links == null ? null : `${links} (expertise)`;
    }],
    [/^Paktmagie: (\d+) Plätze Grad (\d+) \(separat von obigen Zauberplätzen\)$/,
      (m) => `Pact Magic: ${m[1]} slots of level ${m[2]} (separate from the spell slots above)`],
    [/^Zauber-SG: (.+)$/, (m) => `Spell save DC: ${m[1]}`],
    [/^· \+(\d+) dauerhaft dabei$/, (m) => `· +${m[1]} always available`],
    [/^(\d+) (Platz|Plätze) vom (\d+)\. Grad · (\d+) Zaubertricks · (\d+) bekannte Zauber$/,
      (m) => `${m[1]} slot${m[1] === "1" ? "" : "s"} of level ${m[3]} · ${m[4]} cantrips · ${m[5]} spells known`],
    [/^Diese Unterklasse bringt das Zauberwirken selbst mit: ab Stufe (\d+), mit einem Teil der Klassenstufe \(geteilt durch (\d+)\) und aus der Zauberliste der Klasse (.+)\. Zauberattribut ist (.+)\.$/,
      (m) => `This subclass brings spellcasting of its own: from level ${m[1]}, with a fraction of its class level (divided by ${m[2]}), drawing on the ${teil(m[3])} spell list. The spellcasting ability is ${teil(m[4])}.`],
    [/^(\d+) dauerhaft dabei$/, (m) => `${m[1]} always available`],
    [/^(.+) \+1 \(bis Höchstwert 20\)$/, (m) => `${oder(m[1])} +1 (up to a maximum of 20)`],
    [/^(.+) \(([A-ZÄÖÜ][a-zäöü]+) \+1\)$/, (m) => {
      const links = stueck(m[1]);
      const att = stueck(m[2]);
      return links == null || att == null ? null : `${links} (${att} +1)`;
    }],
    // Würfel
    [/^W(\d+) werfen$/, (m) => `Roll d${m[1]}`],
    [/^🎲 Trefferwürfel ausgeben \(W(\d+)\)$/, (m) => `🎲 Spend a hit die (d${m[1]})`],
    [/^(\d+)W(\d+)$/, (m) => `${m[1]}d${m[2]}`],
    [/^1W(\d+) pro Klassenstufe$/, (m) => `1d${m[1]} per class level`],
    [/^(\d+) \/ (\d+) verbraucht$/, (m) => `${m[1]} / ${m[2]} spent`],
    [/^Platz (\d+) frei$/, (m) => `Slot ${m[1]} free`],
    [/^Platz (\d+) verbraucht$/, (m) => `Slot ${m[1]} spent`],
    // Charakterzeilen: der Name vor dem Trenner kommt aus dem Datenbestand
    // und ist hier längst englisch.
    [/^(.+) · Stufe (\d+)$/, (m) => `${teil(m[1])} · Level ${m[2]}`],
    [/^(.+) \(Stufe (\d+)\)$/, (m) => `${teil(m[1])} (level ${m[2]})`],
    [/^Unterklasse: (.+)$/, (m) => `Subclass: ${teil(m[1])}`],
    [/^Unterklasse ab Stufe (\d+)$/, (m) => `Subclass from level ${m[1]}`],
    [/^Steigerung: (.+) \+(\d+)$/, (m) => `Increase: ${teil(m[1])} +${m[2]}`],
    [/^Zaubergrad (\d+)$/, (m) => `Spell level ${m[1]}`],
    [/^Zauber des (\d+)\. Grades$/, (m) => `Level ${m[1]} spells`],
    // Herkunftszeile der Talentseite. Der Buchtitel bleibt, wie er ist -
    // Titel werden nicht übersetzt.
    [/^Talent · (.+)$/, (m) => `Feat · ${m[1]}`],
    [/^\+ Stufe (\d+) anhängen$/, (m) => `+ Add level ${m[1]}`],
    [/^⬆ Stufenaufstieg auf (\d+)$/, (m) => `⬆ Level up to ${m[1]}`],
    [/^Gesamtstufe (\d+) · (.+)$/, (m) => `Total level ${m[1]} · ${teil(m[2])}`],
    [/^(.+) · Trefferpunkte (.+)$/, (m) => `${teil(m[1])} · hit points ${m[2]}`],
    [/^Vorrat (\d+) · Zaubertricks (\d+)\/(\d+) · (bekannt|vorbereitet) (\d+)\/([\d–]+) · höchster Grad ([\d–]+)$/,
      (m) => `Pool ${m[1]} · cantrips ${m[2]}/${m[3]} · ${m[4] === "bekannt" ? "known" : "prepared"} ${m[5]}/${m[6]} · highest level ${m[7]}`],
    [/^(\d+) Zaubertricks frei · (\d+) Plätze frei$/, (m) => `${m[1]} cantrips free · ${m[2]} slots free`],
    // Dieselbe Zeile kann auch nur eine Haelfte tragen.
    [/^(\d+) Zaubertricks frei$/, (m) => `${m[1]} cantrips free`],
    // Steht so im Vorbereiten-Dialog; ohne Zaubergrad ein Gedankenstrich.
    [/^höchster Grad jetzt: ([\d–]+)$/, (m) => `highest level now: ${m[1]}`],
    [/^(\d+) (Platz|Plätze) frei$/, (m) => `${m[1]} ${m[2] === "Platz" ? "slot" : "slots"} free`],
    [/^Aus deinem Vorrat von (\d+) (Zauber|Zaubern)\.$/,
      (m) => `From your repertoire of ${m[1]} ${m[2] === "Zauber" ? "spell" : "spells"}.`],
    // Derselbe Knoten traegt manchmal noch den Satz zu den Vormerkungen -
    // beide Saetze stehen im Quelltext in einem Textknoten.
    [/^Aus deinem Vorrat von (\d+) (Zauber|Zaubern)\.\s+(\d+) davon (ist|sind) für höhere Stufen vorgemerkt und hier gesperrt\.$/,
      (m) => `From your repertoire of ${m[1]} ${m[2] === "Zauber" ? "spell" : "spells"}.`
        + ` ${m[3]} of them ${m[4] === "ist" ? "is" : "are"} reserved for higher levels and locked here.`],
    [/^(\d+) Zaubertricks, (\d+)$/, (m) => `${m[1]} cantrips, ${m[2]}`],
    [/^Wähle (\d+) weitere Fertigkeit\(en\) deiner ersten Klasse \((.+)\)\.$/,
      (m) => `Choose ${m[1]} more skill(s) from your first class (${teil(m[2])}).`],
    [/^weitere frei wählen \((\d+) durch (.+)\)\.$/, (m) => `more of your own choosing (${m[1]} from ${teil(m[2])}).`],
    [/^Diesen Schritt sinnvoll für (.+) ausfüllen$/, (m) => `Fill this step in sensibly for a ${teil(m[1])}`],
    [/^Startausrüstung – (.+)$/, (m) => `Starting equipment – ${teil(m[1])}`],
    [/^Fest durch (.+):$/, (m) => `Fixed by ${teil(m[1])}:`],
    [/^(.+) \+1$/, (m) => `${teil(m[1])} +1`],
    [/^Inventar: (.+)$/, (m) => `Inventory: ${teil(m[1])}`],
    [/^Notizbuch: (.+)$/, (m) => `Notebook: ${teil(m[1])}`],
    [/^Die Spannen stammen aus den Angaben zu (.+?)\.\s*(.*)$/, (m) => {
      // Zwei Sätze in einem Knoten: der zweite steht als eigener Eintrag im
      // Wörterbuch. Fehlt er, bleibt der ganze Knoten deutsch - ein halb
      // übersetzter Absatz wäre schlimmer.
      if (!m[2]) return `The ranges come from the entry for ${teil(m[1])}.`;
      const rest = stueck(m[2]);
      return rest == null ? null : `The ranges come from the entry for ${teil(m[1])}. ${rest}`;
    }],
    [/^(\d+) bekannte Zauber · höchster Zaubergrad jetzt: (\d+), bis Stufe 20: (\d+)$/,
      (m) => `${m[1]} spells known · highest spell level now: ${m[2]}, up to level 20: ${m[3]}`],
    [/^bekannte Zauber · höchster Zaubergrad jetzt: (\d+), bis Stufe 20: (\d+)$/,
      (m) => `spells known · highest spell level now: ${m[1]}, up to level 20: ${m[2]}`],
    // Der Magier hat zwei Zahlen in einer Zeile: was im Zauberbuch steht und
    // was er davon vorbereiten darf. Der feste Zwischentext steht im
    // Wörterbuch ("Zauber im Zauberbuch, davon"), der Schluss hier - er trägt
    // Zahlen und kann deshalb nicht im Wörterbuch stehen.
    [/^vorbereitbar · höchster Zaubergrad jetzt: (\d+), bis Stufe 20: (\d+)$/,
      (m) => `of them preparable · highest spell level now: ${m[1]}, up to level 20: ${m[2]}`],
    // Dieselbe Zeile ohne die Vorbereitungszahl - nur erreichbar, wenn kein
    // Attributsmodifikator feststeht.
    [/^Zauber im Zauberbuch · höchster Zaubergrad jetzt: (\d+), bis Stufe 20: (\d+)$/,
      (m) => `spells in the spellbook · highest spell level now: ${m[1]}, up to level 20: ${m[2]}`],
    // Kleriker, Druide und Paladin haben kein Zauberbuch - bei ihnen ist nur
    // das Vorbereiten begrenzt, der Vorrat ist die ganze Klassenliste.
    [/^vorbereitbare Zauber aus der ganzen Klassenliste · höchster Zaubergrad jetzt: (\d+), bis Stufe 20: (\d+)$/,
      (m) => `preparable spells from the whole class list · highest spell level now: ${m[1]}, up to level 20: ${m[2]}`],
    [/^Dein Zauberbuch fasst auf dieser Stufe (\d+) Zauber\.$/,
      (m) => `At this level your spellbook holds ${m[1]} spells.`],
    [/^Gewählt: (\d+) Zaubertricks?, (\d+) jetzt wirkbare Zauber$/,
      (m) => `Chosen: ${m[1]} cantrips, ${m[2]} spells castable now`],
    [/^typisch (\d+) Jahre \((\d+) – (\d+)\)$/, (m) => `typically ${m[1]} years (${m[2]} – ${m[3]})`],
    [/^typisch ([\d.,]+) m \(([\d.,]+) m – ([\d.,]+) m\)$/,
      (m) => `typically ${fuss(m[1])} (${fuss(m[2])} – ${fuss(m[3])})`],
    [/^typisch ([\d.,]+) kg \(([\d.,]+) kg – ([\d.,]+) kg\)$/,
      (m) => `typically ${pfund(m[1])} (${pfund(m[2])} – ${pfund(m[3])})`],
    [/^z\. B\. (.+)$/, (m) => `e.g. ${teil(m[1])}`],
    [/^Ø ([\d.,]+) kg \(([\d.,]+) – ([\d.,]+) kg\)$/,
      (m) => `avg. ${pfund(m[1])} (${zahlEn(zahlDe(m[2]) * 2)} – ${pfund(m[3])})`],
    [/^Ø (\d+) Jahre \((\d+) – (\d+)\)$/, (m) => `avg. ${m[1]} years (${m[2]} – ${m[3]})`],
    [/^Ø ([\d.,]+) m \(([\d.,]+) m – ([\d.,]+) m\)$/,
      (m) => `avg. ${fuss(m[1])} (${fuss(m[2])} – ${fuss(m[3])})`],
    [/^(\d+) aus: (.+)$/, (m) => `${m[1]} from: ${m[2]}`],
    [/^(\d+) nach Wahl$/, (m) => `${m[1]} of your choice`],
    [/^\+(\d+) je Charakterstufe$/, (m) => `+${m[1]} per character level`],
    [/^(\d+) \+ Konstitutionsmodifikator$/, (m) => `${m[1]} + Constitution modifier`],
    [/^1W(\d+) \(oder (\d+)\) \+ Konstitutionsmodifikator$/,
      (m) => `1d${m[1]} (or ${m[2]}) + Constitution modifier`],
    [/^Version (.+) vom (.+)$/, (m) => `Version ${m[1]} of ${m[2]}`],
    // "HG 1/2 · Mittelgroß" – die Größe steht im Wörterbuch, der
    // Herausforderungsgrad nicht. Dieses Muster muss VOR dem nächsten stehen,
    // sonst schluckt dessen (.+) die Größe mit und sie bliebe deutsch.
    [/^HG (\S+) · (.+)$/, (m) => {
      const groesse = stueck(m[2]);
      return groesse == null ? null : `CR ${m[1]} · ${groesse}`;
    }],
    [/^HG (.+)$/, (m) => `CR ${m[1]}`],
    // Die Rettungswurf-Zeile der Zauberseite: "Geschicklichkeit – bei Erfolg
    // kein Schaden". Das Attribut steht im Wörterbuch; die Folge kommt aus
    // js/i18n-spells-en.js und ist hier schon englisch, darf also unverändert
    // durch - stueck() würde sie sonst für deutsch halten, wenn ein
    // englisches Wort zufällig auf der Stoppwortliste steht ("repeat as an
    // action" enthält "an").
    [/^(.+) – bei Erfolg (.+)$/, (m) => {
      const att = stueck(m[1]);
      if (att == null) return null;
      const folge = (window.DND_UI_EN || {})[m[2]] ?? austauschen(m[2]) ?? m[2];
      return `${att} – on a success: ${folge}`;
    }],
    [/^früher „(.+)“$/, (m) => `formerly “${m[1]}”`],
    [/^Unterklasse · (.+)$/, (m) => `Subclass · ${teil(m[1])}`],
    [/^Untervolk · (.+)$/, (m) => `Subrace · ${teil(m[1])}`],
    [/^Untervolk von (.+)$/, (m) => `Subrace of ${teil(m[1])}`],
    [/^Unterklasse von (.+)$/, (m) => `Subclass of ${teil(m[1])}`],
    [/^Merkmal: (.+)$/, (m) => `Feature: ${teil(m[1])}`],
    [/^✓ Abgeglichen um (.+) Uhr\.$/, (m) => `✓ Synced at ${m[1]}.`],
    // Listen: Kommas und "oder" trennen Teile, die einzeln im Wörterbuch stehen.
    [/^(.+) · Quelle: (.+)$/, (m) => `${teil(m[1])} · Source: ${punkte(m[2])}`],
    [/^(\d+) aus: (.+)$/, (m) => `${m[1]} from: ${liste(m[2])}`],
    [/^(\d+) from: (.+)$/, (m) => `${m[1]} from: ${liste(m[2])}`],
    [/^(\d+) Plätze vom (\d+)\. Grad$/, (m) => `${m[1]} slot${m[1] === "1" ? "" : "s"} of level ${m[2]}`],
    [/^8 \+ Übungsbonus \+ ([A-ZÄÖÜ]+)-Modifikator$/, (m) => `8 + proficiency bonus + ${abk(m[1])} modifier`],
    [/^Übungsbonus \+ ([A-ZÄÖÜ]+)-Modifikator$/, (m) => `Proficiency bonus + ${abk(m[1])} modifier`],
    [/^(.+) nach Stufe$/, (m) => `${teil(m[1])} by level`],
    [/^auf Stufe (\d+), (\d+) und (\d+) je einen Würfel mehr$/,
      (m) => `one more die at levels ${m[1]}, ${m[2]} and ${m[3]}`],
    [/^(\d+) Steigerung ist noch offen\.$/, (m) => `${m[1]} improvement is still open.`],
    [/^(\d+) Steigerungen sind noch offen\.$/, (m) => `${m[1]} improvements are still open.`],
    [/^Auf (.+) (\d+) darfst du Attributspunkte verteilen oder ein Talent nehmen\. Solange das offen ist, fehlen die Punkte auch auf dem Bogen\.$/,
      (m) => `At ${teil(m[1])} ${m[2]} you may distribute ability points or take a feat. While that is open, the points are missing on the sheet too.`],
    [/^Dunkelsicht auf ([\d.,]+) m\.$/, (m) => `Darkvision out to ${fuss(m[1])}.`],
    [/^(.+): (.+)$/, (m) => {
      // "Waffe: Leichte Armbrust und 20 Bolzen oder Eine beliebige einfache Waffe"
      const links = (window.DND_UI_EN || {})[m[1]];
      if (links == null) return null;
      return `${links}: ${oder(m[2])}`;
    }],
    [/^(.+) \+(\d+)$/, (m) => {
      const links = stueck(m[1]);
      return links == null ? null : `${links} +${m[2]}`;
    }],
    [/^keine$/, () => "none"],
    [/^Unterklasse ab Stufe$/, () => "Subclass from level"],
    [/^Zwei auf Stufe (\d+), danach bis zu (\w+) insgesamt\. Manche setzen eine Stufe oder eine Paktgabe voraus; beim Aufstieg darfst du eine tauschen\.$/,
      (m) => `Two at level ${m[1]}, up to ${m[2] === "acht" ? "eight" : m[2]} in all after that. Some require a level or a pact boon; when you gain a level you may swap one.`],
    [/^Genau eine auf Stufe (\d+)\.$/, (m) => `Exactly one at level ${m[1]}.`],
    [/^(.+), (.+)$/, (m) => {
      const z = liste(m[0]);
      return z === m[0] ? null : z;
    }],
    [/^Angemeldet als (.+)\.$/, (m) => `Signed in as ${m[1]}.`],
  ];
  function austauschen(kern) {
    for (const [re, nach] of MUSTER) {
      const m = re.exec(kern);
      if (!m) continue;
      let wert = null;
      try { wert = nach(m); } catch { wert = null; }
      // Ein Muster darf null liefern ("passt doch nicht") - dann zählt das
      // nächste. Sonst bliebe etwa jedes "Wort: Wort" ungeprüft hängen.
      if (wert != null && wert !== kern) return wert;
    }
    return null;
  }

  // Ein Stück Oberflächentext übersetzen. Gibt null zurück, wenn es keine
  // Übersetzung gibt - dann bleibt der Knoten unangetastet.
  function uiText(roh) {
    const ganz = String(roh);
    const kern = ganz.trim();
    if (!kern || !/[A-Za-zÄÖÜäöüß]/.test(kern)) return null;
    const tabelle = window.DND_UI_EN || {};
    // Im Quelltext stehen lange Sätze über mehrere Zeilen mit Einrückung; im
    // Wörterbuch stehen sie einzeilig. Deshalb wird zusätzlich mit
    // zusammengefalteten Leerräumen nachgeschlagen.
    const flach = kern.replace(/\s+/g, " ");
    const treffer = tabelle[kern] != null ? tabelle[kern]
      : tabelle[flach] != null ? tabelle[flach]
      : austauschen(flach);
    if (treffer == null) {
      if (deutschVerdaechtig(flach)) fehlend.add(flach);
      return null;
    }
    return ganz.replace(kern, treffer);
  }
  // Nur was wirklich deutsch aussieht, zählt als Lücke - Eigennamen,
  // Zahlenkolonnen und Abkürzungen sollen die Zahl nicht aufblähen.
  const STOPP = /\b(der|die|das|den|dem|des|ein|eine|einen|einem|und|oder|nicht|kein|keine|du|dein|deine|dich|ist|sind|wird|werden|hat|haben|für|mit|von|vom|auf|aus|bei|zum|zur|noch|wie|was|wo|alle|alles|mehr|nur|auch|schon|dann|hier|dort|sich|man|je|pro|bis|ab|an|im|zu|wähle|wählen|Stufe|Grad|Zauber|Waffe)\b/i;
  function deutschVerdaechtig(s) { return /[ÄÖÜäöüß]/.test(s) || STOPP.test(s); }

  // Ein Stück Text übersetzen, Zeile für Zeile. Das Dokument übersetzt der
  // Beobachter von selbst; ein PDF nicht - der Charakterbogen braucht deshalb
  // einen Weg, einzelne Werte zu übersetzen, bevor sie ins Formular gehen.
  function uebersetze(roh) {
    const ganz = String(roh == null ? "" : roh);
    if (aktuell !== "en" || !ganz.trim()) return ganz;
    return ganz.split("\n").map((zeile) => {
      const neu = uiText(zeile);
      return neu == null ? zeile : neu;
    }).join("\n");
  }

  const ATTRIBUTE = ["title", "placeholder", "aria-label", "alt"];
  let stillUmbauen = false;
  function uebersetzeDom(wurzel) {
    if (aktuell !== "en" || typeof document === "undefined") return 0;
    const ziel = wurzel || document.body;
    if (!ziel) return 0;
    let zahl = 0;
    stillUmbauen = true;
    try {
      const walker = document.createTreeWalker(ziel, NodeFilter.SHOW_TEXT, {
        acceptNode(n) {
          const eltern = n.parentElement;
          if (!eltern) return NodeFilter.FILTER_REJECT;
          const tag = eltern.tagName;
          if (tag === "SCRIPT" || tag === "STYLE" || tag === "TEXTAREA") return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        },
      });
      const knoten = [];
      for (let n = walker.nextNode(); n; n = walker.nextNode()) knoten.push(n);
      for (const n of knoten) {
        const neu = uiText(n.nodeValue);
        if (neu != null && neu !== n.nodeValue) { n.nodeValue = neu; zahl++; }
      }
      const elemente = ziel.nodeType === 1 ? [ziel, ...ziel.querySelectorAll("*")] : [...ziel.querySelectorAll("*")];
      for (const el of elemente) {
        for (const attr of ATTRIBUTE) {
          const wert = el.getAttribute && el.getAttribute(attr);
          if (!wert) continue;
          const neu = uiText(wert);
          if (neu != null && neu !== wert) { el.setAttribute(attr, neu); zahl++; }
        }
        // Knöpfe und Absenden-Felder tragen ihren Text im value-Attribut.
        if (el.tagName === "INPUT" && /^(button|submit|reset)$/i.test(el.type || "") && el.value) {
          const neu = uiText(el.value);
          if (neu != null && neu !== el.value) { el.value = neu; zahl++; }
        }
        // Das leere Auswahlfeld-Label steht im option-Text, der ist schon
        // als Textknoten erfasst - nichts weiter zu tun.
      }
    } finally {
      stillUmbauen = false;
    }
    return zahl;
  }

  // Alles, was nach dem Rendern noch dazukommt (Würfel, Dialoge, Meldungen),
  // bekommt derselbe Weg zu fassen. Ohne Beobachter müsste jede Stelle, die
  // DOM nachträglich einhängt, selbst daran denken.
  let beobachter = null;
  function beobachten() {
    if (typeof MutationObserver === "undefined" || beobachter || typeof document === "undefined" || !document.body) return;
    beobachter = new MutationObserver((eintraege) => {
      if (stillUmbauen || aktuell !== "en") return;
      for (const e of eintraege) {
        if (e.type === "childList") {
          for (const n of e.addedNodes) {
            if (n.nodeType === 1) uebersetzeDom(n);
            else if (n.nodeType === 3) {
              const neu = uiText(n.nodeValue);
              if (neu != null && neu !== n.nodeValue) { stillUmbauen = true; n.nodeValue = neu; stillUmbauen = false; }
            }
          }
        } else if (e.type === "characterData" && e.target.nodeType === 3) {
          const neu = uiText(e.target.nodeValue);
          if (neu != null && neu !== e.target.nodeValue) { stillUmbauen = true; e.target.nodeValue = neu; stillUmbauen = false; }
        }
      }
    });
    beobachter.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  window.DND_I18N = {
    SPRACHEN,
    sprache: () => aktuell,
    istEnglisch: () => aktuell === "en",
    setze,
    beiWechsel: (fn) => { hoerer.add(fn); return () => hoerer.delete(fn); },
    T, N, B, V,
    bereit: () => bereit,
    fehlende: () => [...fehlend],
    anwenden,
    wendeDatenAn,
    uebersetze,
    uebersetzeDom,
    beobachten,
    pfund, fuss, geld,
  };
  // Kurzformen, damit die Aufrufstellen lesbar bleiben.
  window.T = T;

  anwenden();
  if (typeof document !== "undefined") {
    const los = () => bereit.then(() => { beobachten(); uebersetzeDom(); });
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", los);
    else los();
  }
})();
