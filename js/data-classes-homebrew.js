// Klassenmerkmale und Unterklassen fuer die Homebrew-Klassen.
//
// Befund: von den 40 Klassen im Bestand haben 28 ueberhaupt keine
// Unterklassen und Merkmale nur auf den Stufen 1 und 2 - ein Bluthexer der
// Stufe 20 bekam ab Stufe 3 nichts mehr. Zugleich lieferte rulesFor() fuer
// jede dieser Klassen die Ersatzregel mit fest eingetragener
// Unterklassenstufe 3; die Zeitleiste meldete deshalb "Unterklasse offen",
// ohne dass es je etwas zu waehlen gab (siehe js/rules.js).
//
// Diese Datei fuellt die Luecke Klasse fuer Klasse. Den Anfang macht der
// Bluthexer - die mit Abstand bekannteste Homebrew-Klasse und die, an der
// der Fehler aufgefallen ist.
//
// Rechtlicher Rahmen wie im uebrigen Projekt: Stufenaufbau, Merkmalsnamen
// und Mechanik sind uebernommen (Spielmechanik ist nicht schutzfaehig), alle
// Saetze sind selbst geschrieben.
(function () {
  const D = window.DND_DATA;
  if (!D || !Array.isArray(D.classes)) return;

  const f = (name, text) => ({ name, text });
  const nameOf = (x) => (typeof x === "string" ? x : x && x.name) || "";

  // Merkmale einer Stufe ergaenzen, ohne vorhandene zu ueberschreiben - die
  // Stufen 1 und 2 stehen schon in js/data.js.
  function ergaenzeStufen(cls, stufen) {
    if (!cls) return;
    cls.featuresByLevel = cls.featuresByLevel || {};
    for (const [stufe, liste] of Object.entries(stufen)) {
      const vorhanden = (cls.featuresByLevel[stufe] = cls.featuresByLevel[stufe] || []);
      for (const merkmal of liste) {
        if (vorhanden.some((x) => nameOf(x) === nameOf(merkmal))) continue;
        vorhanden.push(merkmal);
      }
    }
  }

  function ergaenzeUnterklasse(cls, o) {
    if (!cls) return;
    cls.subclasses = cls.subclasses || [];
    if (cls.subclasses.some((s) => s.slug === o.slug)) return;
    cls.subclasses.push({
      slug: o.slug, name: o.name, description: o.description,
      featuresByLevel: o.featuresByLevel,
      source: cls.source || "Homebrew", isHomebrew: true,
    });
  }

  // ------------------------------------------------------------ Bluthexer
  const bh = D.classes.find((c) => c.slug === "homebrew-blood-hunter");
  if (bh) {
    // Die Klasse waehlt drei Fertigkeiten aus einer eigenen Liste; ohne diese
    // Angabe bot der Assistent alle achtzehn an.
    bh.skillChoices = {
      count: 3,
      from: ["acrobatics", "arcana", "athletics", "history", "insight", "investigation", "religion", "survival"],
    };
    bh.subclassLevel = 3;

    ergaenzeStufen(bh, {
      3: [f("Blutjäger-Orden",
        "Du schließt dich einem der Orden an, die das Blutritual auf ihre Weise auslegen. Deine Wahl gibt dir jetzt und auf den Stufen 7, 11, 15 und 18 Merkmale.")],
      4: [f("Attributssteigerung",
        "Du erhöhst einen Attributswert um 2 oder zwei Werte um je 1, bis zum Höchstwert 20 - oder du nimmst stattdessen ein Talent.")],
      5: [f("Extra-Angriff",
        "Nimmst du die Angriffsaktion, greifst du zweimal statt einmal an.")],
      6: [f("Brandmal der Züchtigung",
        "Belegst du eine Kreatur mit einem Blutmal, brandmarkst du sie zugleich. Bis zum Ende deiner nächsten langen Rast erleidet sie jedes Mal Nekroseschaden in Höhe deines Übungsbonus, wenn sie dir Schaden zufügt, und du weißt jederzeit, in welcher Richtung sie sich befindet. Anwendungen gleich deinem Übungsbonus je lange Rast.")],
      9: [f("Düstere Psychometrie",
        "Berührst du einen Gegenstand oder einen Ort, kannst du die Spuren von Finsternis daran lesen: Die Spielleitung beschreibt dir das dunkelste Ereignis, das dort geschah. Ein Wurf auf Nachforschen entscheidet, wie klar das Bild wird.")],
      11: [f("Verstärkter Blutmal-Fluch",
        "Du kannst einen Blutmal-Fluch verstärken: Er wirkt stärker als gewöhnlich, kostet dich dafür aber Trefferpunkte in Höhe deines Bluthexer-Grades. Die Zahl deiner Anwendungen steigt auf deinen Übungsbonus plus eins.")],
      12: [f("Attributssteigerung",
        "Du erhöhst einen Attributswert um 2 oder zwei Werte um je 1, bis zum Höchstwert 20 - oder du nimmst stattdessen ein Talent.")],
      13: [f("Verbesserter Karmesinrot-Ritus",
        "Der Ritus kostet dich weiterhin Blut, zahlt sich aber besser aus: Der Zusatzschaden deiner geweihten Waffe steigt auf 1W6, und du kannst den Ritus auf zwei Waffen zugleich legen.")],
      14: [f("Gehärtete Seele",
        "Jahre im Umgang mit Furchtbarem haben dich abgestumpft: Du hast Vorteil bei Rettungswürfen gegen Verängstigung und gegen Bezauberung.")],
      16: [f("Attributssteigerung",
        "Du erhöhst einen Attributswert um 2 oder zwei Werte um je 1, bis zum Höchstwert 20 - oder du nimmst stattdessen ein Talent.")],
      17: [f("Meisterhafter Blutmal-Fluch",
        "Deine Flüche greifen weiter und tiefer: Die Reichweite verdoppelt sich, und du darfst einen Fluch je lange Rast verstärken, ohne dafür Trefferpunkte zu zahlen.")],
      19: [f("Attributssteigerung",
        "Du erhöhst einen Attributswert um 2 oder zwei Werte um je 1, bis zum Höchstwert 20 - oder du nimmst stattdessen ein Talent.")],
      20: [f("Sanguine Meisterschaft",
        "Dein Körper hat sich an den Preis gewöhnt. Die Trefferpunkte, die dich ein Karmesinrot-Ritus oder ein verstärkter Fluch kostet, halbieren sich, und wenn du auf 0 Trefferpunkte fällst, kannst du einmal je lange Rast stattdessen mit 1 Trefferpunkt stehen bleiben.")],
    });

    ergaenzeUnterklasse(bh, {
      slug: "order-of-the-ghostslayer", name: "Orden des Geisterschlächters",
      description: "Der älteste Orden: Bluthexer, die sich gegen die Untoten und alles Körperlose stellen. Ihr Ritus brennt auch dort, wo eine Klinge sonst durch Nebel führe.",
      featuresByLevel: {
        3: [f("Rite of the Dawn – Ritus der Morgenröte",
          "Du kennst einen zusätzlichen Ritus: Deine geweihte Waffe verursacht gleißenden Schaden statt einer anderen Art, und gegen Untote würfelst du den Zusatzschaden doppelt. Solange der Ritus brennt, hast du Resistenz gegen Nekroseschaden."),
          f("Kurskorrektur",
            "Du hast Vorteil auf Rettungswürfe gegen die Fähigkeiten von Untoten.")],
        7: [f("Ätherischer Schritt",
          "Du kannst als Bonusaktion für einen Augenblick halb in die Ätherebene treten: Bis zum Ende deines Zuges gehst du durch Kreaturen und Gegenstände hindurch. Einmal je kurze oder lange Rast.")],
        11: [f("Blutmal-Fluch der Bindung",
          "Ein neuer Fluch: Die getroffene Kreatur kann sich bis zum Ende ihres nächsten Zuges nicht teleportieren und keine Ebene wechseln. Verstärkt hältst du sie zusätzlich fest.")],
        15: [f("Reinigende Klinge",
          "Untote, die du mit einer Waffe unter dem Ritus der Morgenröte triffst, müssen einen Konstitutionsrettungswurf bestehen oder erleiden zusätzlich gleißenden Schaden in Höhe deiner halben Bluthexer-Stufe.")],
        18: [f("Ewige Wacht",
          "Der Ritus der Morgenröte erlischt nicht mehr von selbst, solange du bei Bewusstsein bist, und kostet dich beim Entfachen keine Trefferpunkte mehr.")],
      },
    });

    ergaenzeUnterklasse(bh, {
      slug: "order-of-the-lycan", name: "Orden des Lykaners",
      description: "Bluthexer, die den Fluch des Gestaltwandels bewusst in sich tragen und ihn im Kampf von der Leine lassen - wohl wissend, dass er auch sie selbst fressen kann.",
      featuresByLevel: {
        3: [f("Hybridgestalt",
          "Als Bonusaktion nimmst du eine Zwischengestalt an: Du erhältst Klauenangriffe (1W6 Hiebschaden, Geschicklichkeit oder Stärke), Vorteil auf Stärkeproben, Dunkelsicht und schnelle Selbstheilung. Zweimal je lange Rast, bis zu einer Stunde."),
          f("Fluch des Lykaners",
            "Du hast Resistenz gegen Nekroseschaden, aber Verwundbarkeit gegen Silberwaffen. Verlierst du in Hybridgestalt die Beherrschung, greifst du das nächstbeste Ziel an - auch Verbündete.")],
        7: [f("Stählerne Zähmung",
          "Die Selbstheilung deiner Hybridgestalt steigt, und du hast Vorteil auf den Wurf, mit dem du die Beherrschung behältst.")],
        11: [f("Blutmal-Fluch des Rudels",
          "Ein neuer Fluch: Verbündete in deiner Nähe haben Vorteil auf Angriffswürfe gegen die verfluchte Kreatur. Verstärkt gilt das für jeden, der sie sehen kann.")],
        15: [f("Wilde Ausdauer",
          "In Hybridgestalt erhältst du Resistenz gegen Wucht-, Hieb- und Stichschaden aus nichtmagischen Angriffen, die nicht aus Silber sind.")],
        18: [f("Herr des Fluchs",
          "Du wechselst die Gestalt nach Belieben und beliebig oft, und du verlierst die Beherrschung nicht mehr. Deine Klauen zählen als magisch.")],
      },
    });

    ergaenzeUnterklasse(bh, {
      slug: "order-of-the-profane-soul", name: "Orden der ruchlosen Seele",
      description: "Bluthexer, die einen Pakt geschlossen haben, um ihren Feinden mit deren eigenen Mitteln zu begegnen. Der Preis dafür steht in einem Vertrag, den sie selten vorzeigen.",
      featuresByLevel: {
        3: [f("Pakt der Jagd",
          "Du erhältst Zauberwirken nach Art des Hexenmeisters: Charisma ist dein Zauberattribut, du kennst zwei Zaubertricks und einige Zauber, und deine wenigen Zauberplätze kehren nach einer kurzen Rast zurück."),
          f("Ruchloser Patron",
            "Du wählst einen Patron. Er gibt dir jetzt und auf Stufe 7 ein zusätzliches Merkmal und erweitert deine Zauberliste.")],
        7: [f("Mystische Anrufung",
          "Du erhältst eine Anrufung des Hexenmeisters deiner Wahl, deren Voraussetzungen du erfüllst.")],
        11: [f("Blutmal-Fluch des Bruchs",
          "Ein neuer Fluch: Der nächste Zauber, den die verfluchte Kreatur wirkt, misslingt, wenn sie einen Konstitutionsrettungswurf nicht besteht. Verstärkt verliert sie zusätzlich den Zauberplatz.")],
        15: [f("Ritus der Rache",
          "Fällt eine Kreatur, die du mit deinem Brandmal gezeichnet hast, erhältst du einen verbrauchten Zauberplatz zurück. Einmal je kurze Rast.")],
        18: [f("Unheilige Klinge",
          "Du kannst einen deiner Zauber durch deine geweihte Waffe wirken: Triffst du, verursacht der Zauber automatisch Höchstschaden. Einmal je lange Rast.")],
      },
    });

    ergaenzeUnterklasse(bh, {
      slug: "order-of-the-mutant", name: "Orden des Mutanten",
      description: "Bluthexer, die ihren Körper zum Labor machen: Elixiere aus Gift, Blut und Alchemie verändern sie vor dem Kampf - und zehren danach an ihnen.",
      featuresByLevel: {
        3: [f("Formeln",
          "Du kennst vier Mutagen-Formeln. Nach einer langen Rast braust du Mutagene in Höhe deines Übungsbonus, die bis zur nächsten langen Rast haltbar sind."),
          f("Mutagen-Kunde",
            "Als Bonusaktion trinkst du ein Mutagen. Jedes hebt eine Eigenschaft für eine Stunde und drückt dafür eine andere; mehrere zugleich wirken, ihre Nachteile aber auch.")],
        7: [f("Starke Mutagene",
          "Deine Mutagene wirken stärker, und du kennst zwei weitere Formeln. Du hast Vorteil auf Rettungswürfe gegen Gift.")],
        11: [f("Blutmal-Fluch der Auszehrung",
          "Ein neuer Fluch: Die verfluchte Kreatur erhält bis zum Ende ihres nächsten Zuges Verwundbarkeit gegen eine Schadensart deiner Wahl. Verstärkt gilt das für den ganzen Kampf.")],
        15: [f("Beschleunigter Stoffwechsel",
          "Du kannst ein Mutagen als Teil derselben Bonusaktion trinken, mit der du einen Ritus entfachst, und ein verbrauchtes Mutagen einmal je kurze Rast neu brauen.")],
        18: [f("Vollendete Form",
          "Die Nachteile deiner Mutagene entfallen. Du bist immun gegen Gift und gegen den Zustand Vergiftet.")],
      },
    });
  }
})();
