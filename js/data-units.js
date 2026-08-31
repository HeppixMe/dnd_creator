// Einheiten-Nachbesserung fuer die generierte Datendatei.
//
// js/data.js ist auto-generiert ("do not hand-edit"), deshalb liegen
// Korrekturen wie ueberall in diesem Projekt als Overlay daneben.
//
// Der Bestand ist fast durchweg metrisch - Gewichte in kg, Zauberreichweiten
// und Monsterbewegung in Metern. Uebrig geblieben waren einzelne Stellen, an
// denen noch imperiale Einheiten im Text standen. Die Bewegungsrate der
// Voelker ist bewusst NICHT hier: sie steht als blanke Zahl in Fuss in den
// Daten und wird an genau einer Stelle umgerechnet (R.metersFromFeet in
// js/rules.js), damit die Zahl selbst mit den 5e-Tabellen vergleichbar bleibt.
(function () {
  const D = window.DND_DATA;
  if (!D) return;

  // Reichweiten: "1 mile" ist in der deutschen Ausgabe 1,5 km.
  for (const spell of D.spells || []) {
    if (typeof spell.range !== "string") continue;
    spell.range = spell.range
      .replace(/\b1 mile\b/gi, "1,5 km")
      .replace(/\b(\d+) miles\b/gi, (_, n) => `${String(Number(n) * 1.5).replace(".", ",")} km`);
  }

  // Beschreibungstexte mit imperialen Angaben. Bewusst als Liste konkreter
  // Ersetzungen statt als Regel: eine automatische Umrechnung im Fliesstext
  // trifft frueher oder spaeter etwas, das keine Masszahl ist.
  const ITEM_TEXTE = {
    "srd-gear-backpack": {
      von: "Fasst 1 Kubikfuß bzw. 30 Pfund Ausrüstung.",
      nach: "Fasst etwa 30 Liter bzw. 13,5 kg Ausrüstung.",
    },
    "srd-magic-bag-of-holding": {
      von: "Innenraum größer als das Äußere, fasst bis zu 227 kg auf 2 Kubikfuß.",
      nach: "Innenraum größer als das Äußere, fasst bis zu 227 kg in etwa 60 Litern.",
    },
  };
  const SPELL_TEXTE = {
    "srd-locate-creature": {
      von: "in 1.000 Fuß",
      nach: "in 300 Metern",
    },
  };

  // Ersetzt wird nur, wenn der erwartete Text auch wirklich dasteht. Wird
  // js/data.js neu erzeugt und der Satz aendert sich, faellt die Korrektur
  // still weg statt einen fremden Text zu verstuemmeln - und der
  // Einheiten-Test schlaegt an.
  for (const item of D.items || []) {
    const fix = ITEM_TEXTE[item.slug];
    if (fix && typeof item.description === "string" && item.description.includes(fix.von)) {
      item.description = item.description.replace(fix.von, fix.nach);
    }
  }
  for (const spell of D.spells || []) {
    const fix = SPELL_TEXTE[spell.slug];
    if (fix && typeof spell.description === "string" && spell.description.includes(fix.von)) {
      spell.description = spell.description.replace(fix.von, fix.nach);
    }
  }
})();
