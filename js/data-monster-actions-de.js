// Deutsche Texte fuer die Monsterbloecke, die nur als englisches Original
// im Bestand standen.
//
// js/data.js liess 314 von 1.491 Aktions-, Faehigkeits- und Reaktionstexten
// unuebersetzt und haengte stattdessen "(Original engl.: ...)" an - bei 194
// der 334 Kreaturen. Genau dort stehen die Zahlen, die man am Tisch braucht:
// Rettungswurf-SG, Reichweite, Schadenswuerfel.
//
// Alle Entfernungen sind metrisch (0,3 m je Fuss, wie im Rest der App),
// Wuerfel deutsch geschrieben (12W10 statt 12d10). Namen und Mechanik sind
// uebernommen - beides nicht schutzfaehig -, die Saetze selbst geschrieben.
//
// Ersetzt wird nur, was tatsaechlich noch den englischen Vermerk traegt.
// Wird js/data.js neu erzeugt und bringt eigene Uebersetzungen mit, faellt
// diese Datei still weg statt einen fremden Text zu ueberschreiben.
(function () {
  const D = window.DND_DATA;
  if (!D || !Array.isArray(D.monsters)) return;

  // slug: { Aktionsname: deutscher Text }
  const TEXTE = {
    "srd-monster-aboleth": {
      "Mehrfachangriff": "Drei Angriffe mit den Tentakeln.",
      "Versklaven": "Zielt auf eine sichtbare Kreatur in **9 Metern**. Sie muss einen **Weisheitsrettungswurf gegen SG 14** bestehen oder ist **bezaubert**, bis der Aboleth stirbt oder sich auf einer anderen Existenzebene befindet. Solange steht sie unter seiner Kontrolle, kann keine Reaktionen nutzen, und beide verständigen sich über beliebige Entfernung telepathisch.\n\nNimmt die Kreatur Schaden, darf sie den Wurf wiederholen; gelingt er, endet die Wirkung. Ist sie mindestens **1,5 Kilometer** entfernt, darf sie es zusätzlich **einmal je 24 Stunden** versuchen.",
    },
    "srd-monster-adult-black-dragon": {
      "Furchteinflößende Präsenz": "Jede Kreatur nach Wahl des Drachen, die sich in **36 Metern** befindet und ihn wahrnimmt, muss einen **Weisheitsrettungswurf gegen SG 16** bestehen oder ist **1 Minute lang verängstigt**. Am Ende jedes ihrer Züge darf sie den Rettungswurf wiederholen; gelingt er, endet die Wirkung für sie. Wer den Wurf besteht oder die Wirkung abschüttelt, ist gegen die Furchteinflößende Präsenz dieses Drachen **24 Stunden lang immun**.",
      "Mehrfachangriff": "Darf die Furchteinflößende Präsenz einsetzen und führt dann drei Angriffe aus: einen Biss und zwei mit den Klauen.",
      "Säureatem": "Speit Säure in einer **Linie von 18 Metern Länge und 1,5 Metern Breite** aus. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 18** bestehen: bei Misserfolg **12W8 Säureschaden**, bei Erfolg die Hälfte.",
    },
    "srd-monster-adult-blue-dragon": {
      "Blitzatem": "Speit Blitze in einer **Linie von 27 Metern Länge und 1,5 Metern Breite**. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 19** bestehen: bei Misserfolg **12W10 Blitzschaden**, bei Erfolg die Hälfte.",
      "Furchteinflößende Präsenz": "Jede Kreatur nach Wahl des Drachen, die sich in **36 Metern** befindet und ihn wahrnimmt, muss einen **Weisheitsrettungswurf gegen SG 17** bestehen oder ist **1 Minute lang verängstigt**. Am Ende jedes ihrer Züge darf sie den Rettungswurf wiederholen; gelingt er, endet die Wirkung für sie. Wer den Wurf besteht oder die Wirkung abschüttelt, ist gegen die Furchteinflößende Präsenz dieses Drachen **24 Stunden lang immun**.",
      "Mehrfachangriff": "Darf die Furchteinflößende Präsenz einsetzen und führt dann drei Angriffe aus: einen Biss und zwei mit den Klauen.",
    },
    "srd-monster-adult-brass-dragon": {
      "Furchteinflößende Präsenz": "Jede Kreatur nach Wahl des Drachen, die sich in **36 Metern** befindet und ihn wahrnimmt, muss einen **Weisheitsrettungswurf gegen SG 16** bestehen oder ist **1 Minute lang verängstigt**. Am Ende jedes ihrer Züge darf sie den Rettungswurf wiederholen; gelingt er, endet die Wirkung für sie. Wer den Wurf besteht oder die Wirkung abschüttelt, ist gegen die Furchteinflößende Präsenz dieses Drachen **24 Stunden lang immun**.",
      "Mehrfachangriff": "Darf die Furchteinflößende Präsenz einsetzen und führt dann drei Angriffe aus: einen Biss und zwei mit den Klauen.",
      "Odemwaffen": "Wählt eine der folgenden Odemwaffen.\n\n**Feuerodem.** Speit Feuer in einer **Linie von 18 Metern Länge und 1,5 Metern Breite** aus. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 18** bestehen: bei Misserfolg **13W6 Feuerschaden**, bei Erfolg die Hälfte.\n\n**Schlafodem.** Stößt Schlafgas in einem **Kegel von 18 Metern** aus. Jede Kreatur darin muss einen **Konstitutionsrettungswurf gegen SG 18** bestehen oder wird **10 Minuten lang bewusstlos**. Die Wirkung endet, sobald die Kreatur Schaden nimmt oder jemand sie mit einer Aktion weckt.",
    },
    "srd-monster-adult-bronze-dragon": {
      "Furchteinflößende Präsenz": "Jede Kreatur nach Wahl des Drachen, die sich in **36 Metern** befindet und ihn wahrnimmt, muss einen **Weisheitsrettungswurf gegen SG 17** bestehen oder ist **1 Minute lang verängstigt**. Am Ende jedes ihrer Züge darf sie den Rettungswurf wiederholen; gelingt er, endet die Wirkung für sie. Wer den Wurf besteht oder die Wirkung abschüttelt, ist gegen die Furchteinflößende Präsenz dieses Drachen **24 Stunden lang immun**.",
      "Mehrfachangriff": "Darf die Furchteinflößende Präsenz einsetzen und führt dann drei Angriffe aus: einen Biss und zwei mit den Klauen.",
      "Odemwaffen": "Wählt eine der folgenden Odemwaffen.\n\n**Blitzodem.** Speit Blitze in einer **Linie von 27 Metern Länge und 1,5 Metern Breite** aus. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 19** bestehen: bei Misserfolg **12W10 Blitzschaden**, bei Erfolg die Hälfte.\n\n**Abstoßender Odem.** Stößt abstoßende Energie in einem **Kegel von 9 Metern** aus. Jede Kreatur darin muss einen **Stärkerettungswurf gegen SG 19** bestehen oder wird **60 Meter** vom Drachen fortgestoßen.",
    },
    "srd-monster-adult-copper-dragon": {
      "Furchteinflößende Präsenz": "Jede Kreatur nach Wahl des Drachen, die sich in **36 Metern** befindet und ihn wahrnimmt, muss einen **Weisheitsrettungswurf gegen SG 16** bestehen oder ist **1 Minute lang verängstigt**. Am Ende jedes ihrer Züge darf sie den Rettungswurf wiederholen; gelingt er, endet die Wirkung für sie. Wer den Wurf besteht oder die Wirkung abschüttelt, ist gegen die Furchteinflößende Präsenz dieses Drachen **24 Stunden lang immun**.",
      "Mehrfachangriff": "Darf die Furchteinflößende Präsenz einsetzen und führt dann drei Angriffe aus: einen Biss und zwei mit den Klauen.",
      "Odemwaffen": "Wählt eine der folgenden Odemwaffen.\n\n**Säureodem.** Speit Säure in einer **Linie von 18 Metern Länge und 1,5 Metern Breite** aus. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 18** bestehen: bei Misserfolg **12W8 Säureschaden**, bei Erfolg die Hälfte.\n\n**Verlangsamender Odem.** Stößt zähes Gas in einem **Kegel von 18 Metern** aus. Jede Kreatur darin muss einen **Konstitutionsrettungswurf gegen SG 18** bestehen. Bei Misserfolg ist sie **1 Minute lang verlangsamt**: sie kann keine Reaktionen nutzen, nur eine Aktion **oder** eine Bonusaktion je Zug, und höchstens einen Waffenangriff je Aktion. Am Ende jedes Zuges darf sie den Wurf wiederholen.",
    },
    "srd-monster-adult-gold-dragon": {
      "Furchteinflößende Präsenz": "Jede Kreatur nach Wahl des Drachen, die sich in **36 Metern** befindet und ihn wahrnimmt, muss einen **Weisheitsrettungswurf gegen SG 21** bestehen oder ist **1 Minute lang verängstigt**. Am Ende jedes ihrer Züge darf sie den Rettungswurf wiederholen; gelingt er, endet die Wirkung für sie. Wer den Wurf besteht oder die Wirkung abschüttelt, ist gegen die Furchteinflößende Präsenz dieses Drachen **24 Stunden lang immun**.",
      "Mehrfachangriff": "Darf die Furchteinflößende Präsenz einsetzen und führt dann drei Angriffe aus: einen Biss und zwei mit den Klauen.",
      "Odemwaffen": "Wählt eine der folgenden Odemwaffen.\n\n**Feuerodem.** Stößt Feuer in einem **Kegel von 18 Metern** aus. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 21** bestehen: bei Misserfolg **12W10 Feuerschaden**, bei Erfolg die Hälfte.\n\n**Schwächender Odem.** Stößt zehrendes Gas in einem **Kegel von 18 Metern** aus. Jede Kreatur darin muss einen **Stärkerettungswurf gegen SG 21** bestehen oder hat **1 Minute lang Nachteil** auf Angriffswürfe, die auf Stärke beruhen, sowie auf Stärkeproben und Stärkerettungswürfe. Am Ende jedes Zuges darf sie den Wurf wiederholen.",
    },
    "srd-monster-adult-green-dragon": {
      "Furchteinflößende Präsenz": "Jede Kreatur nach Wahl des Drachen, die sich in **36 Metern** befindet und ihn wahrnimmt, muss einen **Weisheitsrettungswurf gegen SG 16** bestehen oder ist **1 Minute lang verängstigt**. Am Ende jedes ihrer Züge darf sie den Rettungswurf wiederholen; gelingt er, endet die Wirkung für sie. Wer den Wurf besteht oder die Wirkung abschüttelt, ist gegen die Furchteinflößende Präsenz dieses Drachen **24 Stunden lang immun**.",
      "Giftatem": "Stößt poisonous gas in einem **Kegel von 18 Metern** aus. Jede Kreatur darin muss einen **Konstitutionsrettungswurf gegen SG 18** bestehen: bei Misserfolg **16W6 Giftschaden**, bei Erfolg die Hälfte.",
      "Mehrfachangriff": "Darf die Furchteinflößende Präsenz einsetzen und führt dann drei Angriffe aus: einen Biss und zwei mit den Klauen.",
    },
    "srd-monster-adult-red-dragon": {
      "Feuerodem": "Stößt Feuer in einem **Kegel von 18 Metern** aus. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 21** bestehen: bei Misserfolg **18W6 Feuerschaden**, bei Erfolg die Hälfte.",
      "Furchteinflößende Präsenz": "Jede Kreatur nach Wahl des Drachen, die sich in **36 Metern** befindet und ihn wahrnimmt, muss einen **Weisheitsrettungswurf gegen SG 19** bestehen oder ist **1 Minute lang verängstigt**. Am Ende jedes ihrer Züge darf sie den Rettungswurf wiederholen; gelingt er, endet die Wirkung für sie. Wer den Wurf besteht oder die Wirkung abschüttelt, ist gegen die Furchteinflößende Präsenz dieses Drachen **24 Stunden lang immun**.",
      "Mehrfachangriff": "Darf die Furchteinflößende Präsenz einsetzen und führt dann drei Angriffe aus: einen Biss und zwei mit den Klauen.",
    },
    "srd-monster-adult-silver-dragon": {
      "Furchteinflößende Präsenz": "Jede Kreatur nach Wahl des Drachen, die sich in **36 Metern** befindet und ihn wahrnimmt, muss einen **Weisheitsrettungswurf gegen SG 18** bestehen oder ist **1 Minute lang verängstigt**. Am Ende jedes ihrer Züge darf sie den Rettungswurf wiederholen; gelingt er, endet die Wirkung für sie. Wer den Wurf besteht oder die Wirkung abschüttelt, ist gegen die Furchteinflößende Präsenz dieses Drachen **24 Stunden lang immun**.",
      "Mehrfachangriff": "Darf die Furchteinflößende Präsenz einsetzen und führt dann drei Angriffe aus: einen Biss und zwei mit den Klauen.",
      "Odemwaffen": "Wählt eine der folgenden Odemwaffen.\n\n**Kälteodem.** Stößt einen eisigen Hauch in einem **Kegel von 18 Metern** aus. Jede Kreatur darin muss einen **Konstitutionsrettungswurf gegen SG 20** bestehen: bei Misserfolg **13W8 Kälteschaden**, bei Erfolg die Hälfte.\n\n**Lähmender Odem.** Stößt lähmendes Gas in einem **Kegel von 18 Metern** aus. Jede Kreatur darin muss einen **Konstitutionsrettungswurf gegen SG 20** bestehen oder ist **1 Minute lang paralysiert**. Am Ende jedes ihrer Züge darf sie den Wurf wiederholen; gelingt er, endet die Wirkung.",
    },
    "srd-monster-adult-white-dragon": {
      "Furchteinflößende Präsenz": "Jede Kreatur nach Wahl des Drachen, die sich in **36 Metern** befindet und ihn wahrnimmt, muss einen **Weisheitsrettungswurf gegen SG 14** bestehen oder ist **1 Minute lang verängstigt**. Am Ende jedes ihrer Züge darf sie den Rettungswurf wiederholen; gelingt er, endet die Wirkung für sie. Wer den Wurf besteht oder die Wirkung abschüttelt, ist gegen die Furchteinflößende Präsenz dieses Drachen **24 Stunden lang immun**.",
      "Kälteatem": "Stößt einen eisigen Hauch in einem **Kegel von 18 Metern** aus. Jede Kreatur darin muss einen **Konstitutionsrettungswurf gegen SG 19** bestehen: bei Misserfolg **12W8 Kälteschaden**, bei Erfolg die Hälfte.",
      "Mehrfachangriff": "Darf die Furchteinflößende Präsenz einsetzen und führt dann drei Angriffe aus: einen Biss und zwei mit den Klauen.",
    },
    "srd-monster-air-elemental": {
      "Mehrfachangriff": "Zwei Schlagangriffe.",
      "Wirbelwind": "Jede Kreatur im Feld des Elementars muss einen **Stärkerettungswurf gegen SG 13** bestehen. Misslingt er, erleidet sie **3W8+2 Wuchtschaden**, wird **bis zu 6 Meter** in eine zufällige Richtung geschleudert und fällt hin. Prallt sie dabei gegen ein Hindernis, kommen **1W6 Wuchtschaden je 3 Meter Flugstrecke** hinzu. Trifft sie eine andere Kreatur, muss diese einen **Geschicklichkeitsrettungswurf gegen SG 13** bestehen oder erleidet denselben Schaden und fällt ebenfalls hin.\n\nBei bestandenem Rettungswurf gibt es halben Wuchtschaden, kein Schleudern und kein Hinfallen.",
    },
    "srd-monster-ancient-black-dragon": {
      "Furchteinflößende Präsenz": "Jede Kreatur nach Wahl des Drachen, die sich in **36 Metern** befindet und ihn wahrnimmt, muss einen **Weisheitsrettungswurf gegen SG 19** bestehen oder ist **1 Minute lang verängstigt**. Am Ende jedes ihrer Züge darf sie den Rettungswurf wiederholen; gelingt er, endet die Wirkung für sie. Wer den Wurf besteht oder die Wirkung abschüttelt, ist gegen die Furchteinflößende Präsenz dieses Drachen **24 Stunden lang immun**.",
      "Mehrfachangriff": "Darf die Furchteinflößende Präsenz einsetzen und führt dann drei Angriffe aus: einen Biss und zwei mit den Klauen.",
      "Säureatem": "Speit Säure in einer **Linie von 27 Metern Länge und 3 Metern Breite** aus. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 22** bestehen: bei Misserfolg **15W8 Säureschaden**, bei Erfolg die Hälfte.",
    },
    "srd-monster-ancient-blue-dragon": {
      "Blitzatem": "Speit Blitze in einer **Linie von 36 Metern Länge und 3 Metern Breite** aus. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 23** bestehen: bei Misserfolg **16W10 Blitzschaden**, bei Erfolg die Hälfte.",
      "Furchteinflößende Präsenz": "Jede Kreatur nach Wahl des Drachen, die sich in **36 Metern** befindet und ihn wahrnimmt, muss einen **Weisheitsrettungswurf gegen SG 20** bestehen oder ist **1 Minute lang verängstigt**. Am Ende jedes ihrer Züge darf sie den Rettungswurf wiederholen; gelingt er, endet die Wirkung für sie. Wer den Wurf besteht oder die Wirkung abschüttelt, ist gegen die Furchteinflößende Präsenz dieses Drachen **24 Stunden lang immun**.",
      "Mehrfachangriff": "Darf die Furchteinflößende Präsenz einsetzen und führt dann drei Angriffe aus: einen Biss und zwei mit den Klauen.",
    },
    "srd-monster-ancient-brass-dragon": {
      "Furchteinflößende Präsenz": "Jede Kreatur nach Wahl des Drachen, die sich in **36 Metern** befindet und ihn wahrnimmt, muss einen **Weisheitsrettungswurf gegen SG 18** bestehen oder ist **1 Minute lang verängstigt**. Am Ende jedes ihrer Züge darf sie den Rettungswurf wiederholen; gelingt er, endet die Wirkung für sie. Wer den Wurf besteht oder die Wirkung abschüttelt, ist gegen die Furchteinflößende Präsenz dieses Drachen **24 Stunden lang immun**.",
      "Gestalt wechseln": "Verwandelt sich in einen Humanoiden oder ein Tier mit **höchstens dem eigenen Herausforderungsgrad** – oder zurück in die wahre Gestalt. Beim Tod kehrt er ohnehin zurück. Getragene Ausrüstung wird aufgenommen oder mitgeführt (freie Wahl).\n\nIn der neuen Gestalt behält der Drache Gesinnung, Trefferpunkte, Trefferwürfel, Sprachfähigkeit, Übungen, Legendären Widerstand, Hortaktionen sowie Intelligenz, Weisheit und Charisma – und diese Aktion. Alles Übrige stammt aus der neuen Gestalt, ausgenommen deren Klassenmerkmale und legendäre Aktionen.",
      "Mehrfachangriff": "Darf die Furchteinflößende Präsenz einsetzen und führt dann drei Angriffe aus: einen Biss und zwei mit den Klauen.",
      "Odemwaffen": "Wählt eine der folgenden Odemwaffen.\n\n**Feuerodem.** Speit Feuer in einer **Linie von 27 Metern Länge und 3 Metern Breite** aus. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 21** bestehen: bei Misserfolg **16W6 Feuerschaden**, bei Erfolg die Hälfte.\n\n**Schlafodem.** Stößt Schlafgas in einem **Kegel von 27 Metern** aus. Jede Kreatur darin muss einen **Konstitutionsrettungswurf gegen SG 21** bestehen oder wird **10 Minuten lang bewusstlos**. Die Wirkung endet, sobald die Kreatur Schaden nimmt oder jemand sie mit einer Aktion weckt.",
    },
    "srd-monster-ancient-bronze-dragon": {
      "Furchteinflößende Präsenz": "Jede Kreatur nach Wahl des Drachen, die sich in **36 Metern** befindet und ihn wahrnimmt, muss einen **Weisheitsrettungswurf gegen SG 20** bestehen oder ist **1 Minute lang verängstigt**. Am Ende jedes ihrer Züge darf sie den Rettungswurf wiederholen; gelingt er, endet die Wirkung für sie. Wer den Wurf besteht oder die Wirkung abschüttelt, ist gegen die Furchteinflößende Präsenz dieses Drachen **24 Stunden lang immun**.",
      "Gestalt wechseln": "Verwandelt sich in einen Humanoiden oder ein Tier mit **höchstens dem eigenen Herausforderungsgrad** – oder zurück in die wahre Gestalt. Beim Tod kehrt er ohnehin zurück. Getragene Ausrüstung wird aufgenommen oder mitgeführt (freie Wahl).\n\nIn der neuen Gestalt behält der Drache Gesinnung, Trefferpunkte, Trefferwürfel, Sprachfähigkeit, Übungen, Legendären Widerstand, Hortaktionen sowie Intelligenz, Weisheit und Charisma – und diese Aktion. Alles Übrige stammt aus der neuen Gestalt, ausgenommen deren Klassenmerkmale und legendäre Aktionen.",
      "Mehrfachangriff": "Darf die Furchteinflößende Präsenz einsetzen und führt dann drei Angriffe aus: einen Biss und zwei mit den Klauen.",
      "Odemwaffen": "Wählt eine der folgenden Odemwaffen.\n\n**Blitzodem.** Speit Blitze in einer **Linie von 36 Metern Länge und 3 Metern Breite** aus. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 23** bestehen: bei Misserfolg **16W10 Blitzschaden**, bei Erfolg die Hälfte.\n\n**Abstoßender Odem.** Stößt abstoßende Energie in einem **Kegel von 9 Metern** aus. Jede Kreatur darin muss einen **Stärkerettungswurf gegen SG 23** bestehen oder wird **60 Meter** vom Drachen fortgestoßen.",
    },
    "srd-monster-ancient-copper-dragon": {
      "Furchteinflößende Präsenz": "Jede Kreatur nach Wahl des Drachen, die sich in **36 Metern** befindet und ihn wahrnimmt, muss einen **Weisheitsrettungswurf gegen SG 19** bestehen oder ist **1 Minute lang verängstigt**. Am Ende jedes ihrer Züge darf sie den Rettungswurf wiederholen; gelingt er, endet die Wirkung für sie. Wer den Wurf besteht oder die Wirkung abschüttelt, ist gegen die Furchteinflößende Präsenz dieses Drachen **24 Stunden lang immun**.",
      "Gestalt wechseln": "Verwandelt sich in einen Humanoiden oder ein Tier mit **höchstens dem eigenen Herausforderungsgrad** – oder zurück in die wahre Gestalt. Beim Tod kehrt er ohnehin zurück. Getragene Ausrüstung wird aufgenommen oder mitgeführt (freie Wahl).\n\nIn der neuen Gestalt behält der Drache Gesinnung, Trefferpunkte, Trefferwürfel, Sprachfähigkeit, Übungen, Legendären Widerstand, Hortaktionen sowie Intelligenz, Weisheit und Charisma – und diese Aktion. Alles Übrige stammt aus der neuen Gestalt, ausgenommen deren Klassenmerkmale und legendäre Aktionen.",
      "Mehrfachangriff": "Darf die Furchteinflößende Präsenz einsetzen und führt dann drei Angriffe aus: einen Biss und zwei mit den Klauen.",
      "Odemwaffen": "Wählt eine der folgenden Odemwaffen.\n\n**Säureodem.** Speit Säure in einer **Linie von 27 Metern Länge und 3 Metern Breite** aus. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 22** bestehen: bei Misserfolg **14W8 Säureschaden**, bei Erfolg die Hälfte.\n\n**Verlangsamender Odem.** Stößt zähes Gas in einem **Kegel von 27 Metern** aus. Jede Kreatur darin muss einen **Konstitutionsrettungswurf gegen SG 22** bestehen. Bei Misserfolg ist sie **1 Minute lang verlangsamt**: sie kann keine Reaktionen nutzen, nur eine Aktion **oder** eine Bonusaktion je Zug, und höchstens einen Waffenangriff je Aktion. Am Ende jedes Zuges darf sie den Wurf wiederholen.",
    },
    "srd-monster-ancient-gold-dragon": {
      "Furchteinflößende Präsenz": "Jede Kreatur nach Wahl des Drachen, die sich in **36 Metern** befindet und ihn wahrnimmt, muss einen **Weisheitsrettungswurf gegen SG 24** bestehen oder ist **1 Minute lang verängstigt**. Am Ende jedes ihrer Züge darf sie den Rettungswurf wiederholen; gelingt er, endet die Wirkung für sie. Wer den Wurf besteht oder die Wirkung abschüttelt, ist gegen die Furchteinflößende Präsenz dieses Drachen **24 Stunden lang immun**.",
      "Gestalt wechseln": "Verwandelt sich in einen Humanoiden oder ein Tier mit **höchstens dem eigenen Herausforderungsgrad** – oder zurück in die wahre Gestalt. Beim Tod kehrt er ohnehin zurück. Getragene Ausrüstung wird aufgenommen oder mitgeführt (freie Wahl).\n\nIn der neuen Gestalt behält der Drache Gesinnung, Trefferpunkte, Trefferwürfel, Sprachfähigkeit, Übungen, Legendären Widerstand, Hortaktionen sowie Intelligenz, Weisheit und Charisma – und diese Aktion. Alles Übrige stammt aus der neuen Gestalt, ausgenommen deren Klassenmerkmale und legendäre Aktionen.",
      "Mehrfachangriff": "Darf die Furchteinflößende Präsenz einsetzen und führt dann drei Angriffe aus: einen Biss und zwei mit den Klauen.",
      "Odemwaffen": "Wählt eine der folgenden Odemwaffen.\n\n**Feuerodem.** Stößt Feuer in einem **Kegel von 27 Metern** aus. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 24** bestehen: bei Misserfolg **13W10 Feuerschaden**, bei Erfolg die Hälfte.\n\n**Schwächender Odem.** Stößt zehrendes Gas in einem **Kegel von 27 Metern** aus. Jede Kreatur darin muss einen **Stärkerettungswurf gegen SG 24** bestehen oder hat **1 Minute lang Nachteil** auf Angriffswürfe, die auf Stärke beruhen, sowie auf Stärkeproben und Stärkerettungswürfe. Am Ende jedes Zuges darf sie den Wurf wiederholen.",
    },
    "srd-monster-ancient-green-dragon": {
      "Furchteinflößende Präsenz": "Jede Kreatur nach Wahl des Drachen, die sich in **36 Metern** befindet und ihn wahrnimmt, muss einen **Weisheitsrettungswurf gegen SG 19** bestehen oder ist **1 Minute lang verängstigt**. Am Ende jedes ihrer Züge darf sie den Rettungswurf wiederholen; gelingt er, endet die Wirkung für sie. Wer den Wurf besteht oder die Wirkung abschüttelt, ist gegen die Furchteinflößende Präsenz dieses Drachen **24 Stunden lang immun**.",
      "Giftatem": "Stößt poisonous gas in einem **Kegel von 27 Metern** aus. Jede Kreatur darin muss einen **Konstitutionsrettungswurf gegen SG 22** bestehen: bei Misserfolg **22W6 Giftschaden**, bei Erfolg die Hälfte.",
      "Mehrfachangriff": "Darf die Furchteinflößende Präsenz einsetzen und führt dann drei Angriffe aus: einen Biss und zwei mit den Klauen.",
    },
    "srd-monster-ancient-red-dragon": {
      "Feuerodem": "Stößt Feuer in einem **Kegel von 27 Metern** aus. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 24** bestehen: bei Misserfolg **26W6 Feuerschaden**, bei Erfolg die Hälfte.",
      "Furchteinflößende Präsenz": "Jede Kreatur nach Wahl des Drachen, die sich in **36 Metern** befindet und ihn wahrnimmt, muss einen **Weisheitsrettungswurf gegen SG 21** bestehen oder ist **1 Minute lang verängstigt**. Am Ende jedes ihrer Züge darf sie den Rettungswurf wiederholen; gelingt er, endet die Wirkung für sie. Wer den Wurf besteht oder die Wirkung abschüttelt, ist gegen die Furchteinflößende Präsenz dieses Drachen **24 Stunden lang immun**.",
      "Mehrfachangriff": "Darf die Furchteinflößende Präsenz einsetzen und führt dann drei Angriffe aus: einen Biss und zwei mit den Klauen.",
    },
    "srd-monster-ancient-silver-dragon": {
      "Furchteinflößende Präsenz": "Jede Kreatur nach Wahl des Drachen, die sich in **36 Metern** befindet und ihn wahrnimmt, muss einen **Weisheitsrettungswurf gegen SG 21** bestehen oder ist **1 Minute lang verängstigt**. Am Ende jedes ihrer Züge darf sie den Rettungswurf wiederholen; gelingt er, endet die Wirkung für sie. Wer den Wurf besteht oder die Wirkung abschüttelt, ist gegen die Furchteinflößende Präsenz dieses Drachen **24 Stunden lang immun**.",
      "Gestalt wechseln": "Verwandelt sich in einen Humanoiden oder ein Tier mit **höchstens dem eigenen Herausforderungsgrad** – oder zurück in die wahre Gestalt. Beim Tod kehrt er ohnehin zurück. Getragene Ausrüstung wird aufgenommen oder mitgeführt (freie Wahl).\n\nIn der neuen Gestalt behält der Drache Gesinnung, Trefferpunkte, Trefferwürfel, Sprachfähigkeit, Übungen, Legendären Widerstand, Hortaktionen sowie Intelligenz, Weisheit und Charisma – und diese Aktion. Alles Übrige stammt aus der neuen Gestalt, ausgenommen deren Klassenmerkmale und legendäre Aktionen.",
      "Mehrfachangriff": "Darf die Furchteinflößende Präsenz einsetzen und führt dann drei Angriffe aus: einen Biss und zwei mit den Klauen.",
      "Odemwaffen": "Wählt eine der folgenden Odemwaffen.\n\n**Kälteodem.** Stößt einen eisigen Hauch in einem **Kegel von 27 Metern** aus. Jede Kreatur darin muss einen **Konstitutionsrettungswurf gegen SG 24** bestehen: bei Misserfolg **15W8 Kälteschaden**, bei Erfolg die Hälfte.\n\n**Lähmender Odem.** Stößt lähmendes Gas in einem **Kegel von 27 Metern** aus. Jede Kreatur darin muss einen **Konstitutionsrettungswurf gegen SG 24** bestehen oder ist **1 Minute lang paralysiert**. Am Ende jedes ihrer Züge darf sie den Wurf wiederholen; gelingt er, endet die Wirkung.",
    },
    "srd-monster-ancient-white-dragon": {
      "Furchteinflößende Präsenz": "Jede Kreatur nach Wahl des Drachen, die sich in **36 Metern** befindet und ihn wahrnimmt, muss einen **Weisheitsrettungswurf gegen SG 16** bestehen oder ist **1 Minute lang verängstigt**. Am Ende jedes ihrer Züge darf sie den Rettungswurf wiederholen; gelingt er, endet die Wirkung für sie. Wer den Wurf besteht oder die Wirkung abschüttelt, ist gegen die Furchteinflößende Präsenz dieses Drachen **24 Stunden lang immun**.",
      "Kälteatem": "Stößt einen eisigen Hauch in einem **Kegel von 27 Metern** aus. Jede Kreatur darin muss einen **Konstitutionsrettungswurf gegen SG 22** bestehen: bei Misserfolg **16W8 Kälteschaden**, bei Erfolg die Hälfte.",
      "Mehrfachangriff": "Darf die Furchteinflößende Präsenz einsetzen und führt dann drei Angriffe aus: einen Biss und zwei mit den Klauen.",
    },
    "srd-monster-androsphinx": {
      "Brüllen": "Stößt ein magisches Gebrüll aus. Jedes Brüllen vor der nächsten langen Rast ist lauter als das vorige und wirkt anders. Jede Kreatur in **150 Metern**, die es hört, muss einen Rettungswurf ablegen.\n\n**Erstes Brüllen.** Wer einen **Weisheitsrettungswurf gegen SG 18** verfehlt, ist **1 Minute lang verängstigt** und darf den Wurf am Ende jedes Zuges wiederholen.\n\n**Zweites Brüllen.** Wer einen **Weisheitsrettungswurf gegen SG 18** verfehlt, ist **1 Minute lang taub und verängstigt** – und solange verängstigt zusätzlich **paralysiert**. Wiederholung am Ende jedes Zuges.\n\n**Drittes Brüllen.** Jede Kreatur würfelt einen **Konstitutionsrettungswurf gegen SG 18**: bei Misserfolg **8W10 Donnerschaden** und Hinfallen, bei Erfolg halber Schaden und kein Hinfallen.",
      "Mehrfachangriff": "Zwei Klauenangriffe.",
    },
    "srd-monster-animated-armor": {
      "Mehrfachangriff": "Zwei Nahkampfangriffe.",
    },
    "srd-monster-ankheg": {
      "Säurespray": "Speit Säure in einer **Linie von 9 Metern Länge und 1,5 Metern Breite** – nur, wenn gerade keine Kreatur gepackt ist. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 13** bestehen: bei Misserfolg **3W6 Säureschaden**, bei Erfolg die Hälfte.",
    },
    "srd-monster-ape": {
      "Mehrfachangriff": "Zwei Angriffe mit den Fäusten.",
    },
    "srd-monster-assassin": {
      "Mehrfachangriff": "Zwei Angriffe mit dem Kurzschwert.",
    },
    "srd-monster-balor": {
      "Mehrfachangriff": "Zwei Angriffe: einen mit dem Langschwert und einen mit der Peitsche.",
      "Teleportation": "Teleportiert sich samt getragener Ausrüstung **bis zu 36 Meter** weit auf ein freies, sichtbares Feld.",
    },
    "srd-monster-bandit-captain": {
      "Mehrfachangriff": "Drei Nahkampfangriffe: zwei mit dem Krummsäbel und einen mit dem Dolch. Oder zwei Fernkampfangriffe mit den Dolchen.",
    },
    "srd-monster-barbed-devil": {
      "Mehrfachangriff": "Drei Nahkampfangriffe: einen mit dem Schweif und zwei mit den Klauen. Wahlweise stattdessen zweimal Flammen schleudern.",
    },
    "srd-monster-bearded-devil": {
      "Mehrfachangriff": "Zwei Angriffe: einen mit dem Bart und einen mit der Glefe.",
    },
    "srd-monster-behir": {
      "Blitzatem": "Speit Blitze in einer **Linie von 6 Metern Länge und 1,5 Metern Breite**. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 16** bestehen: bei Misserfolg **12W10 Blitzschaden**, bei Erfolg die Hälfte.",
      "Mehrfachangriff": "Zwei Angriffe: einen Biss und einen zum Umschlingen.",
      "Verschlucken": "Ein Bissangriff gegen ein **mittelgroßes oder kleineres** gepacktes Ziel. Bei Treffer wird es **verschluckt**, der Griff endet. Verschluckt ist es geblendet und festgesetzt, hat **vollständige Deckung** gegen alles außerhalb des Behir und erleidet zu Beginn jedes seiner Züge **6W6 Säureschaden**. Es kann immer nur eine Kreatur zugleich verschluckt sein.\n\nErleidet der Behir in einem Zug **30 oder mehr Schaden** von der verschluckten Kreatur, muss er am Ende dieses Zuges einen **Konstitutionsrettungswurf gegen SG 14** bestehen oder würgt sie aus; sie fällt auf einem Feld in **3 Metern** hin. Stirbt der Behir, ist die Kreatur nicht mehr festgesetzt und kann sich mit **4,5 Metern Bewegung** aus dem Kadaver befreien – liegend.",
    },
    "srd-monster-black-bear": {
      "Mehrfachangriff": "Zwei Angriffe: einen Biss und einen mit den Klauen.",
    },
    "srd-monster-black-dragon-wyrmling": {
      "Säureatem": "Speit Säure in einer **Linie von 4,5 Metern Länge und 1,5 Metern Breite** aus. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 11** bestehen: bei Misserfolg **5W8 Säureschaden**, bei Erfolg die Hälfte.",
    },
    "srd-monster-blink-dog": {
      "Teleportation": "Teleportiert sich samt getragener Ausrüstung **bis zu 12 Meter** weit auf ein freies, sichtbares Feld. Davor oder danach ist ein Bissangriff möglich.",
    },
    "srd-monster-blue-dragon-wyrmling": {
      "Blitzatem": "Speit Blitze in einer **Linie von 9 Metern Länge und 1,5 Metern Breite** aus. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 12** bestehen: bei Misserfolg **4W10 Blitzschaden**, bei Erfolg die Hälfte.",
    },
    "srd-monster-bone-devil": {
      "Mehrfachangriff": "Drei Angriffe: zwei mit den Klauen und einen mit dem Stachel.",
    },
    "srd-monster-brass-dragon-wyrmling": {
      "Odemwaffen": "Wählt eine der folgenden Odemwaffen.\n\n**Feuerodem.** Speit Feuer in einer **Linie von 6 Metern Länge und 1,5 Metern Breite** aus. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 11** bestehen: bei Misserfolg **4W6 Feuerschaden**, bei Erfolg die Hälfte.\n\n**Schlafodem.** Stößt Schlafgas in einem **Kegel von 4,5 Metern** aus. Jede Kreatur darin muss einen **Konstitutionsrettungswurf gegen SG 11** bestehen oder wird **1 Minuten lang bewusstlos**. Die Wirkung endet, sobald die Kreatur Schaden nimmt oder jemand sie mit einer Aktion weckt.",
    },
    "srd-monster-bronze-dragon-wyrmling": {
      "Odemwaffen": "Wählt eine der folgenden Odemwaffen.\n\n**Blitzodem.** Speit Blitze in einer **Linie von 12 Metern Länge und 1,5 Metern Breite** aus. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 12** bestehen: bei Misserfolg **3W10 Blitzschaden**, bei Erfolg die Hälfte.\n\n**Abstoßender Odem.** Stößt abstoßende Energie in einem **Kegel von 9 Metern** aus. Jede Kreatur darin muss einen **Stärkerettungswurf gegen SG 12** bestehen oder wird **30 Meter** vom Drachen fortgestoßen.",
    },
    "srd-monster-brown-bear": {
      "Mehrfachangriff": "Zwei Angriffe: einen Biss und einen mit den Klauen.",
    },
    "srd-monster-bulette": {
      "Todessprung": "Springt der Landhai im Rahmen seiner Bewegung mindestens **4,5 Meter**, darf er mit dieser Aktion auf einem Feld landen, auf dem andere Kreaturen stehen. Jede davon muss einen **Stärke- oder Geschicklichkeitsrettungswurf gegen SG 16** bestehen (Ziel wählt) oder fällt hin und erleidet **3W6+4 Wuchtschaden** und **3W6+4 Hiebschaden**. Bei Erfolg gibt es nur halben Schaden, kein Hinfallen, und die Kreatur wird **1,5 Meter** auf ein freies Feld ihrer Wahl gedrängt. Ist keines frei, fällt sie stattdessen im Feld des Landhais hin.",
    },
    "srd-monster-centaur": {
      "Mehrfachangriff": "Zwei Angriffe: einen mit der Pike und einen mit den Hufen, oder zwei mit dem Langbogen.",
    },
    "srd-monster-chain-devil": {
      "Ketten beleben": "**Bis zu vier sichtbare Ketten** in **18 Metern** treiben rasiermesserscharfe Widerhaken aus und erwachen unter der Kontrolle des Teufels – vorausgesetzt, niemand trägt sie.\n\nJede belebte Kette ist ein Gegenstand mit **RK 20, 20 Trefferpunkten**, Resistenz gegen Stichschaden und Immunität gegen psychischen und Donnerschaden. Setzt der Teufel seinen Mehrfachangriff ein, führt jede Kette einen zusätzlichen Kettenangriff aus. Eine Kette kann eigenständig eine Kreatur packen, greift dann aber nicht mehr an. Auf **0 Trefferpunkte** gefallen – oder wenn der Teufel handlungsunfähig wird oder stirbt – wird sie wieder leblos.",
      "Mehrfachangriff": "Zwei Angriffe mit den Ketten.",
    },
    "srd-monster-chimera": {
      "Feuerodem": "Stößt Feuer in einem **Kegel von 4,5 Metern** aus. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 15** bestehen: bei Misserfolg **7W8 Feuerschaden**, bei Erfolg die Hälfte.",
      "Mehrfachangriff": "Drei Angriffe: einen Biss, einen mit den Hörnern und einen mit den Klauen. Steht der Feueratem bereit, ersetzt er wahlweise den Biss oder den Hörnerangriff.",
    },
    "srd-monster-chuul": {
      "Mehrfachangriff": "Zwei Angriffe mit den Scheren. Hält es bereits eine Kreatur gepackt, darf es zusätzlich einmal die Tentakel einsetzen.",
      "Tentakel": "Eine vom Chuul gepackte Kreatur muss einen **Konstitutionsrettungswurf gegen SG 13** bestehen oder ist **1 Minute lang vergiftet** – und solange **paralysiert**. Am Ende jedes ihrer Züge darf sie den Wurf wiederholen; gelingt er, endet die Wirkung.",
    },
    "srd-monster-clay-golem": {
      "Hast": "Bis zum Ende seines nächsten Zuges erhält der Golem **+2 auf die Rüstungsklasse**, hat **Vorteil** auf Geschicklichkeitsrettungswürfe und darf seinen Schlagangriff als **Bonusaktion** einsetzen.",
      "Mehrfachangriff": "Zwei Schlagangriffe.",
    },
    "srd-monster-cloaker": {
      "Mehrfachangriff": "Zwei Angriffe: einen Biss und einen mit dem Schweif.",
      "Stöhnen": "Jede Kreatur in **18 Metern**, die das Stöhnen hört und keine Aberration ist, muss einen **Weisheitsrettungswurf gegen SG 13** bestehen oder ist bis zum Ende des nächsten Zuges des Umhangschreckens **verängstigt**. Wer besteht, ist **24 Stunden lang immun** dagegen.",
      "Trugbilder": "Erschafft **drei illusorische Doppelgänger** seiner selbst, sofern er nicht in hellem Licht steht. Sie bewegen sich mit ihm, ahmen ihn nach und wechseln die Plätze, sodass sich das Original nicht verfolgen lässt. In hellem Licht verschwinden sie.\n\nGreift jemand den Umhangschrecken an oder belegt ihn mit einem schädlichen Zauber, während noch ein Doppelgänger steht, entscheidet der Zufall, wen es trifft. Wer nichts sieht oder sich auf andere Sinne verlässt, ist davon unberührt.\n\nEin Doppelgänger hat dieselbe Rüstungsklasse und dieselben Rettungswürfe. Trifft ihn ein Angriff oder misslingt ihm ein Rettungswurf gegen Schaden, verschwindet er.",
    },
    "srd-monster-cloud-giant": {
      "Mehrfachangriff": "Zwei Angriffe mit dem Morgenstern.",
    },
    "srd-monster-copper-dragon-wyrmling": {
      "Odemwaffen": "Wählt eine der folgenden Odemwaffen.\n\n**Säureodem.** Speit Säure in einer **Linie von 6 Metern Länge und 1,5 Metern Breite** aus. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 11** bestehen: bei Misserfolg **4W8 Säureschaden**, bei Erfolg die Hälfte.\n\n**Verlangsamender Odem.** Stößt zähes Gas in einem **Kegel von 4,5 Metern** aus. Jede Kreatur darin muss einen **Konstitutionsrettungswurf gegen SG 11** bestehen. Bei Misserfolg ist sie **1 Minute lang verlangsamt**: sie kann keine Reaktionen nutzen, nur eine Aktion **oder** eine Bonusaktion je Zug, und höchstens einen Waffenangriff je Aktion. Am Ende jedes Zuges darf sie den Wurf wiederholen.",
    },
    "srd-monster-couatl": {
      "Gestalt wechseln": "Verwandelt sich in einen Humanoiden oder ein Tier mit **höchstens dem eigenen Herausforderungsgrad** – oder zurück in die wahre Gestalt. Beim Tod kehrt sie ohnehin zurück. Getragene Ausrüstung wird aufgenommen oder mitgeführt (freie Wahl).\n\nIn der neuen Gestalt bleiben die Spielwerte und die Sprachfähigkeit erhalten; Rüstungsklasse, Bewegungsarten, Stärke, Geschicklichkeit und weiteren Aktionen stammen dagegen aus der neuen Gestalt. Alles, was diese zusätzlich mitbringt, kommt hinzu – ausgenommen Klassenmerkmale, legendäre Aktionen und Hortaktionen.\n\nHat die neue Gestalt einen Bissangriff, darf er darin eingesetzt werden.",
    },
    "srd-monster-cult-fanatic": {
      "Mehrfachangriff": "Zwei Nahkampfangriffe.",
    },
    "srd-monster-darkmantle": {
      "Dunkelheitsaura": "Magische Finsternis breitet sich in einem **Radius von 4,5 Metern** aus, wandert mit und fließt um Ecken. Sie hält, solange die Konzentration steht, **höchstens 10 Minuten** (wie bei einem Zauber). Dunkelsicht durchdringt sie nicht, natürliches Licht erhellt sie nicht. Überlappt sie mit Licht aus einem Zauber **bis Grad 2**, wird dieser Zauber gebannt.",
    },
    "srd-monster-death-dog": {
      "Mehrfachangriff": "Zwei Bissangriffe.",
    },
    "srd-monster-deva": {
      "Gestalt wechseln": "Verwandelt sich in einen Humanoiden oder ein Tier mit **höchstens dem eigenen Herausforderungsgrad** – oder zurück in die wahre Gestalt. Beim Tod kehrt sie ohnehin zurück. Getragene Ausrüstung wird aufgenommen oder mitgeführt (freie Wahl).\n\nIn der neuen Gestalt bleiben die Spielwerte und die Sprachfähigkeit erhalten; Rüstungsklasse, Bewegungsarten, Stärke, Geschicklichkeit und besondere Sinne stammen dagegen aus der neuen Gestalt. Alles, was diese zusätzlich mitbringt, kommt hinzu – ausgenommen Klassenmerkmale, legendäre Aktionen und Hortaktionen.",
      "Heilende Berührung": "Berührt eine andere Kreatur. Sie erhält **4W8+2 Trefferpunkte** zurück und wird von jedem Fluch, jeder Krankheit, jedem Gift sowie von Blindheit und Taubheit befreit.",
      "Mehrfachangriff": "Zwei Nahkampfangriffe.",
    },
    "srd-monster-djinni": {
      "Mehrfachangriff": "Drei Angriffe mit dem Krummsäbel.",
      "Wirbelwind erschaffen": "An einem sichtbaren Punkt in **36 Metern** entsteht ein Wirbel aus Luft: ein Zylinder mit **1,5 m Radius und 9 m Höhe**. Er hält, solange die Konzentration steht (wie bei einem Zauber). Jede Kreatur außer dem Dschinni, die ihn betritt, muss einen **Stärkerettungswurf gegen SG 18** bestehen oder ist **festgesetzt**. Als Aktion lässt sich der Wirbel **bis zu 18 Meter** bewegen; festgesetzte Kreaturen wandern mit. Verliert der Dschinni ihn aus den Augen, endet er.\n\nMit einer Aktion und einer **Stärkeprobe gegen SG 18** kann eine Kreatur sich selbst oder eine andere befreien; sie steht danach auf dem nächstgelegenen Feld außerhalb des Wirbels.",
    },
    "srd-monster-doppelganger": {
      "Gedanken lesen": "Liest die Oberflächengedanken einer Kreatur in **18 Metern**. Der Effekt durchdringt Hindernisse, wird aber von **90 cm Holz oder Erde**, **60 cm Stein**, **5 cm Metall** oder einer dünnen Bleifolie aufgehalten. Solange das Ziel in Reichweite bleibt und die Konzentration hält (wie bei einem Zauber), liest der Doppelgänger weiter. Dabei hat er **Vorteil** auf Proben auf Motiv erkennen sowie auf Täuschen, Einschüchtern und Überzeugen gegen dieses Ziel.",
      "Mehrfachangriff": "Zwei Nahkampfangriffe.",
    },
    "srd-monster-dragon-turtle": {
      "Dampfatem": "Stößt brühenden Dampf in einem **Kegel von 18 Metern** aus. Jede Kreatur darin muss einen **Konstitutionsrettungswurf gegen SG 18** bestehen: bei Misserfolg **15W6 Feuerschaden**, bei Erfolg die Hälfte.",
      "Mehrfachangriff": "Drei Angriffe: einen Biss und zwei mit den Klauen. Statt der beiden Klauenangriffe ist ein Schweifangriff möglich.",
    },
    "srd-monster-dretch": {
      "Fauliger Nebel": "Widerwärtiges grünes Gas quillt in einem **Radius von 3 Metern** hervor, fließt um Ecken und verschleiert den Bereich leicht. Es hält **1 Minute** oder bis starker Wind es vertreibt. Wer seinen Zug darin beginnt, muss einen **Konstitutionsrettungswurf gegen SG 11** bestehen oder ist bis zum Beginn des nächsten Zuges **vergiftet**. So vergiftet bleibt je Zug entweder eine Aktion oder eine Bonusaktion – nicht beides – und keine Reaktion.",
      "Mehrfachangriff": "Zwei Angriffe: einen Biss und einen mit den Klauen.",
    },
    "srd-monster-drider": {
      "Mehrfachangriff": "Drei Angriffe, entweder mit dem Langschwert oder mit dem Langbogen. Einer davon darf durch einen Biss ersetzt werden.",
    },
    "srd-monster-dryad": {
      "Feenbezauberung": "Zielt auf einen sichtbaren Humanoiden oder ein Tier in **9 Metern**. Kann das Ziel die Dryade sehen, muss es einen **Weisheitsrettungswurf gegen SG 14** bestehen oder ist **bezaubert**. Es hält die Dryade dann für eine vertraute Freundin, der man folgt und die man schützt. Unter ihrer Kontrolle steht es nicht, legt ihre Bitten und Taten aber stets zu ihren Gunsten aus.\n\nSooft die Dryade oder ihre Verbündeten dem Ziel schaden, darf es den Wurf wiederholen. Sonst hält die Wirkung **24 Stunden** – oder bis die Dryade stirbt, sich auf einer anderen Ebene befindet oder sie als Bonusaktion beendet. Wer besteht, ist **24 Stunden lang immun** dagegen.\n\nEs können höchstens ein Humanoider und bis zu drei Tiere zugleich bezaubert sein.",
    },
    "srd-monster-duergar": {
      "Unsichtbarkeit": "Wird **unsichtbar**, bis er angreift, zaubert oder sich vergrößert – oder bis die Konzentration bricht, höchstens **1 Stunde** (wie bei einem Zauber). Getragene Ausrüstung wird mit unsichtbar.",
      "Vergrößern": "**1 Minute lang** wächst der Duergar samt allem, was er trägt. Vergrößert gilt er als **groß**, verdoppelt die Schadenswürfel seiner stärkebasierten Waffenangriffe (in den Angriffen bereits eingerechnet) und würfelt Stärkeproben und Stärkerettungswürfe **mit Vorteil**. Fehlt der Platz, wächst er nur so weit, wie es die Umgebung zulässt.",
    },
    "srd-monster-dust-mephit": {
      "Blendender Atem": "Stößt blendenden Staub in einem **Kegel von 4,5 Metern** aus. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 10** bestehen oder ist **1 Minute lang geblendet**. Am Ende jedes ihrer Züge darf sie den Wurf wiederholen.",
    },
    "srd-monster-earth-elemental": {
      "Mehrfachangriff": "Zwei Schlagangriffe.",
    },
    "srd-monster-efreeti": {
      "Mehrfachangriff": "Zwei Angriffe mit dem Krummsäbel oder zweimal Flammen schleudern.",
    },
    "srd-monster-erinyes": {
      "Mehrfachangriff": "Drei Angriffe.",
    },
    "srd-monster-ettercap": {
      "Mehrfachangriff": "Zwei Angriffe: einen Biss und einen mit den Klauen.",
      "Netz": "Waffenangriff (Fernkampf): **+4** auf den Angriffswurf, Reichweite **9/18 Meter**, eine große oder kleinere Kreatur. Bei Treffer ist sie im Netz **festgesetzt**. Mit einer Aktion und einer **Stärkeprobe gegen SG 11** befreit sie sich. Auch das Zerstören des Netzes beendet die Wirkung: es hat **RK 10, 5 Trefferpunkte**, ist verwundbar gegen Feuer und immun gegen Wuchtschaden.",
    },
    "srd-monster-ettin": {
      "Mehrfachangriff": "Zwei Angriffe: einen mit der Streitaxt und einen mit dem Morgenstern.",
    },
    "srd-monster-fire-elemental": {
      "Mehrfachangriff": "Zwei Berührungsangriffe.",
    },
    "srd-monster-fire-giant": {
      "Mehrfachangriff": "Zwei Angriffe mit dem Großschwert.",
    },
    "srd-monster-flesh-golem": {
      "Mehrfachangriff": "Zwei Schlagangriffe.",
    },
    "srd-monster-frost-giant": {
      "Mehrfachangriff": "Zwei Angriffe mit der Großaxt.",
    },
    "srd-monster-gargoyle": {
      "Mehrfachangriff": "Zwei Angriffe: einen Biss und einen mit den Klauen.",
    },
    "srd-monster-gelatinous-cube": {
      "Verschlingen": "Bewegt sich bis zu seiner Bewegungsrate und darf dabei Felder **großer oder kleinerer** Kreaturen betreten. Wer betroffen ist, muss einen **Geschicklichkeitsrettungswurf gegen SG 12** bestehen.\n\nBei Erfolg darf die Kreatur **1,5 Meter** zurück oder zur Seite ausweichen. Wer das ablehnt, wird behandelt, als wäre der Wurf misslungen.\n\nBei Misserfolg dringt der Würfel in ihr Feld ein: **3W6 Säureschaden**, und sie ist **verschlungen**. Verschlungen bekommt sie keine Luft, ist festgesetzt und erleidet zu Beginn jedes Würfelzuges **6W6 Säureschaden**. Bewegt sich der Würfel, wandert sie mit.\n\nMit einer Aktion und einer **Stärkeprobe gegen SG 12** befreit sie sich und tritt auf ein Feld ihrer Wahl in **1,5 Metern**.",
    },
    "srd-monster-ghost": {
      "Besessenheit": "Ein sichtbarer Humanoider in **1,5 Metern** muss einen **Charismarettungswurf gegen SG 13** bestehen oder wird **besessen**. Der Geist verschwindet dabei; das Ziel wird handlungsunfähig und verliert die Kontrolle über seinen Körper, bleibt aber bei Bewusstsein. Der Geist lässt sich nun von keinem Angriff, Zauber oder Effekt treffen – außer von solchen, die Untote vertreiben – und behält Gesinnung, Intelligenz, Weisheit, Charisma und seine Immunität gegen Bezaubern und Verängstigen. Ansonsten nutzt er die Werte des Körpers, nicht aber dessen Wissen, Klassenmerkmale oder Übungen.\n\nDie Besessenheit endet, wenn der Körper auf **0 Trefferpunkte** fällt, der Geist sie als Bonusaktion beendet, oder er vertrieben bzw. durch *Gutes und Böses bannen* ausgetrieben wird. Danach erscheint der Geist auf einem freien Feld in **1,5 Metern**. Das Ziel ist gegen die Besessenheit dieses Geistes **24 Stunden lang immun**.",
      "Schreckliches Antlitz": "Jede nichtuntote Kreatur in **18 Metern**, die den Geist sehen kann, muss einen **Weisheitsrettungswurf gegen SG 13** bestehen oder ist **1 Minute lang verängstigt**. Misslingt der Wurf um **5 oder mehr**, altert sie zusätzlich um **1W4 × 10 Jahre**. Am Ende jedes Zuges darf sie den Wurf wiederholen. Wer besteht oder die Wirkung abschüttelt, ist **24 Stunden lang immun**. Das Altern lässt sich mit *Vollständige Genesung* rückgängig machen, aber nur **innerhalb von 24 Stunden**.",
      "Ätherwandlung": "Wechselt von der Materiellen Ebene auf die Ätherebene – oder zurück. Im Grenzäther bleibt der Geist von der Materiellen Ebene aus sichtbar und umgekehrt; wirken kann er über die Ebenengrenze hinweg aber nicht, und nichts wirkt auf ihn.",
    },
    "srd-monster-giant-ape": {
      "Mehrfachangriff": "Zwei Angriffe mit den Fäusten.",
    },
    "srd-monster-giant-badger": {
      "Mehrfachangriff": "Zwei Angriffe: einen Biss und einen mit den Klauen.",
    },
    "srd-monster-giant-crocodile": {
      "Mehrfachangriff": "Zwei Angriffe: einen Biss und einen mit dem Schweif.",
    },
    "srd-monster-giant-eagle": {
      "Mehrfachangriff": "Zwei Angriffe: einen mit dem Schnabel und einen mit den Fängen.",
    },
    "srd-monster-giant-frog": {
      "Verschlucken": "Ein Bissangriff gegen ein **kleines oder kleineres** gepacktes Ziel. Bei Treffer wird es **verschluckt**, der Griff endet. Verschluckt ist es geblendet und festgesetzt, hat **vollständige Deckung** gegen alles außerhalb des Frosches und erleidet zu Beginn jedes Froschzuges **2W4 Säureschaden**. Es kann immer nur eine Kreatur zugleich verschluckt sein. Stirbt der Frosch, ist sie nicht mehr festgesetzt und kommt mit **1,5 Metern Bewegung** aus dem Kadaver – liegend.",
    },
    "srd-monster-giant-octopus": {
      "Tintenwolke": "Unter Wasser breitet sich ringsum eine Tintenwolke mit **6 Metern Radius** aus. Der Bereich ist **1 Minute lang stark verschleiert**, eine kräftige Strömung zerstreut die Tinte früher. Nach dem Ausstoßen darf als Bonusaktion gespurtet werden.",
    },
    "srd-monster-giant-scorpion": {
      "Mehrfachangriff": "Drei Angriffe: zwei mit den Scheren und einen mit dem Stachel.",
    },
    "srd-monster-giant-spider": {
      "Netz": "Waffenangriff (Fernkampf): **+5** auf den Angriffswurf, Reichweite **9/18 Meter**, ein Ziel. Bei Treffer ist es im Netz **festgesetzt**. Mit einer Aktion und einer **Stärkeprobe gegen SG 12** zerreißt es das Netz. Das Netz lässt sich auch angreifen und zerstören (**RK 10, 5 Trefferpunkte**; verwundbar gegen Feuer; immun gegen Wucht-, Gift- und psychischen Schaden).",
    },
    "srd-monster-giant-toad": {
      "Verschlucken": "Ein Bissangriff gegen ein **mittelgroßes oder kleineres** gepacktes Ziel. Bei Treffer wird es **verschluckt**, der Griff endet. Verschluckt ist es geblendet und festgesetzt, hat **vollständige Deckung** gegen alles außerhalb der Kröte und erleidet zu Beginn jedes Krötenzuges **3W6 Säureschaden**. Es kann immer nur eine Kreatur zugleich verschluckt sein.\n\nStirbt die Kröte, ist sie nicht mehr festgesetzt und kommt mit **1,5 Metern Bewegung** aus dem Kadaver – liegend.",
    },
    "srd-monster-giant-vulture": {
      "Mehrfachangriff": "Zwei Angriffe: einen mit dem Schnabel und einen mit den Fängen.",
    },
    "srd-monster-gibbering-mouther": {
      "Blendender Speichel": "Speit einen Klumpen Chemikalien auf einen sichtbaren Punkt in **4,5 Metern**. Beim Aufprall zerplatzt er in einem blendenden Lichtblitz. Jede Kreatur in **1,5 Metern** um den Einschlag muss einen **Geschicklichkeitsrettungswurf gegen SG 13** bestehen oder ist bis zum Ende des nächsten Zuges des Geifermauls **geblendet**.",
      "Mehrfachangriff": "Einen Bissangriff und, sofern möglich, den Blendenden Speichel.",
    },
    "srd-monster-glabrezu": {
      "Mehrfachangriff": "Vier Angriffe: zwei mit den Scheren und zwei mit den Fäusten. Wahlweise zwei Angriffe mit den Scheren und dazu ein Zauber.",
    },
    "srd-monster-gladiator": {
      "Mehrfachangriff": "Drei Nahkampfangriffe oder zwei Fernkampfangriffe.",
    },
    "srd-monster-gold-dragon-wyrmling": {
      "Odemwaffen": "Wählt eine der folgenden Odemwaffen.\n\n**Feuerodem.** Stößt Feuer in einem **Kegel von 4,5 Metern** aus. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 13** bestehen: bei Misserfolg **4W10 Feuerschaden**, bei Erfolg die Hälfte.\n\n**Schwächender Odem.** Stößt zehrendes Gas in einem **Kegel von 4,5 Metern** aus. Jede Kreatur darin muss einen **Stärkerettungswurf gegen SG 13** bestehen oder hat **1 Minute lang Nachteil** auf Angriffswürfe, die auf Stärke beruhen, sowie auf Stärkeproben und Stärkerettungswürfe. Am Ende jedes Zuges darf sie den Wurf wiederholen.",
    },
    "srd-monster-gorgon": {
      "Versteinernder Atem": "Stößt versteinerndes Gas in einem **Kegel von 9 Metern** aus. Jede Kreatur darin muss einen **Konstitutionsrettungswurf gegen SG 13** bestehen. Bei Misserfolg beginnt sie zu versteinern und ist **festgesetzt**. Am Ende ihres nächsten Zuges wiederholt sie den Wurf: gelingt er, endet die Wirkung; misslingt er, ist sie **versteinert**, bis *Vollständige Genesung* oder andere Magie sie befreit.",
    },
    "srd-monster-green-dragon-wyrmling": {
      "Giftatem": "Stößt poisonous gas in einem **Kegel von 4,5 Metern** aus. Jede Kreatur darin muss einen **Konstitutionsrettungswurf gegen SG 11** bestehen: bei Misserfolg **6W6 Giftschaden**, bei Erfolg die Hälfte.",
    },
    "srd-monster-green-hag": {
      "Illusorisches Erscheinungsbild": "Legt eine Illusion über sich und alles Getragene, die sie wie eine andere Kreatur ihrer ungefähren Größe und humanoiden Gestalt erscheinen lässt. Die Wirkung endet, wenn sie sie als Bonusaktion beendet oder stirbt.\n\nEiner Berührung hält die Täuschung nicht stand: Die Haut mag glatt aussehen, wer sie berührt, fühlt das raue Fleisch. Ansonsten braucht es eine Aktion zum genauen Hinsehen und eine **Probe auf Nachforschungen gegen SG 20**, um die Verkleidung zu durchschauen.",
      "Unsichtbare Passage": "Wird **unsichtbar**, bis sie angreift oder zaubert oder die Konzentration endet (wie bei einem Zauber). Unsichtbar hinterlässt sie keinerlei Spuren – sie lässt sich nur mit Magie verfolgen. Getragene Ausrüstung wird mit unsichtbar.",
    },
    "srd-monster-grick": {
      "Mehrfachangriff": "Einen Angriff mit den Tentakeln. Trifft er, folgt ein Schnabelangriff gegen dasselbe Ziel.",
    },
    "srd-monster-griffon": {
      "Mehrfachangriff": "Zwei Angriffe: einen mit dem Schnabel und einen mit den Klauen.",
    },
    "srd-monster-guardian-naga": {
      "Gift speien": "Waffenangriff (Fernkampf): **+8** auf den Angriffswurf, Reichweite **4,5/9 Meter**, ein Ziel. Bei Treffer muss es einen **Konstitutionsrettungswurf gegen SG 15** bestehen: bei Misserfolg **10W8 Giftschaden**, bei Erfolg die Hälfte.",
    },
    "srd-monster-gynosphinx": {
      "Mehrfachangriff": "Zwei Klauenangriffe.",
    },
    "srd-monster-half-red-dragon-veteran": {
      "Feuerodem": "Stößt Feuer in einem **Kegel von 4,5 Metern** aus. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 15** bestehen: bei Misserfolg **7W6 Feuerschaden**, bei Erfolg die Hälfte.",
      "Mehrfachangriff": "Zwei Angriffe mit dem Langschwert. Ist zusätzlich ein Kurzschwert gezogen, kommt ein Angriff damit hinzu.",
    },
    "srd-monster-harpy": {
      "Lockgesang": "Singt eine bezaubernde Weise. Jeder Humanoide und Riese in **90 Metern**, der den Gesang hört, muss einen **Weisheitsrettungswurf gegen SG 11** bestehen oder ist **bezaubert**, bis das Lied endet. Um weiterzusingen, braucht die Harpyie in jedem folgenden Zug eine Bonusaktion; sie kann jederzeit aufhören. Wird sie handlungsunfähig, endet das Lied.\n\nBezaubert ist das Ziel handlungsunfähig und überhört den Gesang anderer Harpyien. Steht es mehr als **1,5 Meter** entfernt, muss es sich in seinem Zug auf dem kürzesten Weg zur Harpyie bewegen und nimmt dabei Gelegenheitsangriffe in Kauf. Vor dem Betreten gefährlichen Geländes – Lava, ein Abgrund – und sooft es Schaden aus anderer Quelle erleidet, darf es den Wurf wiederholen, ebenso am Ende jedes seiner Züge.\n\nWer besteht, ist gegen den Gesang dieser Harpyie **24 Stunden lang immun**.",
      "Mehrfachangriff": "Zwei Angriffe: einen mit den Klauen und einen mit der Keule.",
    },
    "srd-monster-hell-hound": {
      "Feuerodem": "Stößt Feuer in einem **Kegel von 4,5 Metern** aus. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 12** bestehen: bei Misserfolg **6W6 Feuerschaden**, bei Erfolg die Hälfte.",
    },
    "srd-monster-hezrou": {
      "Mehrfachangriff": "Drei Angriffe: einen Biss und zwei mit den Klauen.",
    },
    "srd-monster-hill-giant": {
      "Mehrfachangriff": "Zwei Angriffe mit der Großkeule.",
    },
    "srd-monster-hippogriff": {
      "Mehrfachangriff": "Zwei Angriffe: einen mit dem Schnabel und einen mit den Klauen.",
    },
    "srd-monster-horned-devil": {
      "Mehrfachangriff": "Drei Nahkampfangriffe: zwei mit der Gabel und einen mit dem Schweif. Flammen schleudern kann jeden dieser Angriffe ersetzen.",
    },
    "srd-monster-hydra": {
      "Mehrfachangriff": "So viele Bissangriffe, wie sie Köpfe hat.",
    },
    "srd-monster-ice-devil": {
      "Eiswand": "Formt auf einer sichtbaren festen Fläche in **18 Metern** eine undurchsichtige Eiswand: **30 cm dick**, bis zu **9 Meter lang** und **3 Meter hoch** – oder eine Halbkuppel von bis zu **6 Metern Durchmesser**.\n\nBeim Erscheinen wird jede Kreatur im Weg auf kürzestem Weg hinausgedrängt; sie wählt die Seite, sofern sie nicht handlungsunfähig ist. Danach folgt ein **Geschicklichkeitsrettungswurf gegen SG 17**: bei Misserfolg **10W6 Kälteschaden**, bei Erfolg die Hälfte.\n\nDie Wand hält **1 Minute** oder bis der Teufel handlungsunfähig wird oder stirbt. Sie lässt sich durchbrechen: jeder **3-Meter-Abschnitt** hat **RK 5, 30 Trefferpunkte**, ist verwundbar gegen Feuer und immun gegen Säure-, Kälte-, Nekrose-, Gift- und psychischen Schaden. Ein zerstörter Abschnitt hinterlässt eisige Luft. Wer seine Bewegung darin beendet – freiwillig oder nicht –, muss einen **Konstitutionsrettungswurf gegen SG 17** bestehen: bei Misserfolg **5W6 Kälteschaden**, bei Erfolg die Hälfte. Die eisige Luft verweht mit dem Rest der Wand.",
      "Mehrfachangriff": "Drei Angriffe: einen Biss, einen mit den Klauen und einen mit dem Schweif.",
    },
    "srd-monster-ice-mephit": {
      "Frostatem": "Stößt eisige Luft in einem **Kegel von 4,5 Metern** aus. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 10** bestehen: bei Misserfolg **2W4 Kälteschaden**, bei Erfolg die Hälfte.",
    },
    "srd-monster-imp": {
      "Unsichtbarkeit": "Wird **unsichtbar**, bis es angreift oder die Konzentration endet (wie bei einem Zauber). Getragene Ausrüstung wird mit unsichtbar.",
    },
    "srd-monster-invisible-stalker": {
      "Mehrfachangriff": "Zwei Schlagangriffe.",
    },
    "srd-monster-iron-golem": {
      "Giftatem": "Stößt poisonous gas in einem **Kegel von 4,5 Metern** aus. Jede Kreatur darin muss einen **Konstitutionsrettungswurf gegen SG 19** bestehen: bei Misserfolg **10W8 Giftschaden**, bei Erfolg die Hälfte.",
      "Mehrfachangriff": "Zwei Nahkampfangriffe.",
    },
    "srd-monster-knight": {
      "Führungsqualität": "**1 Minute lang** darf der Ritter einen Befehl oder eine Warnung rufen, sooft eine nicht feindliche Kreatur in **9 Metern** einen Angriffs- oder Rettungswurf macht. Sie darf **1W4** auf ihren Wurf addieren, sofern sie ihn hört und versteht. Je Kreatur wirkt immer nur ein solcher Würfel. Wird der Ritter handlungsunfähig, endet die Wirkung.",
      "Mehrfachangriff": "Zwei Nahkampfangriffe.",
    },
    "srd-monster-kraken": {
      "Blitzsturm": "Erschafft **drei Blitze**, von denen jeder ein sichtbares Ziel in **36 Metern** treffen kann. Jedes Ziel muss einen **Geschicklichkeitsrettungswurf gegen SG 23** bestehen: bei Misserfolg **4W10 Blitzschaden**, bei Erfolg die Hälfte.",
      "Mehrfachangriff": "Drei Angriffe mit den Tentakeln; jeder davon darf durch ein Schleudern ersetzt werden.",
      "Schleudern": "Ein gehaltener Gegenstand oder eine gepackte Kreatur **bis Größe groß** wird **bis zu 18 Meter** in eine zufällige Richtung geschleudert und fällt hin. Prallt das Ziel gegen eine feste Fläche, kommen **1W6 Wuchtschaden je 3 Meter Flugstrecke** hinzu. Trifft es eine andere Kreatur, muss diese einen **Geschicklichkeitsrettungswurf gegen SG 18** bestehen oder erleidet denselben Schaden und fällt ebenfalls hin.",
    },
    "srd-monster-lamia": {
      "Berauschende Berührung": "Nahkampf-Zauberangriff: **+5** auf den Angriffswurf, Reichweite **1,5 Meter**, ein Ziel. Bei Treffer ist es **1 Stunde lang verflucht** und hat solange **Nachteil** auf Weisheitsrettungswürfe und auf alle Attributsproben.",
      "Mehrfachangriff": "Zwei Angriffe: einen mit den Klauen und einen mit dem Dolch oder der Berauschenden Berührung.",
    },
    "srd-monster-lizardfolk": {
      "Mehrfachangriff": "Zwei Nahkampfangriffe, jeden mit einer anderen Waffe.",
    },
    "srd-monster-magma-mephit": {
      "Feuerodem": "Stößt Feuer in einem **Kegel von 4,5 Metern** aus. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 11** bestehen: bei Misserfolg **2W6 Feuerschaden**, bei Erfolg die Hälfte.",
    },
    "srd-monster-manticore": {
      "Mehrfachangriff": "Drei Angriffe: einen Biss und zwei mit den Klauen, oder drei mit den Schweifstacheln.",
    },
    "srd-monster-marilith": {
      "Mehrfachangriff": "Sieben Angriffe: sechs mit den Langschwertern und einen mit dem Schweif.",
      "Teleportation": "Teleportiert sich samt getragener Ausrüstung **bis zu 36 Meter** weit auf ein freies, sichtbares Feld.",
    },
    "srd-monster-medusa": {
      "Mehrfachangriff": "Entweder drei Nahkampfangriffe – einen mit dem Schlangenhaar und zwei mit dem Kurzschwert – oder zwei Fernkampfangriffe mit dem Langbogen.",
    },
    "srd-monster-merrow": {
      "Mehrfachangriff": "Zwei Angriffe: einen Biss und einen mit den Klauen oder der Harpune.",
    },
    "srd-monster-mummy": {
      "Furchtbarer Blick": "Zielt auf eine sichtbare Kreatur in **18 Metern**. Kann diese die Mumie sehen, muss sie einen **Weisheitsrettungswurf gegen SG 11** bestehen oder ist bis zum Ende des nächsten Mumienzuges **verängstigt**. Misslingt der Wurf um **5 oder mehr**, ist sie zusätzlich **paralysiert**. Wer besteht, ist gegen den Schrecklichen Blick aller Mumien **24 Stunden lang immun** – nicht aber gegen den von Mumienfürsten.",
      "Mehrfachangriff": "Darf den Schrecklichen Blick einsetzen und führt einen Angriff mit der verwesenden Faust aus.",
    },
    "srd-monster-mummy-lord": {
      "Furchtbarer Blick": "Zielt auf eine sichtbare Kreatur in **18 Metern**. Kann diese den Mumienfürsten sehen, muss sie einen **Weisheitsrettungswurf gegen SG 16** bestehen oder ist bis zum Ende seines nächsten Zuges **verängstigt**. Misslingt der Wurf um **5 oder mehr**, ist sie zusätzlich **paralysiert**. Wer besteht, ist gegen den Schrecklichen Blick **aller** Mumien und Mumienfürsten **24 Stunden lang immun**.",
      "Mehrfachangriff": "Darf den Schrecklichen Blick einsetzen und führt einen Angriff mit der verwesenden Faust aus.",
    },
    "srd-monster-nalfeshnee": {
      "Mehrfachangriff": "Setzt sofern möglich den Schreckensnimbus ein und führt dann drei Angriffe aus: einen Biss und zwei mit den Klauen.",
      "Schreckensnimbus": "Strahlt flirrendes, vielfarbiges Licht ab. Jede Kreatur in **4,5 Metern**, die das Licht sieht, muss einen **Weisheitsrettungswurf gegen SG 15** bestehen oder ist **1 Minute lang verängstigt**. Am Ende jedes ihrer Züge darf sie den Wurf wiederholen. Wer besteht oder die Wirkung abschüttelt, ist **24 Stunden lang immun** dagegen.",
      "Teleportation": "Teleportiert sich samt getragener Ausrüstung **bis zu 36 Meter** weit auf ein freies, sichtbares Feld.",
    },
    "srd-monster-night-hag": {
      "Alptraumheimsuchung": "Von der Ätherebene aus berührt die Hexe einen schlafenden Humanoiden auf der Materiellen Ebene. *Schutz vor Gut und Böse* auf dem Ziel verhindert die Berührung, ebenso ein *Schutzkreis*. Solange sie anhält, plagen das Ziel entsetzliche Visionen. Dauern sie mindestens **1 Stunde**, bringt die Rast dem Ziel nichts, und sein **Trefferpunktemaximum sinkt um 1W10**. Fällt es dadurch auf **0**, stirbt das Ziel – und war es böse, wird seine Seele im Seelenbeutel der Hexe gefangen. Die Senkung hält an, bis *Vollständige Genesung* oder ähnliche Magie sie aufhebt.",
      "Gestalt wechseln": "Verwandelt sich in eine **kleine oder mittelgroße** weibliche Humanoide – oder zurück in ihre wahre Gestalt. Die Spielwerte bleiben in beiden Gestalten gleich; getragene Ausrüstung verwandelt sich **nicht** mit. Beim Tod kehrt sie in ihre wahre Gestalt zurück.",
      "Ätherwandlung": "Wechselt von der Materiellen Ebene auf die Ätherebene – oder zurück. Dafür muss sie einen **Herzstein** bei sich tragen.",
    },
    "srd-monster-nightmare": {
      "Ätherschritt": "Der Nachtmahr und bis zu **drei willige Kreaturen** in **1,5 Metern** wechseln von der Materiellen Ebene auf die Ätherebene – oder zurück.",
    },
    "srd-monster-octopus": {
      "Tintenwolke": "Unter Wasser breitet sich ringsum eine Tintenwolke mit **1,5 Metern Radius** aus. Der Bereich ist **1 Minute lang stark verschleiert**, eine kräftige Strömung zerstreut die Tinte früher. Nach dem Ausstoßen darf als Bonusaktion gespurtet werden.",
    },
    "srd-monster-oni": {
      "Gestalt wechseln": "Verwandelt sich in einen **kleinen oder mittelgroßen** Humanoiden, in einen **großen** Riesen – oder zurück in die wahre Gestalt. Außer der Größe bleiben die Spielwerte in jeder Gestalt gleich. Von der Ausrüstung verwandelt sich nur die Glefe: sie schrumpft mit, damit sie sich in Humanoidengestalt führen lässt. Beim Tod kehren Oni und Glefe in ihre wahre Größe zurück.",
      "Mehrfachangriff": "Zwei Angriffe, entweder mit den Klauen oder mit der Glefe.",
    },
    "srd-monster-otyugh": {
      "Mehrfachangriff": "Drei Angriffe: einen Biss und zwei mit den Tentakeln.",
      "Tentakelschlag": "Schmettert die gepackten Kreaturen gegeneinander oder gegen eine feste Fläche. Jede muss einen **Konstitutionsrettungswurf gegen SG 14** bestehen oder erleidet **2W6+3 Wuchtschaden** und ist bis zum Ende des nächsten Otyugh-Zuges **betäubt**. Bei Erfolg gibt es halben Wuchtschaden und keine Betäubung.",
    },
    "srd-monster-owlbear": {
      "Mehrfachangriff": "Zwei Angriffe: einen mit dem Schnabel und einen mit den Klauen.",
    },
    "srd-monster-pit-fiend": {
      "Mehrfachangriff": "Vier Angriffe: einen Biss, einen mit der Klaue, einen mit dem Streitkolben und einen mit dem Schweif.",
    },
    "srd-monster-planetar": {
      "Heilende Berührung": "Berührt eine andere Kreatur. Sie erhält **6W8+3 Trefferpunkte** zurück und wird von jedem Fluch, jeder Krankheit, jedem Gift sowie von Blindheit und Taubheit befreit.",
      "Mehrfachangriff": "Zwei Nahkampfangriffe.",
    },
    "srd-monster-polar-bear": {
      "Mehrfachangriff": "Zwei Angriffe: einen Biss und einen mit den Klauen.",
    },
    "srd-monster-purple-worm": {
      "Mehrfachangriff": "Zwei Angriffe: einen Biss und einen mit dem Stachel.",
    },
    "srd-monster-quasit": {
      "Erschrecken": "Eine Kreatur nach Wahl des Quasits in **6 Metern** muss einen **Weisheitsrettungswurf gegen SG 10** bestehen oder ist **1 Minute lang verängstigt**. Am Ende jedes ihrer Züge darf sie den Wurf wiederholen – mit **Nachteil**, solange sie den Quasit sehen kann.",
      "Unsichtbarkeit": "Wird **unsichtbar**, bis er angreift oder Erschrecken einsetzt oder die Konzentration endet (wie bei einem Zauber). Getragene Ausrüstung wird mit unsichtbar.",
    },
    "srd-monster-rakshasa": {
      "Mehrfachangriff": "Zwei Klauenangriffe.",
    },
    "srd-monster-red-dragon-wyrmling": {
      "Feuerodem": "Stößt Feuer in einem **Kegel von 4,5 Metern** aus. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 13** bestehen: bei Misserfolg **7W6 Feuerschaden**, bei Erfolg die Hälfte.",
    },
    "srd-monster-remorhaz": {
      "Verschlucken": "Ein Bissangriff gegen eine **mittelgroße oder kleinere** gepackte Kreatur. Bei Treffer erleidet sie den Bissschaden und wird **verschluckt**, der Griff endet. Verschluckt ist sie geblendet und festgesetzt, hat **vollständige Deckung** gegen alles außerhalb des Remorhaz und erleidet zu Beginn jedes Remorhaz-Zuges **6W6 Säureschaden**.\n\nErleidet der Remorhaz in einem Zug **30 oder mehr Schaden** von innen, muss er am Ende dieses Zuges einen **Konstitutionsrettungswurf gegen SG 15** bestehen oder würgt alle Verschluckten aus; sie fallen auf Feldern in **3 Metern** hin. Stirbt er, ist eine verschluckte Kreatur nicht mehr festgesetzt und kommt mit **4,5 Metern Bewegung** aus dem Kadaver – liegend.",
    },
    "srd-monster-roc": {
      "Mehrfachangriff": "Zwei Angriffe: einen mit dem Schnabel und einen mit den Fängen.",
    },
    "srd-monster-roper": {
      "Heranziehen": "Zieht jede gepackte Kreatur **bis zu 7,5 Meter** geradewegs zu sich heran.",
      "Mehrfachangriff": "Vier Angriffe mit den Ranken, dazu Einholen und ein Bissangriff.",
      "Ranke": "Waffenangriff (Nahkampf): **+7** auf den Angriffswurf, Reichweite **15 Meter**, ein Ziel. Bei Treffer ist es **gepackt** (Befreien SG 15). Solange der Griff hält, ist es festgesetzt und hat **Nachteil** auf Stärkeproben und Stärkerettungswürfe; dieselbe Ranke kann solange kein anderes Ziel fassen.",
    },
    "srd-monster-rug-of-smothering": {
      "Ersticken": "Waffenangriff (Nahkampf): **+5** auf den Angriffswurf, Reichweite **1,5 Meter**, eine mittelgroße oder kleinere Kreatur. Bei Treffer ist sie **gepackt** (Befreien SG 13). Solange der Griff hält, ist sie festgesetzt, geblendet und droht zu ersticken; der Teppich kann niemanden sonst ersticken. Zu Beginn jedes ihrer Züge erleidet sie **2W6+3 Wuchtschaden**.",
    },
    "srd-monster-rust-monster": {
      "Fühler": "Zersetzt einen sichtbaren, nichtmagischen Gegenstand aus Eisenmetall in **1,5 Metern**. Liegt er frei, zerfällt ein Würfel von **30 cm Kantenlänge**. Trägt ihn jemand, darf diese Kreatur mit einem **Geschicklichkeitsrettungswurf gegen SG 11** ausweichen.\n\nHandelt es sich um getragene Metallrüstung oder einen Metallschild, sinkt der gewährte Rüstungsschutz **dauerhaft und kumulativ um 1**. Eine Rüstung, die auf **RK 10** fällt, oder ein Schild ohne Bonus ist zerstört. Eine gehaltene Metallwaffe rostet wie unter *Metall rosten lassen* beschrieben.",
    },
    "srd-monster-sahuagin": {
      "Mehrfachangriff": "Zwei Nahkampfangriffe: einen Biss und einen mit den Klauen oder dem Speer.",
    },
    "srd-monster-salamander": {
      "Mehrfachangriff": "Zwei Angriffe: einen mit dem Speer und einen mit dem Schweif.",
    },
    "srd-monster-scout": {
      "Mehrfachangriff": "Zwei Nahkampfangriffe oder zwei Fernkampfangriffe.",
    },
    "srd-monster-sea-hag": {
      "Illusorisches Erscheinungsbild": "Legt eine Illusion über sich und alles Getragene, die sie wie eine hässliche Kreatur ihrer ungefähren Größe und humanoiden Gestalt erscheinen lässt. Die Wirkung endet, wenn sie sie als Bonusaktion beendet oder stirbt.\n\nEiner Berührung hält die Täuschung nicht stand: Sie mag klauenlos wirken, wer ihre Hand fasst, spürt die Klauen dennoch. Ansonsten braucht es eine Aktion zum genauen Hinsehen und eine **Probe auf Nachforschungen gegen SG 16**, um die Verkleidung zu durchschauen.",
      "Todesblick": "Zielt auf eine **verängstigte**, sichtbare Kreatur in **9 Metern**. Kann diese die Hexe sehen, muss sie einen **Weisheitsrettungswurf gegen SG 11** bestehen oder fällt sofort auf **0 Trefferpunkte**.",
    },
    "srd-monster-shambling-mound": {
      "Mehrfachangriff": "Zwei Schlagangriffe. Treffen beide ein mittelgroßes oder kleineres Ziel, ist es gepackt (Befreien SG 14) und wird sogleich verschlungen.",
      "Verschlingen": "Verschlingt eine **mittelgroße oder kleinere** gepackte Kreatur. Verschlungen ist sie geblendet, festgesetzt und bekommt keine Luft; zu Beginn jedes Zuges des Sumpfschlurfers muss sie einen **Konstitutionsrettungswurf gegen SG 14** bestehen oder erleidet **2W8+4 Wuchtschaden**. Bewegt er sich, wandert sie mit. Es kann immer nur eine Kreatur zugleich verschlungen sein.",
    },
    "srd-monster-shield-guardian": {
      "Mehrfachangriff": "Zwei Angriffe mit den Fäusten.",
    },
    "srd-monster-silver-dragon-wyrmling": {
      "Odemwaffen": "Wählt eine der folgenden Odemwaffen.\n\n**Kälteodem.** Stößt einen eisigen Hauch in einem **Kegel von 4,5 Metern** aus. Jede Kreatur darin muss einen **Konstitutionsrettungswurf gegen SG 13** bestehen: bei Misserfolg **4W8 Kälteschaden**, bei Erfolg die Hälfte.\n\n**Lähmender Odem.** Stößt lähmendes Gas in einem **Kegel von 4,5 Metern** aus. Jede Kreatur darin muss einen **Konstitutionsrettungswurf gegen SG 13** bestehen oder ist **1 Minute lang paralysiert**. Am Ende jedes ihrer Züge darf sie den Wurf wiederholen; gelingt er, endet die Wirkung.",
    },
    "srd-monster-solar": {
      "Fliegendes Schwert": "Lässt das Großschwert los; es schwebt auf einem freien Feld in **1,5 Metern**. Solange der Solar es sieht, kann er es als Bonusaktion gedanklich **bis zu 15 Meter** fliegen lassen, um entweder einen Angriff auszuführen oder in seine Hand zurückzukehren. Für alle Effekte gilt das schwebende Schwert als von ihm gehalten. Stirbt der Solar, fällt es zu Boden.",
      "Heilende Berührung": "Berührt eine andere Kreatur. Sie erhält **8W8+4 Trefferpunkte** zurück und wird von jedem Fluch, jeder Krankheit, jedem Gift sowie von Blindheit und Taubheit befreit.",
      "Mehrfachangriff": "Zwei Angriffe mit dem Großschwert.",
    },
    "srd-monster-sprite": {
      "Herzblick": "Berührt eine Kreatur und erkennt ihre augenblickliche Gemütslage. Verfehlt sie einen **Charismarettungswurf gegen SG 10**, erkennt der Sprite zusätzlich ihre **Gesinnung**. Himmlische, Fiese und Untote verfehlen den Wurf immer.",
      "Unsichtbarkeit": "Wird **unsichtbar**, bis er angreift oder zaubert oder die Konzentration endet (wie bei einem Zauber). Getragene Ausrüstung wird mit unsichtbar.",
    },
    "srd-monster-spy": {
      "Mehrfachangriff": "Zwei Nahkampfangriffe.",
    },
    "srd-monster-steam-mephit": {
      "Dampfatem": "Stößt brühenden Dampf in einem **Kegel von 4,5 Metern** aus. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 10** bestehen: bei Misserfolg **1W8 Feuerschaden**, bei Erfolg die Hälfte.",
    },
    "srd-monster-stone-giant": {
      "Mehrfachangriff": "Zwei Angriffe mit der Großkeule.",
    },
    "srd-monster-stone-golem": {
      "Mehrfachangriff": "Zwei Schlagangriffe.",
      "Verlangsamen": "Zielt auf eine oder mehrere sichtbare Kreaturen in **3 Metern**. Jede muss einen **Weisheitsrettungswurf gegen SG 17** bestehen. Bei Misserfolg kann sie **1 Minute lang** keine Reaktionen nutzen, ihre Bewegungsrate ist halbiert, sie greift höchstens einmal je Zug an und hat je Zug entweder eine Aktion **oder** eine Bonusaktion – nicht beides. Am Ende jedes Zuges darf sie den Wurf wiederholen.",
    },
    "srd-monster-storm-giant": {
      "Blitzschlag": "Schleudert einen Blitz auf einen sichtbaren Punkt in **150 Metern**. Jede Kreatur in **3 Metern** um diesen Punkt muss einen **Geschicklichkeitsrettungswurf gegen SG 17** bestehen: bei Misserfolg **12W8 Blitzschaden**, bei Erfolg die Hälfte.",
      "Mehrfachangriff": "Zwei Angriffe mit dem Großschwert.",
    },
    "srd-monster-succubus-incubus": {
      "Bezaubern": "Ein sichtbarer Humanoider in **9 Metern** muss einen **Weisheitsrettungswurf gegen SG 15** bestehen oder ist **1 Tag lang bezaubert** und gehorcht den gesprochenen oder telepathischen Befehlen des Fiesen. Nimmt das Ziel Schaden oder erhält es einen selbstmörderischen Befehl, darf es den Wurf wiederholen. Wer besteht oder die Wirkung abschüttelt, ist **24 Stunden lang immun** dagegen.\n\nEs kann immer nur ein Ziel zugleich bezaubert sein; ein neues löst das alte ab.",
      "Entziehender Kuss": "Küsst eine bezauberte oder willige Kreatur. Sie muss einen **Konstitutionsrettungswurf gegen SG 15** bestehen: bei Misserfolg **5W10+5 psychischer Schaden**, bei Erfolg die Hälfte. Ihr **Trefferpunktemaximum sinkt um denselben Betrag**, bis sie eine lange Rast beendet. Fällt es dadurch auf **0**, stirbt sie.",
      "Ätherwandlung": "Wechselt von der Materiellen Ebene auf die Ätherebene – oder zurück.",
    },
    "srd-monster-tarrasque": {
      "Furchteinflößende Präsenz": "Jede Kreatur nach Wahl der Tarraske, die sich in **36 Metern** befindet und sie wahrnimmt, muss einen **Weisheitsrettungswurf gegen SG 17** bestehen oder ist **1 Minute lang verängstigt**. Am Ende jedes ihrer Züge darf sie den Wurf wiederholen – mit **Nachteil**, solange sie die Tarraske sehen kann. Wer besteht oder die Wirkung abschüttelt, ist **24 Stunden lang immun** dagegen.",
      "Mehrfachangriff": "Darf die Furchteinflößende Präsenz einsetzen und führt dann fünf Angriffe aus: einen Biss, zwei mit den Klauen, einen mit den Hörnern und einen mit dem Schweif. Statt des Bisses ist auch Verschlucken möglich.",
      "Verschlucken": "Ein Bissangriff gegen eine **große oder kleinere** gepackte Kreatur. Bei Treffer erleidet sie den Bissschaden und wird **verschluckt**, der Griff endet. Verschluckt ist sie geblendet und festgesetzt, hat **vollständige Deckung** gegen alles außerhalb der Tarraske und erleidet zu Beginn jedes Tarrasken-Zuges **16W6 Säureschaden**.\n\nErleidet die Tarraske in einem Zug **60 oder mehr Schaden** von innen, muss sie am Ende dieses Zuges einen **Konstitutionsrettungswurf gegen SG 20** bestehen oder würgt alle Verschluckten aus; sie fallen auf Feldern in **3 Metern** hin. Stirbt sie, ist eine verschluckte Kreatur nicht mehr festgesetzt und kommt mit **9 Metern Bewegung** aus dem Kadaver – liegend.",
    },
    "srd-monster-thug": {
      "Mehrfachangriff": "Zwei Nahkampfangriffe.",
    },
    "srd-monster-treant": {
      "Bäume beleben": "Belebt **ein oder zwei sichtbare Bäume** in **18 Metern**. Sie haben dieselben Werte wie ein Baumhirte, aber **Intelligenz und Charisma 1**, können nicht sprechen und beherrschen nur den Schlagangriff. Ein belebter Baum kämpft als Verbündeter. Er bleibt **1 Tag** belebt – oder bis er stirbt, der Baumhirte stirbt oder sich weiter als **36 Meter** entfernt, oder dieser ihn als Bonusaktion wieder zum gewöhnlichen Baum macht. Danach schlägt der Baum, wenn möglich, wieder Wurzeln.",
      "Mehrfachangriff": "Zwei Schlagangriffe.",
    },
    "srd-monster-troll": {
      "Mehrfachangriff": "Drei Angriffe: einen Biss und zwei mit den Klauen.",
    },
    "srd-monster-tyrannosaurus-rex": {
      "Mehrfachangriff": "Zwei Angriffe: einen Biss und einen mit dem Schweif. Beide dürfen nicht dasselbe Ziel treffen.",
    },
    "srd-monster-unicorn": {
      "Heilende Berührung": "Berührt eine andere Kreatur mit dem Horn. Sie erhält **2W8+2 Trefferpunkte** zurück; außerdem werden alle Krankheiten geheilt und alle Gifte neutralisiert.",
      "Mehrfachangriff": "Zwei Angriffe: einen mit den Hufen und einen mit dem Horn.",
      "Teleportation": "Teleportiert sich selbst und **bis zu drei willige, sichtbare Kreaturen** in **1,5 Metern** samt getragener Ausrüstung an einen dem Einhorn vertrauten Ort in **bis zu 1,5 Kilometern**.",
    },
    "srd-monster-vampire-bat-form": {
      "Bezaubern": "Zielt auf einen sichtbaren Humanoiden in **9 Metern**. Kann dieser den Vampir sehen, muss er einen **Weisheitsrettungswurf gegen SG 17** bestehen oder ist **bezaubert**. Er hält den Vampir dann für einen vertrauten Freund, dem man folgt und den man schützt. Unter dessen Kontrolle steht er nicht, legt aber alle Bitten und Taten zu dessen Gunsten aus – und ist ein **williges Ziel** für den Bissangriff.\n\nSooft der Vampir oder seine Gefährten dem Ziel schaden, darf es den Wurf wiederholen. Sonst hält die Wirkung **24 Stunden** – oder bis der Vampir vernichtet ist, sich auf einer anderen Ebene befindet oder sie als Bonusaktion beendet.",
      "Kinder der Nacht": "Ruft **2W4 Fledermaus- oder Rattenschwärme** – nur solange die Sonne nicht steht. Im Freien stattdessen **3W6 Wölfe**. Die Gerufenen treffen nach **1W4 Runden** ein, kämpfen als Verbündete und gehorchen gesprochenen Befehlen. Sie bleiben **1 Stunde**, bis der Vampir stirbt oder sie als Bonusaktion entlässt.",
    },
    "srd-monster-vampire-spawn": {
      "Mehrfachangriff": "Zwei Angriffe, davon höchstens einer ein Biss.",
    },
    "srd-monster-vampire-vampire-form": {
      "Bezaubern": "Zielt auf einen sichtbaren Humanoiden in **9 Metern**. Kann dieser den Vampir sehen, muss er einen **Weisheitsrettungswurf gegen SG 17** bestehen oder ist **bezaubert**. Er hält den Vampir dann für einen vertrauten Freund, dem man folgt und den man schützt. Unter dessen Kontrolle steht er nicht, legt aber alle Bitten und Taten zu dessen Gunsten aus – und ist ein **williges Ziel** für den Bissangriff.\n\nSooft der Vampir oder seine Gefährten dem Ziel schaden, darf es den Wurf wiederholen. Sonst hält die Wirkung **24 Stunden** – oder bis der Vampir vernichtet ist, sich auf einer anderen Ebene befindet oder sie als Bonusaktion beendet.",
      "Kinder der Nacht": "Ruft **2W4 Fledermaus- oder Rattenschwärme** – nur solange die Sonne nicht steht. Im Freien stattdessen **3W6 Wölfe**. Die Gerufenen treffen nach **1W4 Runden** ein, kämpfen als Verbündete und gehorchen gesprochenen Befehlen. Sie bleiben **1 Stunde**, bis der Vampir stirbt oder sie als Bonusaktion entlässt.",
      "Mehrfachangriff": "Zwei Angriffe, davon höchstens einer ein Biss.",
    },
    "srd-monster-veteran": {
      "Mehrfachangriff": "Zwei Angriffe mit dem Langschwert. Ist zusätzlich ein Kurzschwert gezogen, kommt ein Angriff damit hinzu.",
    },
    "srd-monster-violet-fungus": {
      "Mehrfachangriff": "1W4 Angriffe mit der Fäulnisberührung.",
    },
    "srd-monster-vrock": {
      "Betäubender Schrei": "Stößt einen entsetzlichen Schrei aus. Jede Kreatur in **6 Metern**, die ihn hört und kein Dämon ist, muss einen **Konstitutionsrettungswurf gegen SG 14** bestehen oder ist bis zum Ende des nächsten Vrock-Zuges **betäubt**.",
      "Mehrfachangriff": "Zwei Angriffe: einen mit dem Schnabel und einen mit den Fängen.",
      "Sporen": "Eine Wolke giftiger Sporen breitet sich in einem **Radius von 4,5 Metern** aus und fließt um Ecken. Jede Kreatur darin muss einen **Konstitutionsrettungswurf gegen SG 14** bestehen oder ist **vergiftet**. So vergiftet erleidet sie zu Beginn jedes ihrer Züge **1W10 Giftschaden**. Am Ende jedes Zuges darf sie den Rettungswurf wiederholen; gelingt er, endet die Wirkung. Auch eine über ihr ausgegossene Phiole Weihwasser beendet sie.",
    },
    "srd-monster-water-elemental": {
      "Mehrfachangriff": "Zwei Schlagangriffe.",
      "Überwältigen": "Jede Kreatur im Feld des Elementars muss einen **Stärkerettungswurf gegen SG 15** bestehen. Misslingt er, erleidet sie **2W8+4 Wuchtschaden**; ist sie **groß oder kleiner**, wird sie außerdem **gepackt** (Befreien SG 14). Solange der Griff hält, ist sie festgesetzt und bekommt keine Luft, sofern sie nicht unter Wasser atmen kann. Bei bestandenem Rettungswurf wird sie aus dem Feld gedrängt.\n\nDas Elementar hält eine große oder bis zu zwei mittelgroße oder kleinere Kreaturen zugleich. Zu Beginn jedes seiner Züge erleidet jede gepackte Kreatur erneut **2W8+4 Wuchtschaden**. Wer **1,5 Meter** entfernt steht, kann mit einer Aktion und einer **Stärkeprobe gegen SG 14** eine Kreatur oder einen Gegenstand herausziehen.",
    },
    "srd-monster-werebear-bear-form": {
      "Mehrfachangriff": "In Bärengestalt zwei Klauenangriffe, in Humanoidengestalt zwei Angriffe mit der Großaxt. In Mischgestalt wahlweise wie ein Bär oder wie ein Humanoider.",
    },
    "srd-monster-werebear-human-form": {
      "Mehrfachangriff": "In Bärengestalt zwei Klauenangriffe, in Humanoidengestalt zwei Angriffe mit der Großaxt. In Mischgestalt wahlweise wie ein Bär oder wie ein Humanoider.",
    },
    "srd-monster-werebear-hybrid-form": {
      "Mehrfachangriff": "In Bärengestalt zwei Klauenangriffe, in Humanoidengestalt zwei Angriffe mit der Großaxt. In Mischgestalt wahlweise wie ein Bär oder wie ein Humanoider.",
    },
    "srd-monster-wereboar-human-form": {
      "Mehrfachangriff": "Zwei Angriffe, davon höchstens einer mit den Hauern.",
    },
    "srd-monster-wereboar-hybrid-form": {
      "Mehrfachangriff": "Zwei Angriffe, davon höchstens einer mit den Hauern.",
    },
    "srd-monster-wererat-human-form": {
      "Mehrfachangriff": "Zwei Angriffe, davon höchstens einer ein Biss.",
    },
    "srd-monster-wererat-hybrid-form": {
      "Mehrfachangriff": "Zwei Angriffe, davon höchstens einer ein Biss.",
    },
    "srd-monster-weretiger-human-form": {
      "Mehrfachangriff": "In Humanoidengestalt zwei Angriffe mit dem Krummsäbel oder zwei mit dem Langbogen. In Mischgestalt wahlweise wie ein Humanoider oder zwei Klauenangriffe.",
    },
    "srd-monster-weretiger-hybrid-form": {
      "Mehrfachangriff": "In Humanoidengestalt zwei Angriffe mit dem Krummsäbel oder zwei mit dem Langbogen. In Mischgestalt wahlweise wie ein Humanoider oder zwei Klauenangriffe.",
    },
    "srd-monster-werewolf-human-form": {
      "Mehrfachangriff": "Zwei Angriffe: zwei mit dem Speer (Humanoidengestalt) oder einen Biss und einen mit den Klauen (Mischgestalt).",
    },
    "srd-monster-werewolf-hybrid-form": {
      "Mehrfachangriff": "Zwei Angriffe: zwei mit dem Speer (Humanoidengestalt) oder einen Biss und einen mit den Klauen (Mischgestalt).",
    },
    "srd-monster-white-dragon-wyrmling": {
      "Kälteatem": "Stößt einen eisigen Hagelsturm in einem **Kegel von 4,5 Metern** aus. Jede Kreatur darin muss einen **Konstitutionsrettungswurf gegen SG 12** bestehen: bei Misserfolg **5W8 Kälteschaden**, bei Erfolg die Hälfte.",
    },
    "srd-monster-wight": {
      "Mehrfachangriff": "Zwei Angriffe mit dem Langschwert oder zwei mit dem Langbogen. Lebensentzug kann einen der Langschwertangriffe ersetzen.",
    },
    "srd-monster-will-o-wisp": {
      "Unsichtbarkeit": "Das Irrlicht und sein Schein werden **unsichtbar**, bis es angreift oder Leben zehren einsetzt oder die Konzentration endet (wie bei einem Zauber).",
    },
    "srd-monster-winter-wolf": {
      "Kälteatem": "Stößt a blast of freezing wind in einem **Kegel von 4,5 Metern** aus. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 12** bestehen: bei Misserfolg **4W8 Kälteschaden**, bei Erfolg die Hälfte.",
    },
    "srd-monster-wraith": {
      "Gespenst erschaffen": "Zielt auf einen Humanoiden in **3 Metern**, der **höchstens 1 Minute** tot ist und gewaltsam starb. Sein Geist erhebt sich als **Gespenst** im Feld der Leiche oder auf dem nächsten freien Feld und steht unter der Kontrolle des Todesalbs. Höchstens **sieben Gespenster** zugleich.",
    },
    "srd-monster-wyvern": {
      "Mehrfachangriff": "Zwei Angriffe: einen Biss und einen mit dem Stachel. Im Flug ersetzen die Klauen einen der beiden.",
    },
    "srd-monster-xorn": {
      "Mehrfachangriff": "Drei Klauenangriffe und einen Bissangriff.",
    },
    "srd-monster-young-black-dragon": {
      "Mehrfachangriff": "Drei Angriffe: einen Biss und zwei mit den Klauen.",
      "Säureatem": "Speit Säure in einer **Linie von 9 Metern Länge und 1,5 Metern Breite** aus. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 14** bestehen: bei Misserfolg **11W8 Säureschaden**, bei Erfolg die Hälfte.",
    },
    "srd-monster-young-blue-dragon": {
      "Blitzatem": "Speit Blitze in einer **Linie von 18 Metern Länge und 1,5 Metern Breite** aus. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 16** bestehen: bei Misserfolg **10W10 Blitzschaden**, bei Erfolg die Hälfte.",
      "Mehrfachangriff": "Drei Angriffe: einen Biss und zwei mit den Klauen.",
    },
    "srd-monster-young-brass-dragon": {
      "Mehrfachangriff": "Drei Angriffe: einen Biss und zwei mit den Klauen.",
      "Odemwaffen": "Wählt eine der folgenden Odemwaffen.\n\n**Feuerodem.** Speit Feuer in einer **Linie von 12 Metern Länge und 1,5 Metern Breite** aus. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 14** bestehen: bei Misserfolg **12W6 Feuerschaden**, bei Erfolg die Hälfte.\n\n**Schlafodem.** Stößt Schlafgas in einem **Kegel von 9 Metern** aus. Jede Kreatur darin muss einen **Konstitutionsrettungswurf gegen SG 14** bestehen oder wird **5 Minuten lang bewusstlos**. Die Wirkung endet, sobald die Kreatur Schaden nimmt oder jemand sie mit einer Aktion weckt.",
    },
    "srd-monster-young-bronze-dragon": {
      "Mehrfachangriff": "Drei Angriffe: einen Biss und zwei mit den Klauen.",
      "Odemwaffen": "Wählt eine der folgenden Odemwaffen.\n\n**Blitzodem.** Speit Blitze in einer **Linie von 18 Metern Länge und 1,5 Metern Breite** aus. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 15** bestehen: bei Misserfolg **10W10 Blitzschaden**, bei Erfolg die Hälfte.\n\n**Abstoßender Odem.** Stößt abstoßende Energie in einem **Kegel von 9 Metern** aus. Jede Kreatur darin muss einen **Stärkerettungswurf gegen SG 15** bestehen oder wird **40 Meter** vom Drachen fortgestoßen.",
    },
    "srd-monster-young-copper-dragon": {
      "Mehrfachangriff": "Drei Angriffe: einen Biss und zwei mit den Klauen.",
      "Odemwaffen": "Wählt eine der folgenden Odemwaffen.\n\n**Säureodem.** Speit Säure in einer **Linie von 12 Metern Länge und 1,5 Metern Breite** aus. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 14** bestehen: bei Misserfolg **9W8 Säureschaden**, bei Erfolg die Hälfte.\n\n**Verlangsamender Odem.** Stößt zähes Gas in einem **Kegel von 9 Metern** aus. Jede Kreatur darin muss einen **Konstitutionsrettungswurf gegen SG 14** bestehen. Bei Misserfolg ist sie **1 Minute lang verlangsamt**: sie kann keine Reaktionen nutzen, nur eine Aktion **oder** eine Bonusaktion je Zug, und höchstens einen Waffenangriff je Aktion. Am Ende jedes Zuges darf sie den Wurf wiederholen.",
    },
    "srd-monster-young-gold-dragon": {
      "Mehrfachangriff": "Drei Angriffe: einen Biss und zwei mit den Klauen.",
      "Odemwaffen": "Wählt eine der folgenden Odemwaffen.\n\n**Feuerodem.** Stößt Feuer in einem **Kegel von 9 Metern** aus. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 17** bestehen: bei Misserfolg **10W10 Feuerschaden**, bei Erfolg die Hälfte.\n\n**Schwächender Odem.** Stößt zehrendes Gas in einem **Kegel von 9 Metern** aus. Jede Kreatur darin muss einen **Stärkerettungswurf gegen SG 17** bestehen oder hat **1 Minute lang Nachteil** auf Angriffswürfe, die auf Stärke beruhen, sowie auf Stärkeproben und Stärkerettungswürfe. Am Ende jedes Zuges darf sie den Wurf wiederholen.",
    },
    "srd-monster-young-green-dragon": {
      "Giftatem": "Stößt poisonous gas in einem **Kegel von 9 Metern** aus. Jede Kreatur darin muss einen **Konstitutionsrettungswurf gegen SG 14** bestehen: bei Misserfolg **12W6 Giftschaden**, bei Erfolg die Hälfte.",
      "Mehrfachangriff": "Drei Angriffe: einen Biss und zwei mit den Klauen.",
    },
    "srd-monster-young-red-dragon": {
      "Feuerodem": "Stößt Feuer in einem **Kegel von 9 Metern** aus. Jede Kreatur darin muss einen **Geschicklichkeitsrettungswurf gegen SG 17** bestehen: bei Misserfolg **16W6 Feuerschaden**, bei Erfolg die Hälfte.",
      "Mehrfachangriff": "Drei Angriffe: einen Biss und zwei mit den Klauen.",
    },
    "srd-monster-young-silver-dragon": {
      "Mehrfachangriff": "Drei Angriffe: einen Biss und zwei mit den Klauen.",
      "Odemwaffen": "Wählt eine der folgenden Odemwaffen.\n\n**Kälteodem.** Stößt einen eisigen Hauch in einem **Kegel von 9 Metern** aus. Jede Kreatur darin muss einen **Konstitutionsrettungswurf gegen SG 17** bestehen: bei Misserfolg **12W8 Kälteschaden**, bei Erfolg die Hälfte.\n\n**Lähmender Odem.** Stößt lähmendes Gas in einem **Kegel von 9 Metern** aus. Jede Kreatur darin muss einen **Konstitutionsrettungswurf gegen SG 17** bestehen oder ist **1 Minute lang paralysiert**. Am Ende jedes ihrer Züge darf sie den Wurf wiederholen; gelingt er, endet die Wirkung.",
    },
    "srd-monster-young-white-dragon": {
      "Kälteatem": "Stößt einen eisigen Hauch in einem **Kegel von 9 Metern** aus. Jede Kreatur darin muss einen **Konstitutionsrettungswurf gegen SG 15** bestehen: bei Misserfolg **10W8 Kälteschaden**, bei Erfolg die Hälfte.",
      "Mehrfachangriff": "Drei Angriffe: einen Biss und zwei mit den Klauen.",
    },
  };

  // Nachtrag: Texte, die schon deutsch waren, aber die Zahl weggelassen
  // haben, um die es geht. "Kann einen fehlgeschlagenen Rettungswurf begrenzt
  // oft pro Tag stattdessen bestehen" - wie oft? "Kreaturen in der Nähe müssen
  // einen Rettungswurf ablegen" - wogegen, und wie weit ist "in der Nähe"?
  // Genau diese Zahlen braucht man am Tisch.
  //
  // Diese Einträge tragen KEIN "(Original engl.: ...)" mehr, greifen also
  // nicht in der Ersetzung unten - deshalb ein eigener Durchgang.
  const LEGENDAERER_WIDERSTAND =
    "**Dreimal pro Tag.** Misslingt ein Rettungswurf, darf er stattdessen als bestanden gewertet werden.";
  const UNTOTE_ZAEHIGKEIT =
    "Sinken die Trefferpunkte durch Schaden auf 0 - außer durch gleißenden Schaden oder einen kritischen "
    + "Treffer -, darf ein **Konstitutionsrettungswurf gegen SG 5 + erlittener Schaden** abgelegt werden. "
    + "Gelingt er, bleibt stattdessen **1 Trefferpunkt** übrig.";
  const PRAEZISIERT = {
    "Legendärer Widerstand": LEGENDAERER_WIDERSTAND,
  };
  // Je Monster, wo der Wert nicht für alle gleich ist.
  const PRAEZISIERT_JE_MONSTER = {
    "srd-monster-zombie": { "Untote Zähigkeit": UNTOTE_ZAEHIGKEIT },
    "srd-monster-ogre-zombie": { "Untote Zähigkeit": UNTOTE_ZAEHIGKEIT },
    "srd-monster-ghast": {
      "Gestank": "Jede Kreatur außer Untoten, die ihre Runde in **1,5 Metern** Abstand beginnt, muss einen "
        + "**Konstitutionsrettungswurf gegen SG 10** bestehen oder ist bis zum Beginn ihres nächsten Zuges "
        + "**vergiftet**. Wer den Wurf besteht, ist gegen den Gestank dieses Gruls **24 Stunden lang immun**.",
    },
    "srd-monster-hezrou": {
      "Gestank": "Jede Kreatur, die ihre Runde in **3 Metern** Abstand beginnt, muss einen "
        + "**Konstitutionsrettungswurf gegen SG 14** bestehen oder ist bis zum Beginn ihres nächsten Zuges "
        + "**vergiftet**. Wer den Wurf besteht, ist gegen den Gestank dieses Hezrou **24 Stunden lang immun**.",
    },
  };

  const FELDER = ["actions", "specialAbilities", "legendaryActions", "reactions"];
  let ersetzt = 0;
  for (const m of D.monsters) {
    const fuerMonster = TEXTE[m.slug];
    if (!fuerMonster) continue;
    for (const feld of FELDER) {
      for (const eintrag of m[feld] || []) {
        const neu = fuerMonster[eintrag.name];
        if (!neu) continue;
        if (!/\(Original engl\.:/.test(eintrag.description || "")) continue;
        eintrag.description = neu;
        ersetzt++;
      }
    }
  }
  D.monsterTexteErsetzt = ersetzt;

  let praezisiert = 0;
  for (const m of D.monsters) {
    for (const feld of FELDER) {
      for (const eintrag of m[feld] || []) {
        const neu = PRAEZISIERT_JE_MONSTER[m.slug]?.[eintrag.name] || PRAEZISIERT[eintrag.name];
        if (!neu) continue;
        eintrag.description = neu;
        praezisiert++;
      }
    }
  }
  D.monsterTextePraezisiert = praezisiert;
})();
