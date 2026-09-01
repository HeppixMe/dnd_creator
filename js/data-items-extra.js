// Neue magische Waffen, Rüstungen und Gegenstände.
//
// Der Bestand war bei den magischen Sachen erkennbar SRD-lastig: viele
// Tränke, Ringe und wundersame Gegenstände, aber bei den Waffen fast nur die
// Klassiker und die generischen "+1/+2/+3". Was fehlte, waren Stücke für die
// mittleren Stufen - etwas, das ein Spielleiter auf Stufe 5 bis 12 vergeben
// kann, ohne gleich ein Artefakt aus der Hand zu geben.
//
// Alle Einträge hier sind EIGENE Entwürfe (isHomebrew: true) und als solche
// gekennzeichnet. Sie lehnen sich an die Machtstufen des SRD an, damit sie
// sich neben den offiziellen Stücken nicht falsch anfühlen: ungewöhnlich
// heißt +1 oder ein kleiner Zusatzeffekt, selten +1 mit Effekt, sehr selten
// +2 mit Effekt.
//
// Einheiten metrisch, Gewichte in kg, Preise in GM - wie im übrigen Bestand.
(function () {
  const D = window.DND_DATA;
  if (!D) return;

  const w = (slug, name, rarity, weight, description, stats) => ({
    slug, name, category: "Waffe", rarity, cost: "-", weight, description,
    stats, id: slug, isHomebrew: true, source: "Homebrew",
  });
  const g = (slug, name, category, rarity, weight, description, stats) => ({
    slug, name, category, rarity, cost: "-", weight, description,
    stats: stats || {}, id: slug, isHomebrew: true, source: "Homebrew",
  });

  const NEU = [
    // ------------------------------------------------------ Magische Waffen
    w("hb-weapon-wolfszahn", "Wolfszahn", "uncommon", "1,4 kg",
      "Ein Langschwert mit einem Griff aus Wolfsknochen. Bei Dämmerung und Nacht führt es sich leichter – und gegen Rudeltiere schlägt es besonders hart zu. (Einstimmung erforderlich)",
      { damage: "1W8", damageType: "Hiebschaden", twoHandedDamage: "1W10", properties: ["Vielseitig"], magicBonus: 1, bonusDamage: "1W6 gegen Bestien" }),
    w("hb-weapon-morgenstern-der-glut", "Morgenstern der Glut", "rare", "1,8 kg",
      "Der Kopf glimmt wie Kohle unter Asche. Wer ihn führt, kann ihn als Bonusaktion zum Lodern bringen; das Licht reicht 6 Meter weit. (Einstimmung erforderlich)",
      { damage: "1W8", damageType: "Stichschaden", properties: [], magicBonus: 1, bonusDamage: "2W6 Feuer bei entfachter Glut" }),
    w("hb-weapon-stille-klinge", "Stille Klinge", "rare", "0,5 kg",
      "Ein Dolch, der kein Geräusch macht – nicht beim Ziehen, nicht beim Treffen. Angriffe aus dem Verborgenen richten zusätzlichen Schaden an. (Einstimmung erforderlich)",
      { damage: "1W4", damageType: "Stichschaden", properties: ["Finesse", "Leicht", "Wurfwaffe"], magicBonus: 1, bonusDamage: "2W6 aus dem Verborgenen" }),
    w("hb-weapon-tiefenschlaeger", "Tiefenschläger", "rare", "4,5 kg",
      "Ein Zwergenkriegshammer aus dunklem Gestein. Gegen alles, was aus Stein oder Metall besteht, hinterlässt er Krater.",
      { damage: "1W8", damageType: "Wuchtschaden", twoHandedDamage: "1W10", properties: ["Vielseitig"], magicBonus: 1, bonusDamage: "2W8 gegen Konstrukte und Elementare aus Erde" }),
    w("hb-weapon-sturmspeer", "Sturmspeer", "very rare", "1,4 kg",
      "Geworfen zieht er eine Bahn aus Regen und Wind hinter sich her und kehrt in die Hand zurück. (Einstimmung erforderlich)",
      { damage: "1W6", damageType: "Stichschaden", twoHandedDamage: "1W8", properties: ["Wurfwaffe", "Vielseitig"], magicBonus: 2, bonusDamage: "1W8 Blitz geworfen; kehrt zurück" }),
    w("hb-weapon-mondsichel", "Mondsichel", "very rare", "1,4 kg",
      "Ein Krummsäbel, dessen Klinge im Mondlicht heller wird. In Vollmondnächten führt er sich, als wäre er federleicht. (Einstimmung erforderlich)",
      { damage: "1W6", damageType: "Hiebschaden", properties: ["Finesse", "Leicht"], magicBonus: 2, bonusDamage: "1W6 gleißend bei Nacht" }),
    w("hb-weapon-koecherlose", "Köcherlose", "rare", "0,9 kg",
      "Ein Kurzbogen, der sich sein Geschoss selbst erschafft: Wer die Sehne spannt, hält einen Pfeil aus verdichtetem Licht in der Hand. (Einstimmung erforderlich)",
      { damage: "1W6", damageType: "Stichschaden", properties: ["Munition", "Zweihändig"], magicBonus: 1, bonusDamage: "braucht keine Munition" }),
    w("hb-weapon-langbogen-der-weiten", "Langbogen der Weiten", "very rare", "0,9 kg",
      "Die doppelte Reichweite eines gewöhnlichen Langbogens, und der Wind stört seine Pfeile nicht. (Einstimmung erforderlich)",
      { damage: "1W8", damageType: "Stichschaden", properties: ["Munition", "Schwer", "Zweihändig"], magicBonus: 2, bonusDamage: "doppelte Reichweite, kein Nachteil auf lange Distanz" }),
    w("hb-weapon-eisenholzstab", "Eisenholzstab", "uncommon", "1,8 kg",
      "Ein Kampfstab aus versteinertem Holz. Zauberkundige können ihn zugleich als Fokus benutzen.",
      { damage: "1W6", damageType: "Wuchtschaden", twoHandedDamage: "1W8", properties: ["Vielseitig", "Mönchswaffe"], magicBonus: 1, bonusDamage: "zugleich Zauberfokus" }),
    w("hb-weapon-henkersbeil", "Henkersbeil", "rare", "3,2 kg",
      "Eine schwere Streitaxt mit breitem Blatt. Gegen bereits verwundete Gegner sitzt jeder Hieb tiefer. (Einstimmung erforderlich)",
      { damage: "1W12", damageType: "Hiebschaden", properties: ["Schwer", "Zweihändig"], magicBonus: 1, bonusDamage: "+1W12 gegen Ziele unter der Hälfte ihrer Trefferpunkte" }),
    w("hb-weapon-zwillingsdolche", "Zwillingsdolche", "uncommon", "0,9 kg",
      "Zwei Dolche, die zusammengehören. Führt man beide, gelingt der Angriff mit der zweiten Hand leichter.",
      { damage: "1W4", damageType: "Stichschaden", properties: ["Finesse", "Leicht", "Wurfwaffe"], magicBonus: 1, bonusDamage: "Attributsmodifikator auch beim Angriff mit der zweiten Waffe" }),
    w("hb-weapon-gerechtigkeitswaage", "Gerechtigkeitswaage", "very rare", "1,8 kg",
      "Ein Streitkolben mit einer kleinen Waage im Knauf. Er schlägt härter zu, je mehr Verbündete um dich herum stehen. (Einstimmung erforderlich)",
      { damage: "1W6", damageType: "Wuchtschaden", properties: [], magicBonus: 2, bonusDamage: "+1W6 gleißend je verbündeter Kreatur in 1,5 m (max. 3W6)" }),

    // ------------------------------------------------- Magische Rüstungen
    g("hb-armor-schuppen-der-tiefe", "Schuppen der Tiefe", "Rüstung", "rare", "20,0 kg",
      "Ein Schuppenpanzer aus den Schuppen eines Tiefseewesens. Du kannst atmen wie im Wasser und schwimmst so schnell, wie du gehst. (Einstimmung erforderlich)",
      { armorClass: 14, type: "mittel", dexBonus: true, dexBonusMax: 2, acBonus: 1 }),
    g("hb-armor-wandererweste", "Wandererweste", "Rüstung", "uncommon", "5,4 kg",
      "Eine beschlagene Lederrüstung für lange Wege: Sie wärmt bei Kälte, kühlt bei Hitze und wiegt weniger, als sie sollte.",
      { armorClass: 12, type: "leicht", dexBonus: true, acBonus: 1 }),
    g("hb-shield-turmwacht", "Turmwacht", "Rüstung", "rare", "2,7 kg",
      "Ein Schild, das sich auf Befehl verbreitert. Als Reaktion gibst du einem Verbündeten neben dir bis zum Ende der Runde denselben Schutz. (Einstimmung erforderlich)",
      { armorClass: 3, type: "schild" }),
    g("hb-shield-brandungswall", "Brandungswall", "Rüstung", "uncommon", "2,7 kg",
      "Ein Schild aus Treibholz und Muschelschale. Gegen Kälte- und Säureschaden hältst du dich damit besser.",
      { armorClass: 2, type: "schild" }),

    // ------------------------------------------------ Wundersame Gegenstände
    g("hb-item-kartenrolle", "Nie endende Kartenrolle", "Wundersame Gegenstände", "uncommon", "0,2 kg",
      "Eine leere Pergamentrolle, die jede Gegend zeichnet, durch die du gehst. Was du einmal gesehen hast, findest du darauf wieder."),
    g("hb-item-koch-topf", "Topf des ewigen Eintopfs", "Wundersame Gegenstände", "uncommon", "2,3 kg",
      "Wird der Topf abends über ein Feuer gehängt, ist er am Morgen voll. Der Eintopf reicht für sechs Personen und schmeckt nach dem, woran man denkt."),
    g("hb-item-lauschmuschel", "Lauschmuschel", "Wundersame Gegenstände", "rare", "0,1 kg",
      "Zwei Muscheln, die zusammengehören. Wer in die eine spricht, ist an der anderen zu hören – über bis zu einen Kilometer."),
    g("hb-item-schattenmantel", "Mantel der langen Schatten", "Wundersame Gegenstände", "rare", "1,4 kg",
      "Im Halbdunkel verschmilzt der Mantel mit dem Untergrund: Vorteil auf Heimlichkeitswürfe, solange du dich nicht im hellen Licht bewegst. (Einstimmung erforderlich)"),
    g("hb-item-stiefel-der-pfade", "Stiefel der stillen Pfade", "Wundersame Gegenstände", "uncommon", "0,5 kg",
      "Sie hinterlassen keine Spuren und machen kein Geräusch auf Laub, Kies oder Knochen."),
    g("hb-item-brosche-der-ruhe", "Brosche der Ruhe", "Wundersame Gegenstände", "rare", "0,1 kg",
      "Einmal je langer Rast kannst du als Reaktion einen Rettungswurf gegen Angst oder Bezauberung wiederholen. (Einstimmung erforderlich)"),
    g("hb-item-tintenfass", "Selbstschreibendes Tintenfass", "Wundersame Gegenstände", "uncommon", "0,5 kg",
      "Die Feder schreibt mit, was in ihrer Nähe gesprochen wird – Wort für Wort, in der Sprache des Sprechers."),
    g("hb-item-glockenkette", "Kette der Wachsamkeit", "Wundersame Gegenstände", "uncommon", "0,3 kg",
      "Über einem Lager gespannt, läutet sie leise, sobald sich etwas Größeres als eine Katze nähert."),
    g("hb-item-wetterfahne", "Wetterfahne des Seemanns", "Wundersame Gegenstände", "uncommon", "0,7 kg",
      "Sie zeigt das Wetter der nächsten zwölf Stunden – zuverlässig, aber wortkarg."),
    g("hb-item-spiegelscherbe", "Scherbe des zweiten Blicks", "Wundersame Gegenstände", "very rare", "0,2 kg",
      "Ein Spiegelsplitter, der Illusionen als das zeigt, was sie sind. Wer hindurchsieht, durchschaut jede Illusion in 9 Metern. (Einstimmung erforderlich)"),
    g("hb-item-federkiel-der-sprachen", "Kiel der tausend Zungen", "Wundersame Gegenstände", "rare", "0,1 kg",
      "Was du damit schreibst, kann jeder in seiner eigenen Sprache lesen. Umgekehrt gilt das nicht."),

    // ---------------------------------------------------------- Tränke
    g("hb-potion-atemlos", "Trank des langen Atems", "Tränke", "uncommon", "0,3 kg",
      "Eine Stunde lang brauchst du nicht zu atmen. Der Trank schmeckt nach kaltem Stein."),
    g("hb-potion-katzentritt", "Trank des Katzentritts", "Tränke", "uncommon", "0,3 kg",
      "Für zehn Minuten landest du aus jeder Höhe sicher und hast Vorteil auf Akrobatikwürfe."),
    g("hb-potion-eisenhaut", "Trank der Eisenhaut", "Tränke", "rare", "0,3 kg",
      "Zehn Minuten lang bist du gegen Wuchtschaden aus nichtmagischen Waffen resistent – und entsprechend schwerfällig."),
    g("hb-potion-klarblick", "Trank des Klarblicks", "Tränke", "rare", "0,3 kg",
      "Eine Stunde lang siehst du 18 Meter weit durch magische Dunkelheit und erkennst unsichtbare Kreaturen."),

    // ------------------------------------------------------- Ausrüstung
    g("hb-gear-kletterhaken", "Selbsthaltender Kletterhaken", "Ausrüstung", "common", "1,0 kg",
      "Ein Haken, der sich auf Zuruf in jedem Untergrund festsetzt und auf ein zweites Wort wieder löst."),
    g("hb-gear-zunderlose-laterne", "Zunderlose Laterne", "Ausrüstung", "common", "0,9 kg",
      "Sie leuchtet ohne Öl und ohne Flamme, hell 9 Meter weit, und geht bei Wind nicht aus."),
    g("hb-gear-faltzelt", "Faltzelt", "Ausrüstung", "uncommon", "1,4 kg",
      "Zusammengelegt so groß wie ein Buch, aufgestellt trocken und warm genug für vier Personen."),
  ];

  const vorhanden = new Set((D.items || []).map((x) => x.slug));
  const namenVorhanden = new Set((D.items || []).map((x) => (x.name || "").toLowerCase()));
  let zahl = 0;
  for (const it of NEU) {
    if (vorhanden.has(it.slug) || namenVorhanden.has(it.name.toLowerCase())) continue;
    D.items.push(it);
    vorhanden.add(it.slug);
    namenVorhanden.add(it.name.toLowerCase());
    zahl++;
  }
  D._itemsExtraCount = zahl;
})();
