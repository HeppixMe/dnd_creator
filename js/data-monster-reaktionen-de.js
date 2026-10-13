// Fehlende Reaktionen der Monster.
//
// Zwölf Monster hatten im Datenbestand keine Reaktion, obwohl das SRD 5.1
// ihnen eine gibt - gerade die, auf die es am Spieltisch ankommt: Parieren
// erhöht die Rüstungsklasse mitten im Angriff, Zerteilen macht aus einem
// Schlamm zwei. Aufgefallen beim Abgleich mit der SRD-Schnittstelle: dort
// stand je eine Reaktion, bei uns keine.
//
// Die Texte sind die Mechanik des SRD 5.1 (CC-BY-4.0) auf Deutsch; die
// englische Fassung kommt wie bei allen Monsterblöcken aus der Quelle selbst
// (js/i18n-monsters-en.js).
(function () {
  const D = window.DND_DATA;
  if (!D || !Array.isArray(D.monsters)) return;

  // Parieren unterscheidet sich nur im Bonus - der hängt am Übungsbonus der
  // Kreatur, deshalb steht er je Eintrag. Ohne Pronomen formuliert, damit
  // derselbe Satz für Ritter, Erinnye und Marilith trägt.
  const parieren = (bonus) => ({
    name: "Parieren",
    description: `Erhöht die eigene Rüstungsklasse um ${bonus} gegen einen Nahkampfangriff, der treffen würde. Nur möglich, solange der Angreifer sichtbar ist und eine Nahkampfwaffe geführt wird.`,
  });
  // Zerteilen: Schlämme, die sich teilen, statt Schaden zu nehmen.
  const zerteilen = (einzahl, mehrzahl) => ({
    name: "Zerteilen",
    description: `Bei Blitz- oder Hiebschaden teilt sich ${einzahl} mittlerer oder größerer Gestalt mit noch mindestens 10 Trefferpunkten in zwei neue ${mehrzahl}. Die neuen haben je die Hälfte der Trefferpunkte (abgerundet) und sind eine Größenkategorie kleiner.`,
  });

  const REAKTIONEN = {
    "srd-monster-bandit-captain": [parieren(2)],
    "srd-monster-knight": [parieren(2)],
    "srd-monster-noble": [parieren(2)],
    "srd-monster-gladiator": [parieren(3)],
    "srd-monster-erinyes": [parieren(4)],
    "srd-monster-marilith": [parieren(5)],
    "srd-monster-black-pudding": [zerteilen("ein Schwarzer Blob", "Blobs")],
    "srd-monster-ochre-jelly": [zerteilen("eine Ockergallerte", "Gallerten")],
    "srd-monster-chain-devil": [{
      name: "Verstörende Maske",
      description: "Beginnt eine Kreatur, die der Teufel sehen kann, ihren Zug im Umkreis von 9 Metern, kann er sich für sie als verstorbener Angehöriger oder verhasster Feind erscheinen lassen. Sieht die Kreatur den Teufel, muss sie einen Rettungswurf auf Weisheit gegen SG 14 bestehen oder ist bis zum Ende ihres Zuges verängstigt.",
    }],
    "srd-monster-shield-guardian": [{
      name: "Schildwache",
      description: "Greift jemand den Träger des Amuletts an, gibt der Schildwächter ihm +2 auf die Rüstungsklasse, sofern er höchstens 1,5 Meter von ihm entfernt steht.",
    }],
    "srd-monster-shrieker": [{
      name: "Schreien",
      description: "Kommt helles Licht oder eine Kreatur in den Umkreis von 9 Metern, stößt der Kreischer einen Schrei aus, der 90 Meter weit zu hören ist. Er schreit weiter, bis die Störung außer Reichweite ist, und danach noch 1W4 seiner Züge lang.",
    }],
    "srd-monster-stone-giant": [{
      name: "Felsen fangen",
      description: "Wird ein Felsen oder ein ähnlicher Gegenstand auf den Riesen geworfen, kann er ihn mit einem gelungenen Rettungswurf auf Geschicklichkeit gegen SG 10 auffangen und nimmt davon keinen Wuchtschaden.",
    }],
  };

  let geaendert = 0;
  for (const m of D.monsters) {
    const neu = REAKTIONEN[m.slug];
    // Nur ergänzen, nie überschreiben: hat ein Monster schon Reaktionen,
    // bleiben sie stehen.
    if (!neu || (Array.isArray(m.reactions) && m.reactions.length)) continue;
    m.reactions = neu;
    geaendert++;
  }
  D.monsterReaktionenErgaenzt = geaendert;
})();
