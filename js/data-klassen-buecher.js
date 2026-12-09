// Unterklassen aus Xanathars Ratgeber (XGE) und Tashas Kessel (TCE) für die zwölf
// Kernklassen - und der Artifizier aus Tasha als eigene Klasse samt seinen
// vier Spezialisierungen.
//
// Rechtlicher Rahmen wie im übrigen Projekt (siehe CLAUDE.md): Name, Stufe,
// Merkmalsname und Mechanik sind übernommen, die Prosa ist selbst geschrieben.
// Wo ein Wert aus dem Regelwerk nicht sicher zu fassen war (etwa die genauen
// Sprungweiten des Pfades des Tieres), steht eine allgemeinere Fassung statt
// einer geratenen Zahl.
//
// Die Datei ergänzt nur: vorhandene Klassen und Unterklassen bleiben, wie sie
// sind. Entfernungen metrisch, 1,5 m je 5 Fuß.
(function () {
  const D = window.DND_DATA;
  if (!D || !Array.isArray(D.classes)) return;

  const f = (name, text) => ({ name, text });
  const findClass = (slug) => D.classes.find((c) => c.slug === slug);

  function unterklasse(klasse, slug, name, description, featuresByLevel, source) {
    const c = findClass(klasse);
    if (!c) return;
    c.subclasses = c.subclasses || [];
    if (c.subclasses.some((s) => s.slug === slug)) return;
    c.subclasses.push({
      slug, name, description, featuresByLevel, source, isHomebrew: false,
      id: slug, classSlug: klasse, textSource: "original",
    });
  }

  // ===================================================================
  // Unterklassen der Kernklassen
  // ===================================================================
  unterklasse("barbarian", "path-of-the-ancestral-guardian", "Pfad des Ahnenwächters",
    "Barbaren, deren Kampfrausch die Geister gefallener Krieger ruft – sie schirmen die Freunde des Barbaren ab und lenken den Zorn der Feinde auf ihn.",
    {
        3: [f("Ahnenbeschützer", "Im Kampfrausch scharen sich Geisterkrieger um dich. Das erste Wesen, das du in deinem Zug mit einem Angriff triffst, hat bis zum Beginn deines nächsten Zuges Nachteil auf Angriffswürfe gegen alle Ziele außer dir. Greift es trotzdem ein anderes Wesen an, hat dieses Resistenz gegen den Schaden dieses Angriffs.")],
        6: [f("Geistschild", "Im Kampfrausch kannst du als Reaktion den Schaden senken, den ein Verbündeter innerhalb von 9 Metern erleidet, sofern du ihn sehen kannst – um 2W6. Der Wurf wächst auf 3W6 ab Stufe 10 und auf 4W6 ab Stufe 14.")],
        10: [f("Geister befragen", "Du kannst Vorahnung oder Hellsehen wirken, ohne einen Zauberplatz oder Materialkomponenten zu brauchen; Weisheit ist dafür dein Zauberattribut. Danach musst du eine kurze oder lange Rast beenden, bevor du es wieder tun kannst.")],
        14: [f("Rachsüchtige Ahnen", "Senkt dein Geistschild Schaden, erleidet der Angreifer Energieschaden in Höhe des verhinderten Schadens.")],
    }, "Xanathar's Guide to Everything");

  unterklasse("barbarian", "path-of-the-zealot", "Pfad des Eiferers",
    "Barbaren, die ihren Zorn als göttlichen Auftrag verstehen – jeder Schlag ein Urteil, und selbst der Tod ist nur ein Aufschub.",
    {
        3: [f("Göttlicher Zorn", "Im Kampfrausch richtet das erste Wesen, das du in jedem deiner Züge mit einem Waffenangriff triffst, zusätzlich 1W6 plus deine halbe Barbarenstufe (abgerundet) Schaden an – nach deiner Wahl nekrotisch oder gleißend."),
            f("Krieger der Götter", "Du hast einen Vorrat aus W12: vier auf Stufe 3, fünf ab Stufe 6, sechs ab Stufe 12, sieben ab Stufe 17. Als Bonusaktion kannst du beliebig viele davon verbrauchen, würfeln und dich um die Summe heilen. Nach einer langen Rast ist der Vorrat wieder voll. Zauber, die dich ins Leben zurückholen, brauchen für dich keine Materialkomponenten.")],
        6: [f("Fanatischer Fokus", "Einmal pro Kampfrausch darfst du einen misslungenen Rettungswurf wiederholen. Beim neuen Wurf erhältst du einen Bonus in Höhe deines Kampfrausch-Schadensbonus.")],
        10: [f("Eifervolle Präsenz", "Als Bonusaktion erfüllst du bis zu zehn Wesen deiner Wahl innerhalb von 18 Metern mit Inbrunst: Sie haben bis zum Beginn deines nächsten Zuges Vorteil auf Angriffs- und Rettungswürfe. Nach einer langen Rast oder indem du eine Anwendung deines Kampfrauschs verbrauchst, kannst du es wieder tun.")],
        14: [f("Rage über den Tod hinaus", "Solange du im Kampfrausch bist, wirst du bei 0 Trefferpunkten nicht bewusstlos. Du machst weiter Todesrettungswürfe und erleidest die üblichen Folgen von Schaden bei 0 Trefferpunkten; scheiterst du aber so oft, dass du sterben würdest, stirbst du erst, wenn dein Kampfrausch endet – und nur, wenn du dann noch bei 0 Trefferpunkten bist.")],
    }, "Xanathar's Guide to Everything");

  unterklasse("barbarian", "path-of-the-beast", "Pfad des Tieres",
    "Barbaren, in deren Kampfrausch eine Bestie durchbricht – Zähne, Klauen oder ein Schwanz wachsen ihnen als Waffen.",
    {
        3: [f("Gestalt der Bestie", "Wenn du in Kampfrausch gerätst, wächst dir eine natürliche Waffe deiner Wahl, mit der du geübt bist: Biss (1W8 Stichschaden; einmal pro Zug heilst du dich beim Treffer um deinen Übungsbonus, solange du höchstens halb so viele Trefferpunkte hast, wie du maximal haben kannst), Klauen (1W6 Hiebschaden; einmal pro Zug darfst du mit einem Klauenangriff einen zusätzlichen Klauenangriff als Teil derselben Aktion ausführen) oder Schwanz (1W8 Stichschaden, Reichweite 3 Meter; als Reaktion, wenn dich ein Wesen innerhalb von 3 Metern trifft, würfelst du 1W8 und erhöhst damit deine Rüstungsklasse gegen diesen Angriff).")],
        6: [f("Seele der Bestie", "Die natürlichen Waffen deiner Gestalt zählen als magisch. Nach jeder Rast wählst du eine Anpassung, die bis zur nächsten Rast gilt: Schwimmen (Schwimmbewegungsrate gleich deiner Bewegungsrate, Atmen unter Wasser), Klettern (Kletterbewegungsrate gleich deiner Bewegungsrate, auch an der Decke) oder Springen (stark vergrößerte Sprungweiten).")],
        10: [f("Ansteckende Wut", "Triffst du mit der natürlichen Waffe deiner Gestalt, muss das Ziel einen Weisheitsrettungswurf bestehen (SG 8 + Übungsbonus + Konstitutionsmodifikator). Bei einem Misserfolg erleidet es 2W12 psychischen Schaden oder muss als Reaktion einen Nahkampfangriff gegen ein von dir gewähltes Wesen in Reichweite ausführen. Du kannst das so oft nutzen wie dein Übungsbonus je lange Rast.")],
        14: [f("Ruf der Jagd", "Wenn du in Kampfrausch gerätst, kannst du bis zu so viele willige Wesen innerhalb von 9 Metern wählen, wie dein Konstitutionsmodifikator beträgt (mindestens 1). Du erhältst 5 temporäre Trefferpunkte für jedes gewählte Wesen, dich selbst eingeschlossen, und jedes gewählte Wesen richtet einmal pro Zug mit einem Treffer 1W6 zusätzlichen Schaden an, solange dein Kampfrausch läuft. Nutzbar so oft wie dein Übungsbonus je lange Rast.")],
    }, "Tasha's Cauldron of Everything");

  unterklasse("bard", "college-of-glamour", "Kolleg der Bezauberung",
    "Barden, die ihre Kunst aus dem Glanz der Feenwelt schöpfen – ihr Auftritt zieht Blicke an und lässt Zuhörer alles andere vergessen.",
    {
        3: [f("Mantel der Inspiration", "Als Bonusaktion verbrauchst du eine Anwendung Bardischer Inspiration. Bis zu so viele Wesen deiner Wahl innerhalb von 18 Metern, wie dein Charismamodifikator beträgt (mindestens 1), erhalten temporäre Trefferpunkte in Höhe des Doppelten deines Inspirationswürfels und dürfen sich als Reaktion bewegen, ohne Gelegenheitsangriffe auszulösen."),
            f("Verzaubernder Auftritt", "Nach einem Auftritt von mindestens 1 Minute können bis zu so viele Humanoide innerhalb von 18 Metern, die dich gesehen und gehört haben, wie dein Charismamodifikator beträgt (mindestens 1), einen Weisheitsrettungswurf ablegen; bei Misserfolg sind sie eine Stunde lang von dir bezaubert. Einmal pro kurzer oder langer Rast.")],
        6: [f("Mantel der Majestät", "Als Bonusaktion wirkst du Befehl, ohne einen Zauberplatz zu verbrauchen. Eine Minute lang kannst du den Zauber in jedem deiner Züge erneut als Bonusaktion wirken, ohne Platz. Bezauberte Wesen scheitern automatisch am Rettungswurf. Nach einer langen Rast wieder nutzbar.")],
        14: [f("Unerschütterliche Majestät", "Als Bonusaktion nimmst du eine Minute lang eine majestätische Gestalt an. Wer dich zum ersten Mal in einem Zug angreifen oder einen Zauber auf dich wirken will, muss zuerst einen Charismarettungswurf bestehen; scheitert er, kann er nicht angreifen oder zaubern und verliert seine Aktion. Nach einer kurzen oder langen Rast wieder nutzbar.")],
    }, "Xanathar's Guide to Everything");

  unterklasse("bard", "college-of-eloquence", "Kolleg der Beredsamkeit",
    "Barden, die Worte wie Waffen führen – Redner und Diplomaten, deren Überzeugungskraft Reiche bewegt.",
    {
        3: [f("Silberzunge", "Bei Proben auf Überzeugen und Täuschen darfst du jeden Wurf von 9 oder weniger auf dem W20 wie eine 10 behandeln."),
            f("Unfehlbare Inspiration", "Misslingt einem Wesen eine Probe oder ein Rettungswurf, obwohl es einen Inspirationswürfel von dir eingesetzt hat, geht der Würfel nicht verloren.")],
        6: [f("Universelle Sprache", "Als Aktion wählst du bis zu so viele Wesen innerhalb von 18 Metern, wie dein Charismamodifikator beträgt (mindestens 1): Eine Stunde lang verstehen sie dich in jeder Sprache, die du sprichst. Einmal pro langer Rast, oder erneut gegen einen Zauberplatz.")],
        14: [f("Ansteckende Inspiration", "Gelingt einem Wesen innerhalb von 18 Metern ein Wurf mit deinem Inspirationswürfel, kannst du als Reaktion sofort einen neuen Inspirationswürfel an ein anderes Wesen deiner Wahl in dieser Reichweite geben. So oft wie dein Charismamodifikator je lange Rast (mindestens einmal).")],
    }, "Tasha's Cauldron of Everything");

  unterklasse("cleric", "forge-domain", "Schmiededomäne",
    "Kleriker der Esse und des Handwerks, die ihre Götter in Rüstung, Klinge und Funkenflug verehren.",
    {
        1: [f("Bonusübungen der Schmiede", "Du wirst geübt mit schweren Rüstungen und mit Schmiedewerkzeug."),
            f("Segen der Schmiede", "Am Ende einer langen Rast kannst du einen nichtmagischen Gegenstand berühren, der eine Rüstung oder eine einfache oder Kriegswaffe ist. Bis zur nächsten langen Rast gibt eine Rüstung +1 auf die Rüstungsklasse, eine Waffe +1 auf Angriffs- und Schadenswürfe.")],
        2: [f("Kanalisieren: Segen des Handwerkers", "Du kannst in einer Stunde Ritual einen Gegenstand aus Metall im Wert von höchstens 100 GM erschaffen (etwa Werkzeug, Waffe oder Rüstung), mit Geschick, das sonst nur ein Handwerksmeister hätte. Er bleibt, bis du ihn zerstörst oder dieses Merkmal erneut nutzt.")],
        6: [f("Seele der Schmiede", "Du hast Resistenz gegen Feuerschaden. Trägst du schwere Rüstung, steigt deine Rüstungsklasse um 1.")],
        8: [f("Göttlicher Schlag der Schmiede", "Einmal pro Zug richtest du bei einem Waffentreffer 1W8 zusätzlichen Feuerschaden an; ab Stufe 14 sind es 2W8.")],
        17: [f("Heiliger Schmied", "Du bist immun gegen Feuerschaden. Trägst du schwere Rüstung, hast du Resistenz gegen nichtmagischen Wucht-, Stich- und Hiebschaden.")],
    }, "Xanathar's Guide to Everything");

  unterklasse("cleric", "grave-domain", "Grabdomäne",
    "Kleriker, die über die Grenze zwischen Leben und Tod wachen – sie bewahren das Leben und wehren Untote ab.",
    {
        1: [f("Kreis der Sterblichkeit", "Heilzauber, die du auf ein Wesen mit 0 Trefferpunkten wirkst, nutzen die höchstmöglichen Würfelwerte. Außerdem wirkst du Verschonung der Sterbenden als Bonusaktion und mit einer Reichweite von 9 Metern."),
            f("Auge des Grabes", "Als Aktion erkennst du bis zum Ende deines nächsten Zuges, wo sich innerhalb von 18 Metern Untote befinden, die nicht hinter vollständiger Deckung liegen. Du kannst das so oft nutzen wie dein Weisheitsmodifikator je lange Rast (mindestens einmal).")],
        2: [f("Kanalisieren: Weg zum Grab", "Als Aktion verfluchst du ein Wesen innerhalb von 9 Metern, das du sehen kannst, bis zum Ende deines nächsten Zuges. Der nächste Angriff, den du oder ein Verbündeter gegen das verfluchte Wesen trifft, behandelt es als verwundbar gegen den gesamten Schaden dieses Angriffs; danach endet der Fluch.")],
        6: [f("Wächter an der Schwelle", "Als Reaktion kannst du einen kritischen Treffer gegen ein Wesen innerhalb von 9 Metern, das du sehen kannst, in einen normalen Treffer verwandeln. So oft wie dein Weisheitsmodifikator je lange Rast (mindestens einmal).")],
        8: [f("Kraftvolles Zauberwirken der Gräber", "Du addierst deinen Weisheitsmodifikator zum Schaden deiner Kleriker-Zaubertricks.")],
        17: [f("Seelenhüter", "Stirbt ein Feind innerhalb von 18 Metern um dich, kannst du dich oder ein Wesen deiner Wahl in dieser Reichweite um so viele Trefferpunkte heilen, wie der Feind Trefferwürfel hatte. Einmal pro Zug.")],
    }, "Xanathar's Guide to Everything");

  unterklasse("cleric", "order-domain", "Ordnungsdomäne",
    "Kleriker des Gesetzes und der Pflicht, deren Wort Befehle erteilt, denen sich Verbündete willig fügen.",
    {
        1: [f("Bonusübung der Ordnung", "Du wirst geübt mit schweren Rüstungen. Außerdem wirst du geübt in Einschüchtern oder Überzeugen (nach Wahl)."),
            f("Stimme der Autorität", "Wirkst du einen Zauber mit einem Platz des 1. Grades oder höher auf einen Verbündeten (auch auf dich selbst), kann dieser unmittelbar danach als Reaktion einen Waffenangriff gegen ein von dir gewähltes Wesen ausführen, das du sehen kannst. Zielt der Zauber auf mehrere Verbündete, wählst du, wer angreift.")],
        2: [f("Kanalisieren: Gebot der Ordnung", "Als Aktion erfüllst du eine Zone der Ordnung: Jedes Wesen deiner Wahl innerhalb von 9 Metern, das dich sehen kann, muss einen Weisheitsrettungswurf bestehen oder ist bis zum Ende deines nächsten Zuges bezaubert. Bezauberte Wesen lassen außerdem fallen, was sie in den Händen halten.")],
        6: [f("Verkörperung des Gesetzes", "Wirkst du einen Verzauberungszauber mit einer Wirkzeit von 1 Aktion, kannst du ihn stattdessen als Bonusaktion wirken. So oft wie dein Weisheitsmodifikator je lange Rast (mindestens einmal).")],
        8: [f("Göttlicher Schlag der Ordnung", "Einmal pro Zug richtest du bei einem Waffentreffer 1W8 zusätzlichen psychischen Schaden an; ab Stufe 14 sind es 2W8.")],
        17: [f("Zorn der Ordnung", "Richtest du mit deinem Göttlichen Schlag Schaden an, kannst du das Ziel bis zum Beginn deines nächsten Zuges verfluchen. Fügt ein anderer Verbündeter dem verfluchten Wesen in dieser Zeit Schaden zu, erleidet es zusätzlich 2W8 psychischen Schaden, und der Fluch endet.")],
    }, "Tasha's Cauldron of Everything");

  unterklasse("druid", "circle-of-dreams", "Zirkel der Träume",
    "Druiden, die dem Hof des Sommers der Feenwelt verbunden sind – sie spenden Trost, heilen und gleiten auf verborgenen Pfaden.",
    {
        2: [f("Balsam des Sommerhofs", "Du hast einen Vorrat aus W6, so viele wie deine Druidenstufe; nach einer langen Rast ist er wieder voll. Als Bonusaktion wählst du ein Wesen innerhalb von 36 Metern, das du sehen kannst, und verbrauchst bis zu die Hälfte deiner Druidenstufe (aufgerundet) Würfel daraus: Es heilt sich um die Summe und erhält zusätzlich 1 temporären Trefferpunkt je verbrauchtem Würfel.")],
        6: [f("Herd aus Mondlicht und Schatten", "Bei einer kurzen oder langen Rast kannst du eine Kugel aus Energie mit 9 Metern Radius um dich legen. Darin gibt es einen Bonus von +5 auf Proben auf Heimlichkeit und Wahrnehmung, und weder Licht noch Geräusche dringen nach außen.")],
        10: [f("Verborgene Pfade", "Als Bonusaktion teleportierst du dich bis zu 18 Meter weit an einen freien Ort, den du sehen kannst. Alternativ teleportierst du als Aktion ein berührtes williges Wesen bis zu 9 Meter weit. So oft wie dein Weisheitsmodifikator je lange Rast (mindestens einmal).")],
        14: [f("Wanderer in Träumen", "Nach einer kurzen Rast kannst du Traum, Ausspähung oder Kreis der Teleportation wirken, ohne einen Platz oder Materialkomponenten zu brauchen; der Teleportationskreis führt zum Ort deiner letzten langen Rast. Danach musst du eine lange Rast beenden, bevor du es wieder tun kannst.")],
    }, "Xanathar's Guide to Everything");

  unterklasse("druid", "circle-of-wildfire", "Zirkel des Wildfeuers",
    "Druiden, die Feuer als Kraft von Zerstörung und Erneuerung ehren – sie rufen einen Feuergeist an ihre Seite und lassen aus der Asche Leben sprießen.",
    {
        2: [f("Zirkelzauber des Wildfeuers", "Deine Verbundenheit mit dem Feuer gibt dir zusätzliche Zauber, die immer vorbereitet sind und nicht gegen die Zahl deiner vorbereiteten Zauber zählen."),
            f("Wildfeuergeist rufen", "Als Aktion verbrauchst du eine Anwendung deiner Wilden Gestalt und rufst einen Wildfeuergeist in einen freien Raum innerhalb von 9 Metern. Er kämpft an deiner Seite, handelt in deinem Zug, gehorcht deinen Befehlen und flammt auf, wenn er erscheint: Wesen in 3 Metern müssen einen Geschicklichkeitsrettungswurf bestehen oder erleiden 2W6 Feuerschaden. Er bleibt eine Stunde oder bis er auf 0 Trefferpunkte fällt.")],
        6: [f("Verstärkte Bindung", "Deine Feuerzauber und Heilzauber richten 1W8 zusätzlichen Schaden an bzw. heilen um 1W8 mehr, wenn du oder dein Geist dabei im Wirkungsbereich bist. Außerdem darfst du Zauber so wirken, als gingen sie vom Raum deines Wildfeuergeistes aus.")],
        10: [f("Wundflamme", "Stirbt ein Wesen in 9 Metern um dich oder deinen Geist, erscheint an seiner Stelle eine Flamme. Wer sie berührt, heilt sich um 2W10 plus deinen Weisheitsmodifikator oder erleidet bei einem Feind dieselbe Menge Feuerschaden. Nutzbar so oft wie dein Weisheitsmodifikator je lange Rast.")],
        14: [f("Lodernde Wiederkehr", "Fällst du auf 0 Trefferpunkte, während dein Geist lebt, kann er auf 0 Trefferpunkte fallen, und du stehst mit der Hälfte deiner maximalen Trefferpunkte wieder auf. Danach erst nach einer langen Rast wieder.")],
    }, "Tasha's Cauldron of Everything");

  unterklasse("fighter", "samurai", "Samurai",
    "Kämpfer, die aus unbeugsamem Willen kämpfen – ihr Kampfgeist trägt sie durch Wunden, die andere fällen würden.",
    {
        3: [f("Bonusübung des Samurai", "Du wirst geübt in einer der Fertigkeiten Geschichte, Motiv erkennen, Auftreten oder Überzeugen (nach Wahl) oder lernst stattdessen eine Sprache deiner Wahl."),
            f("Samurai-Kampfgeist", "Als Bonusaktion hast du bis zum Ende des Zuges Vorteil auf alle Waffenangriffe und erhältst 5 temporäre Trefferpunkte (10 ab Stufe 10, 15 ab Stufe 15). Dreimal pro langer Rast.")],
        7: [f("Eleganter Höfling", "Du addierst deinen Weisheitsmodifikator zu Proben auf Überzeugen. Außerdem wirst du geübt in Weisheitsrettungswürfen – oder, falls du das schon bist, in Intelligenz- oder Charismarettungswürfen (nach Wahl).")],
        10: [f("Unermüdlicher Geist", "Würfelst du Initiative und hast keine Anwendung Kampfgeist mehr, erhältst du eine zurück.")],
        15: [f("Schneller Schlag", "Wenn du in deinem Zug die Aktion Angreifen ausführst, kannst du auf den Vorteil für einen der Angriffe verzichten und stattdessen einen zusätzlichen Waffenangriff gegen dasselbe Ziel ausführen. Einmal pro Zug.")],
        18: [f("Kraft vor dem Tod", "Fällst du auf 0 Trefferpunkte, ohne sofort zu sterben, kannst du als Reaktion verzögern, bewusstlos zu werden, und sofort einen zusätzlichen Zug ausführen. Erleidest du in diesem Zug Schaden, zählt er wie üblich als Fehlschlag bei den Todesrettungswürfen. Endet der Zug und du hast noch 0 Trefferpunkte, wirst du bewusstlos. Einmal pro langer Rast.")],
    }, "Xanathar's Guide to Everything");

  unterklasse("fighter", "cavalier", "Kavalier",
    "Berittene Kämpfer und Ritter, die ihre Feinde an sich binden und Verbündete mit Schild und Lanze decken.",
    {
        3: [f("Bonusübung des Kavaliers", "Du wirst geübt in einer der Fertigkeiten Mit Tieren umgehen, Geschichte, Motiv erkennen, Auftreten oder Überzeugen (nach Wahl) oder lernst stattdessen eine Sprache deiner Wahl."),
            f("Geborener Reiter", "Du hast Vorteil auf Rettungswürfe, um nicht von deinem Reittier zu fallen. Fällst du ab und der Sturz ist höchstens 3 Meter tief, landest du auf den Füßen, wenn du nicht kampfunfähig bist. Auf- und Absteigen kostet dich nur 1,5 Meter Bewegung statt der Hälfte."),
            f("Unerschütterliche Markierung", "Triffst du mit einem Nahkampfangriff, kannst du das Ziel bis zum Ende deines nächsten Zuges markieren. Ein markiertes Wesen hat Nachteil auf Angriffe gegen andere als dich. Verletzt es ein anderes Wesen, kannst du in deinem nächsten Zug als Bonusaktion einen Nahkampfangriff mit Vorteil gegen es ausführen; er richtet zusätzlich Schaden in Höhe deiner halben Kämpferstufe an. So oft wie dein Stärkemodifikator je lange Rast (mindestens einmal).")],
        7: [f("Schützendes Manöver", "Wirst du oder ein Verbündeter innerhalb von 1,5 Metern getroffen, kannst du als Reaktion 1W8 auf die Rüstungsklasse addieren, auch rückwirkend gegen diesen Angriff. Trifft er trotzdem, hat das Ziel Resistenz gegen den Schaden dieses Angriffs. So oft wie dein Konstitutionsmodifikator je lange Rast (mindestens einmal).")],
        10: [f("Die Linie halten", "Wesen in deiner Nahkampfreichweite provozieren einen Gelegenheitsangriff von dir, wenn sie sich bewegen – auch wenn sie den Rückzug nutzen. Triffst du mit einem Gelegenheitsangriff, sinkt die Bewegungsrate des Ziels für den Rest des Zuges auf 0.")],
        15: [f("Wilder Ansturm", "Bewegst du dich mindestens 3 Meter geradlinig auf ein Wesen zu und triffst es danach im selben Zug mit einem Nahkampfangriff, muss es einen Stärkerettungswurf bestehen (SG 8 + Übungsbonus + Stärkemodifikator) oder geht zu Boden. Einmal pro kurzer Rast je Ziel.")],
        18: [f("Wachsamer Verteidiger", "In jeder Kampfrunde hast du zusätzlich zu deiner Reaktion eine besondere Reaktion, die nur für Gelegenheitsangriffe gilt. Sie wird in jedem Zug einer anderen Kreatur neu verfügbar.")],
    }, "Xanathar's Guide to Everything");

  unterklasse("fighter", "psi-warrior", "Psi-Krieger",
    "Kämpfer, die psionische Energie als Schutzschild, Waffe und Sprungkraft nutzen.",
    {
        3: [f("Psionische Kraft", "Du hast psionische Energiewürfel in Höhe des Doppelten deines Übungsbonus: W6 auf Stufe 3, W8 ab Stufe 5, W10 ab Stufe 11, W12 ab Stufe 17. Eine kurze Rast gibt einen verbrauchten Würfel zurück, eine lange Rast alle. Damit nutzt du: Schützendes Feld (Reaktion: ein Wesen innerhalb von 9 Metern erleidet Schaden – er sinkt um Würfel + Intelligenzmodifikator), Psionischer Schlag (nach einem Waffentreffer: zusätzlicher Energieschaden Würfel + Intelligenzmodifikator, Ziel in 9 Metern) und Telekinetische Bewegung (Aktion: ein Objekt oder williges Wesen bis zu 9 Meter bewegen). Zusätzlich kannst du einen Würfel als Bonusaktion zurückerhalten (einmal pro kurzer Rast).")],
        7: [f("Telekinetischer Adept", "Psionischer Sprung: als Bonusaktion erhältst du bis zum Ende des Zuges eine Flugbewegungsrate in doppelter Höhe deiner Bewegungsrate (einmal pro kurzer oder langer Rast, oder gegen einen Energiewürfel). Telekinetischer Stoß: Beim Psionischen Schlag muss das Ziel einen Stärkerettungswurf bestehen oder geht zu Boden oder wird 3 Meter weit gestoßen.")],
        10: [f("Behüteter Geist", "Du hast Resistenz gegen psychischen Schaden. Beginnst du deinen Zug bezaubert oder verängstigt, kannst du einen Energiewürfel verbrauchen, um alle Effekte zu beenden, die dir diese Zustände geben.")],
        15: [f("Bollwerk der Kraft", "Als Bonusaktion verleihst du bis zu so vielen Wesen deiner Wahl innerhalb von 9 Metern (dich eingeschlossen), wie dein Intelligenzmodifikator beträgt (mindestens 1), eine Minute lang halbe Deckung. Einmal pro langer Rast, oder gegen einen Energiewürfel.")],
        18: [f("Telekinetischer Meister", "Du kannst Telekinese wirken, ohne Zauberplatz oder Komponenten, mit Intelligenz als Zauberattribut. Solange du dich darauf konzentrierst, kannst du in jedem Zug als Bonusaktion einen Waffenangriff ausführen. Einmal pro langer Rast, oder gegen einen Energiewürfel.")],
    }, "Tasha's Cauldron of Everything");

  unterklasse("monk", "way-of-the-drunken-master", "Weg des betrunkenen Meisters",
    "Mönche, die ihre Gegner mit torkelnden, scheinbar zufälligen Bewegungen narren – und gerade deshalb nie dort sind, wo der Schlag trifft.",
    {
        3: [f("Bonusübungen des betrunkenen Meisters", "Du wirst geübt in Auftreten und in Braukunstwerkzeug."),
            f("Betrunkene Technik", "Setzt du Schlaghagel ein, erhältst du zusätzlich die Aktion Rückzug, und deine Bewegungsrate steigt bis zum Ende des Zuges um 3 Meter.")],
        6: [f("Beschwipstes Schwanken", "Aufspringen: Aufstehen aus liegender Haltung kostet dich nur 1,5 Meter Bewegung. Angriff umlenken: Verfehlt dich ein Nahkampfangriff, kannst du als Reaktion einen Ki-Punkt ausgeben, damit er stattdessen ein anderes Wesen deiner Wahl innerhalb von 1,5 Metern trifft.")],
        11: [f("Glück des Trunkenen", "Hast du Nachteil auf eine Probe, einen Angriffswurf oder einen Rettungswurf, kannst du 2 Ki-Punkte ausgeben, um den Nachteil aufzuheben.")],
        17: [f("Berauschte Raserei", "Setzt du Schlaghagel ein, kannst du bis zu fünf statt zwei Angriffe ausführen. Jeder davon muss ein anderes Ziel haben – oder du verzichtest auf einzelne Angriffe.")],
    }, "Xanathar's Guide to Everything");

  unterklasse("monk", "way-of-mercy", "Weg der Gnade",
    "Mönche, die als maskierte Heiler und Totengräber zugleich wirken – dieselbe Hand lindert und straft.",
    {
        3: [f("Werkzeuge der Gnade", "Du wirst geübt in Motiv erkennen und Heilkunde sowie mit Kräuterkundeausrüstung. Außerdem erhältst du eine Maske für deinen Gnadenweg."),
            f("Hand der Heilung", "Als Aktion kannst du einen Ki-Punkt ausgeben und ein Wesen berühren: Es heilt sich um einen Wurf deines Kampfkunstwürfels plus Weisheitsmodifikator. Du kannst einen Angriff deines Schlaghagels dafür ersetzen, ohne den Ki-Punkt ein zweites Mal zu zahlen."),
            f("Hand des Schadens", "Triffst du mit einem unbewaffneten Schlag, kannst du einmal pro Zug einen Ki-Punkt ausgeben, um dem Ziel zusätzlich nekrotischen Schaden in Höhe eines Wurfes deines Kampfkunstwürfels plus Weisheitsmodifikator zuzufügen.")],
        6: [f("Heilende Hand des Arztes", "Die Hand der Heilung kann zusätzlich eine Krankheit oder einen der Zustände blind, taub, gelähmt, vergiftet oder betäubt beenden. Die Hand des Schadens vergiftet das Ziel bis zum Ende deines nächsten Zuges, falls es keinen Konstitutionsrettungswurf besteht.")],
        11: [f("Schlaghagel von Heilung und Schaden", "Setzt du Schlaghagel ein, kannst du jeden Schlag durch die Hand der Heilung ersetzen, ohne Ki auszugeben. Außerdem darfst du bei einem Angriff deines Schlaghagels die Hand des Schadens ohne Ki-Kosten nutzen. So oft wie dein Weisheitsmodifikator je lange Rast (mindestens einmal).")],
        17: [f("Hand der höchsten Gnade", "Als Aktion kannst du für 5 Ki-Punkte ein Wesen berühren, das nicht länger als 24 Stunden tot ist, und es mit 4W10 plus deinem Weisheitsmodifikator Trefferpunkten ins Leben zurückholen. Es verliert dabei auch die Zustände blind, taub, gelähmt, vergiftet und betäubt. Einmal pro langer Rast.")],
    }, "Tasha's Cauldron of Everything");

  unterklasse("paladin", "oath-of-conquest", "Eid der Eroberung",
    "Paladine, die Ordnung durch Furcht und Härte erzwingen – ein Eid der Unterwerfung, damit kein Chaos mehr siegt.",
    {
        3: [f("Kanalisieren: Erobernde Präsenz", "Als Aktion lässt du jedes Wesen deiner Wahl innerhalb von 9 Metern, das dich sehen kann, einen Weisheitsrettungswurf ablegen. Bei Misserfolg ist es eine Minute lang verängstigt; am Ende jedes seiner Züge darf es den Wurf wiederholen."),
            f("Kanalisieren: Gelenkter Schlag", "Nachdem du einen Angriffswurf gemacht hast, aber bevor feststeht, ob er trifft, kannst du +10 auf den Wurf addieren.")],
        7: [f("Aura der Eroberung", "Solange du nicht kampfunfähig bist, wirken Verängstigte in einem Umkreis von 3 Metern wie festgewurzelt: Ihre Bewegungsrate sinkt auf 0, und sie erleiden zu Beginn ihres Zuges psychischen Schaden in Höhe deiner halben Paladinstufe. Ab Stufe 18 beträgt der Umkreis 9 Meter.")],
        15: [f("Verächtliche Zurechtweisung", "Trifft dich ein Wesen mit einem Angriff, erleidet es psychischen Schaden in Höhe deines Charismamodifikators (mindestens 1), sofern du nicht kampfunfähig bist.")],
        20: [f("Unbesiegbarer Eroberer", "Als Aktion nimmst du eine Minute lang eine Gestalt an, die über allem steht: Du hast Resistenz gegen allen Schaden, kannst in jedem Zug mit der Aktion Angreifen einen weiteren Angriff ausführen, und deine Waffenangriffe treffen kritisch auf eine 19 oder 20. Einmal pro langer Rast.")],
    }, "Xanathar's Guide to Everything");

  unterklasse("paladin", "oath-of-redemption", "Eid der Erlösung",
    "Paladine, die an die Möglichkeit der Umkehr glauben – sie suchen den Frieden und stellen sich als Schild zwischen Täter und Opfer.",
    {
        3: [f("Kanalisieren: Botschafter des Friedens", "Als Bonusaktion erhältst du 10 Minuten lang +5 auf Proben auf Überzeugen."),
            f("Kanalisieren: Gewalttätige zurechtweisen", "Als Reaktion, wenn ein Wesen innerhalb von 9 Metern einem anderen Schaden zufügt, muss es einen Weisheitsrettungswurf bestehen. Bei Misserfolg erleidet es gleißenden Schaden in Höhe des zugefügten Schadens, bei Erfolg die Hälfte.")],
        7: [f("Aura des Wächters", "Erleidet ein Wesen innerhalb von 3 Metern Schaden, kannst du als Reaktion den Schaden stattdessen auf dich nehmen. Er wird dabei nicht durch Resistenz oder Immunität gesenkt. Ab Stufe 18 beträgt der Umkreis 9 Meter.")],
        15: [f("Schützender Geist", "Am Ende jedes deiner Züge heilst du 1W6 plus deine halbe Paladinstufe Trefferpunkte, wenn du höchstens die Hälfte deiner maximalen Trefferpunkte hast und nicht kampfunfähig bist.")],
        20: [f("Botschafter der Erlösung", "Du hast Resistenz gegen allen Schaden von anderen Wesen, und jedes Wesen, das dich mit einem Angriff trifft, erleidet gleißenden Schaden in Höhe der Hälfte des Schadens, den es dir zufügt. Die Wirkung endet, wenn du angreifst oder einen Zauber wirkst, der ein Wesen schädigt.")],
    }, "Xanathar's Guide to Everything");

  unterklasse("paladin", "oath-of-glory", "Eid des Ruhms",
    "Paladine, die nach Größe streben – Helden, die ihre Taten zu Legenden machen und Verbündete mit ihrem Glanz beflügeln.",
    {
        3: [f("Kanalisieren: Unvergleichlicher Athlet", "Als Bonusaktion hast du 10 Minuten lang Vorteil auf Proben auf Athletik und Akrobatik, deine Trag- und Hebekraft verdoppelt sich, und dein Weitsprung mit Anlauf wird um 3 Meter weiter."),
            f("Kanalisieren: Inspirierender Schlag", "Unmittelbar nachdem du Göttliches Niederstrecken eingesetzt hast, kannst du das ohne Aktion verwenden und temporäre Trefferpunkte in Höhe von 2W8 plus deiner Paladinstufe auf Wesen innerhalb von 9 Metern verteilen (dich eingeschlossen).")],
        7: [f("Aura der Behändigkeit", "Deine Bewegungsrate steigt um 3 Meter. Zu Beginn des Zuges eines Verbündeten innerhalb von 1,5 Metern steigt auch seine Bewegungsrate bis zum Ende dieses Zuges um 3 Meter. Ab Stufe 18 beträgt der Umkreis 3 Meter.")],
        15: [f("Glorreiche Verteidigung", "Wirst du oder ein Wesen innerhalb von 3 Metern von einem Angriff getroffen, kannst du als Reaktion deinen Charismamodifikator (mindestens +1) auf die Rüstungsklasse addieren. Verfehlt der Angriff dadurch, kannst du einen Waffenangriff gegen den Angreifer ausführen, falls er in Reichweite ist. So oft wie dein Charismamodifikator je lange Rast (mindestens einmal).")],
        20: [f("Lebende Legende", "Als Bonusaktion hüllst du dich eine Minute lang in eine legendäre Aura: Du hast Vorteil auf Charismaproben, einmal pro Zug darfst du einen verfehlten Waffenangriff in einen Treffer verwandeln, und misslingt dir ein Rettungswurf, kannst du ihn als Reaktion wiederholen (dann endet dieser Effekt). Einmal pro langer Rast.")],
    }, "Tasha's Cauldron of Everything");

  unterklasse("ranger", "gloom-stalker", "Düsterpirscher",
    "Waldläufer, die in der Dunkelheit zu Hause sind – Jäger der Tiefen, die zuschlagen, bevor der Feind den Kampf bemerkt.",
    {
        3: [f("Düsterpirscher-Magie", "Auf den Waldläuferstufen 3, 5, 9, 13 und 17 lernst du je einen Zusatzzauber, der nicht gegen die Zahl deiner bekannten Zauber zählt."),
            f("Schrecklicher Hinterhalt", "Du addierst deinen Weisheitsmodifikator zu Initiativewürfen. Im ersten Zug eines Kampfes steigt deine Bewegungsrate um 3 Meter, und führst du die Aktion Angreifen aus, kannst du einen zusätzlichen Waffenangriff ausführen, der bei einem Treffer 1W8 zusätzlichen Schaden der Waffenart anrichtet."),
            f("Schattensicht", "Du erhältst Dunkelsicht mit 18 Metern oder erweiterst vorhandene Dunkelsicht um 9 Meter. Außerdem bist du für Wesen, die dich nur mit Dunkelsicht wahrnehmen, unsichtbar, solange du dich in Dunkelheit befindest.")],
        7: [f("Eiserner Geist", "Du wirst geübt in Weisheitsrettungswürfen – oder, falls du das schon bist, in Intelligenz- oder Charismarettungswürfen (nach Wahl).")],
        11: [f("Salve des Pirschers", "Verfehlst du mit einem Waffenangriff, kannst du einmal pro Zug sofort einen weiteren Waffenangriff ausführen.")],
        15: [f("Schattenhaftes Ausweichen", "Greift dich ein Wesen an, das keinen Vorteil auf den Wurf hat, kannst du als Reaktion Nachteil auf diesen Angriffswurf erzwingen.")],
    }, "Xanathar's Guide to Everything");

  unterklasse("ranger", "fey-wanderer", "Feenwanderer",
    "Waldläufer, die ein Hauch der Feenwelt umgibt – Charme, Schrecken und Sprünge durch den Nebel gehören zu ihrem Handwerk.",
    {
        3: [f("Feenwanderer-Magie", "Auf den Waldläuferstufen 3, 5, 9, 13 und 17 lernst du je einen Zusatzzauber, der nicht gegen die Zahl deiner bekannten Zauber zählt."),
            f("Schreckliche Schläge", "Triffst du mit einem Waffenangriff, richtest du einmal pro Zug und Ziel 1W4 zusätzlichen psychischen Schaden an; ab Stufe 11 sind es 1W6."),
            f("Jenseitiger Glanz", "Du addierst deinen Weisheitsmodifikator (mindestens +1) auf deine Charismaproben. Außerdem wirst du geübt in Täuschen, Auftreten oder Überzeugen (nach Wahl).")],
        7: [f("Betörende Wendung", "Du hast Vorteil auf Rettungswürfe gegen die Zustände bezaubert und verängstigt. Besteht ein Wesen innerhalb von 36 Metern einen Rettungswurf gegen einen dieser Zustände, kannst du als Reaktion ein anderes Wesen innerhalb dieser Reichweite zu einem Weisheitsrettungswurf zwingen; bei Misserfolg ist es eine Minute lang bezaubert oder verängstigt.")],
        11: [f("Feenverstärkung", "Du lernst Feengeist beschwören, das nicht gegen die Zahl deiner bekannten Zauber zählt. Du kannst es ohne Materialkomponente wirken und einmal pro langer Rast ohne Zauberplatz. Beim Wirken darfst du festlegen, dass der Zauber keine Konzentration braucht; dann beträgt seine Wirkungsdauer 1 Minute.")],
        15: [f("Nebelhafter Wanderer", "Du kannst Nebelschritt wirken, ohne einen Zauberplatz zu brauchen, so oft wie dein Weisheitsmodifikator je lange Rast (mindestens einmal). Dabei kannst du ein williges Wesen deiner Wahl, das sich innerhalb von 1,5 Metern befindet, mit dir teleportieren; es landet in einem freien Raum innerhalb von 1,5 Metern um dein Ziel.")],
    }, "Tasha's Cauldron of Everything");

  unterklasse("rogue", "mastermind", "Strippenzieher",
    "Schurken, die Menschen lesen wie Bücher – Spione und Intriganten, die ihre Verbündeten und Gegner wie Figuren auf einem Brett ziehen.",
    {
        3: [f("Meister der Intrige", "Du wirst geübt mit Verkleidungsausrüstung, Fälscherausrüstung und einem Spiel deiner Wahl und lernst zwei Sprachen deiner Wahl. Hast du ein Wesen eine Minute lang sprechen hören, kannst du seinen Dialekt und seine Sprechweise nachahmen."),
            f("Meister der Taktik", "Du kannst die Aktion Helfen als Bonusaktion ausführen. Außerdem darfst du ein Wesen innerhalb von 9 Metern statt in Reichweite unterstützen, sofern es dich hören oder sehen kann.")],
        9: [f("Einfühlsamer Manipulator", "Hast du ein Wesen mindestens eine Minute lang beobachtet oder mit ihm gesprochen, erfährst du, ob es dir in zwei der folgenden Werte unter-, über- oder gleichgestellt ist: Intelligenz, Weisheit, Charisma oder Klassenstufen.")],
        13: [f("Fehlleitung", "Wirst du von einem Angriff anvisiert, während ein Wesen innerhalb von 1,5 Metern dir Deckung gibt, kannst du als Reaktion den Angriff stattdessen auf dieses Wesen lenken.")],
        17: [f("Seele der Täuschung", "Deine Gedanken können weder durch Telepathie noch auf andere Weise gelesen werden, wenn du es nicht zulässt. Du kannst falsche Gedanken zeigen: Eine Probe auf Täuschen gegen Motiv erkennen des Lesenden entscheidet. Magie, die feststellt, ob du die Wahrheit sagst, zeigt auf Wunsch immer an, dass du ehrlich bist, und magisch zur Wahrheit zwingen lässt du dich nicht.")],
    }, "Xanathar's Guide to Everything");

  unterklasse("rogue", "phantom", "Phantom",
    "Schurken, die dem Tod so nahe gekommen sind, dass die Toten ihnen Geheimnisse und Kräfte leihen.",
    {
        3: [f("Flüstern der Toten", "Nach jeder kurzen oder langen Rast erhältst du eine Fertigkeits- oder Werkzeugübung deiner Wahl, die bis zur nächsten Rast anhält."),
            f("Klagen aus dem Grab", "Direkt nachdem du in deinem Zug Hinterhältigen Angriff-Schaden angerichtet hast, kannst du ein zweites Wesen innerhalb von 9 Metern um das erste wählen: Es erleidet nekrotischen Schaden in Höhe der Hälfte deiner Hinterhältiger-Angriff-Würfel (abgerundet). So oft wie dein Übungsbonus je lange Rast.")],
        9: [f("Zeichen der Verstorbenen", "Stirbt ein Wesen innerhalb von 9 Metern um dich, kannst du als Reaktion eine Seelenmünze in deiner Hand erschaffen (höchstens so viele, wie dein Übungsbonus beträgt). Solange du eine hältst, hast du Vorteil auf Todes- und Konstitutionsrettungswürfe. Du kannst eine als Aktion zerstören, um dem Geist eine Frage zu stellen, oder als Teil der Klagen aus dem Grab, ohne dass diese einen Einsatz verbrauchen.")],
        13: [f("Geisterschritt", "Als Bonusaktion nimmst du 10 Minuten lang eine geisterhafte Gestalt an: Du hast eine Flugbewegungsrate von 3 Metern und kannst schweben, Angriffe gegen dich haben Nachteil, und du kannst dich durch Wesen und Gegenstände bewegen, als wären sie schwieriges Gelände; beendest du deinen Zug in einem Gegenstand, erleidest du 1W10 Energieschaden. Einmal pro langer Rast, oder indem du eine Seelenmünze zerstörst.")],
        17: [f("Freund des Todes", "Der Schaden deiner Klagen aus dem Grab entspricht jetzt allen Hinterhältiger-Angriff-Würfeln statt der Hälfte. Nach jeder langen Rast erhältst du eine Seelenmünze, falls du keine hast.")],
    }, "Tasha's Cauldron of Everything");

  unterklasse("sorcerer", "divine-soul", "Göttliche Seele",
    "Zauberer, in deren Adern göttliches Blut fließt – sie wirken auch die Heilzauber der Kleriker und tragen den Segen ihrer Herkunft sichtbar.",
    {
        1: [f("Göttliche Magie", "Deine Zauberliste umfasst zusätzlich alle Zauber der Kleriker. Du wählst außerdem eine Gesinnungsaffinität – gut, böse, rechtschaffen, chaotisch oder neutral – und lernst dazu einen Zauber: Gut: Wunden heilen, Böse: Wunden verursachen, Rechtschaffen: Segnen, Chaotisch: Verderben, Neutral: Schutz vor Gut und Böse. Der Zauber zählt nicht gegen die Zahl deiner bekannten Zauber."),
            f("Von den Göttern begünstigt", "Misslingt dir ein Rettungswurf oder ein Angriffswurf, kannst du 2W4 auf das Ergebnis addieren und so das Ergebnis vielleicht retten. Einmal pro kurzer oder langer Rast.")],
        6: [f("Gestärkte Heilung", "Würfelst du für einen Zauber, den du oder ein Verbündeter innerhalb von 1,5 Metern wirkt, Würfel für Heilung, kannst du 1 Zauberpunkt ausgeben, um beliebig viele dieser Würfel einmal zu wiederholen. Einmal pro Zug.")],
        14: [f("Jenseitige Flügel", "Als Bonusaktion lässt du dir Flügel wachsen, die deiner Affinität entsprechen (gefiederte Engelsflügel bei guter, Fledermausflügel bei böser usw.). Sie geben dir eine Flugbewegungsrate von 9 Metern, bis du sie entlässt oder kampfunfähig wirst.")],
        18: [f("Überirdische Erholung", "Hast du zu Beginn deines Zuges höchstens die Hälfte deiner maximalen Trefferpunkte, kannst du als Bonusaktion Trefferpunkte in Höhe der Hälfte deines Maximums zurückerhalten. Einmal pro langer Rast.")],
    }, "Xanathar's Guide to Everything");

  unterklasse("sorcerer", "shadow-magic", "Schattenmagie",
    "Zauberer, die das Schattenreich in sich tragen – die Dunkelheit gehorcht ihnen, und sie lassen sich vom Tod nicht gleich fällen.",
    {
        1: [f("Augen der Dunkelheit", "Du erhältst Dunkelsicht mit einer Reichweite von 36 Metern. Ab Stufe 3 lernst du Dunkelheit; du kannst ihn wirken, indem du 2 Zauberpunkte ausgibst, und kannst dann durch deine eigene Dunkelheit sehen."),
            f("Kraft des Grabes", "Fällst du durch Schaden auf 0 Trefferpunkte, kannst du einen Charismarettungswurf (SG 5 + erlittener Schaden) ablegen. Gelingt er, hast du stattdessen 1 Trefferpunkt – außer bei Strahlenschaden oder einem kritischen Treffer. Einmal pro langer Rast.")],
        6: [f("Unglückshund", "Als Bonusaktion gibst du 3 Zauberpunkte aus und rufst einen geisterhaften Hund, der ein Wesen innerhalb von 36 Metern, das du sehen kannst, jagt. Solange der Hund höchstens 1,5 Meter vom Ziel entfernt ist, hat das Ziel Nachteil auf Rettungswürfe gegen deine Zauber. Der Hund hat die Werte eines Schreckenswolfs und bleibt bis zu 5 Minuten.")],
        14: [f("Schattenpfad", "Befindest du dich in dämmrigem Licht oder Dunkelheit, kannst du dich als Bonusaktion bis zu 36 Meter weit zu einem freien Ort teleportieren, den du sehen kannst und der ebenfalls in dämmrigem Licht oder Dunkelheit liegt.")],
        18: [f("Schattengestalt", "Als Bonusaktion gibst du 6 Zauberpunkte aus und wirst eine Minute lang zum Schatten: Du hast Resistenz gegen allen Schaden außer Energie- und gleißendem Schaden und kannst dich durch Wesen und Gegenstände bewegen, als wären sie schwieriges Gelände. Wirst du in einem festen Gegenstand beendet, erleidest du 1W10 Energieschaden.")],
    }, "Xanathar's Guide to Everything");

  unterklasse("sorcerer", "aberrant-mind", "Aberranter Geist",
    "Zauberer, deren Gedanken von etwas Fremdem berührt wurden – Psionik, Telepathie und eine Seele, die dem Wahnsinn standhält.",
    {
        1: [f("Psionische Zauber", "Auf den Zaubererstufen 1, 3, 5, 7 und 9 lernst du Zusatzzauber, die nicht gegen die Zahl deiner bekannten Zauber zählen: Arme Hadars, Dissonantes Flüstern und Gedankensplitter (1); Gefühle besänftigen und Gedanken wahrnehmen (3); Hunger von Hadar und Verständigung (5); Schwarze Tentakel und Aberration beschwören (7); Telepathische Bindung und Telekinese (9). Du kannst jeden von ihnen später gegen einen anderen Zauber austauschen."),
            f("Telepathische Rede", "Als Bonusaktion stellst du eine telepathische Verbindung zu einem Wesen innerhalb von 9 Metern her, das du sehen kannst. Ihr könnt miteinander sprechen, solange ihr nicht weiter voneinander entfernt seid als 1,5 Kilometer je Punkt deines Charismamodifikators (mindestens 1,5 Kilometer), und das so viele Minuten, wie du Zaubererstufen hast.")],
        6: [f("Psionische Zauberkunst", "Wenn du einen deiner psionischen Zauber wirkst, kannst du ihn mit Zauberpunkten in Höhe des Zaubergrads statt mit einem Zauberplatz wirken, und du brauchst dafür weder verbale noch somatische Komponenten."),
            f("Psychische Abwehr", "Du hast Resistenz gegen psychischen Schaden und Vorteil auf Rettungswürfe gegen die Zustände bezaubert und verängstigt.")],
        14: [f("Offenbarung im Fleisch", "Als Bonusaktion kannst du dich 10 Minuten lang verwandeln, indem du einen oder mehrere Zauberpunkte ausgibst. Je Punkt erhältst du eine dieser Wirkungen: Unsichtbares erkennen innerhalb von 18 Metern, eine Flugbewegungsrate von 12 Metern mit Schweben, eine Schwimmbewegungsrate von 12 Metern mit Atmen unter Wasser oder die Fähigkeit, dich durch Spalten von nur 2,5 Zentimetern Breite zu zwängen.")],
        18: [f("Verzerrende Implosion", "Als Aktion teleportierst du dich bis zu 36 Meter weit an einen freien Ort, den du sehen kannst. Beim Verschwinden zieht ein Sog Wesen in 9 Metern um deinen Ausgangspunkt an: Sie machen einen Stärkerettungswurf, erleiden bei Misserfolg 3W10 Energieschaden und werden zum Ausgangspunkt gezogen. Einmal pro langer Rast, oder gegen 5 Zauberpunkte.")],
    }, "Tasha's Cauldron of Everything");

  unterklasse("sorcerer", "clockwork-soul", "Uhrwerkseele",
    "Zauberer, deren Magie aus der kosmischen Ordnung stammt – Gesetz gegen Chaos, Gleichgewicht gegen Zufall.",
    {
        1: [f("Uhrwerkmagie", "Auf den Zaubererstufen 1, 3, 5, 7 und 9 lernst du Zusatzzauber, die nicht gegen die Zahl deiner bekannten Zauber zählen: Alarm und Schutz vor Gut und Böse (1); Beistand und Schwache Genesung (3); Magie bannen und Schutz vor Energie (5); Bewegungsfreiheit und Konstrukt beschwören (7); Vollständige Genesung und Energiewand (9)."),
            f("Gleichgewicht wiederherstellen", "Wenn ein Wesen innerhalb von 18 Metern, das du sehen kannst, einen W20 mit Vorteil oder Nachteil würfeln will, kannst du als Reaktion den Vorteil oder Nachteil aufheben. So oft wie dein Übungsbonus je lange Rast.")],
        6: [f("Bollwerk des Gesetzes", "Als Aktion gibst du 1 bis 5 Zauberpunkte aus und umgibst ein Wesen (auch dich) mit einem Schutz: Er besteht aus so vielen W8, wie du Zauberpunkte ausgegeben hast. Erleidet das Wesen Schaden, kann es die Würfel einsetzen und den Schaden um die Summe senken. Der Schutz hält bis zu einer langen Rast oder bis du das Merkmal erneut nutzt.")],
        14: [f("Trance der Ordnung", "Als Bonusaktion verfällst du eine Minute lang in eine Trance: Angriffswürfe, Proben und Rettungswürfe von dir zählen mit einem W20-Ergebnis unter 10 wie eine 10, und Angriffe gegen dich können keinen Vorteil haben. Einmal pro langer Rast, oder gegen 5 Zauberpunkte.")],
        18: [f("Uhrwerksparade", "Als Aktion rufst du Geister der Ordnung in einen Würfel mit 9 Metern Kantenlänge: Sie heilen bis zu 100 Trefferpunkte unter Wesen deiner Wahl, reparieren beschädigte Gegenstände und beenden Zauber des 6. Grades oder niedriger auf Wesen und Gegenständen darin. Einmal pro langer Rast, oder gegen 7 Zauberpunkte.")],
    }, "Tasha's Cauldron of Everything");

  unterklasse("warlock", "the-celestial", "Der Himmlische",
    "Hexenmeister mit einem Patron aus den Höhen – ein Engel oder Einhorn, dessen Licht heilt und Feinde verbrennt.",
    {
        1: [f("Bonus-Zaubertricks des Himmlischen", "Du lernst die Zaubertricks Licht und Heilige Flamme, die nicht gegen die Zahl deiner bekannten Zaubertricks zählen."),
            f("Heilendes Licht", "Du hast einen Vorrat aus W6, so viele wie deine Hexenmeisterstufe plus 1; er füllt sich nach einer langen Rast. Als Bonusaktion wählst du ein Wesen innerhalb von 18 Metern, das du sehen kannst, und verbrauchst bis zu so viele Würfel, wie dein Charismamodifikator beträgt (mindestens 1): Es heilt sich um die Summe.")],
        6: [f("Strahlende Seele", "Du hast Resistenz gegen gleißenden Schaden. Wirkst du einen Zauber, der gleißenden oder Feuerschaden verursacht, addierst du deinen Charismamodifikator zu einem Schadenswurf des Zaubers.")],
        10: [f("Himmlische Zähigkeit", "Nach einer kurzen oder langen Rast erhältst du temporäre Trefferpunkte in Höhe deiner Hexenmeisterstufe plus deines Charismamodifikators. Bis zu fünf Wesen deiner Wahl, die mit dir rasten, erhalten temporäre Trefferpunkte in Höhe der halben Hexenmeisterstufe plus deines Charismamodifikators.")],
        14: [f("Sengende Vergeltung", "Wenn du einen Todesrettungswurf ablegen müsstest, kannst du stattdessen mit der Hälfte deiner maximalen Trefferpunkte aufstehen. Alle Feinde in 9 Metern erleiden 2W8 plus deinen Charismamodifikator gleißenden Schaden und sind bis zum Ende des Zuges geblendet. Einmal pro langer Rast.")],
    }, "Xanathar's Guide to Everything");

  unterklasse("warlock", "the-hexblade", "Die Hexenklinge",
    "Hexenmeister mit einem Pakt an eine bewusste Waffe aus dem Schattenreich – Kämpfer, die ihre Feinde verfluchen und mit der Klinge töten.",
    {
        1: [f("Fluch der Hexenklinge", "Als Bonusaktion verfluchst du ein Wesen innerhalb von 9 Metern, das du sehen kannst, für eine Minute: Du addierst deinen Übungsbonus zu Schadenswürfen gegen es, deine Angriffe treffen es kritisch auf eine 19 oder 20, und stirbt es, heilst du dich um deine Hexenmeisterstufe plus Charismamodifikator. Einmal pro kurzer oder langer Rast."),
            f("Hexenkrieger", "Du wirst geübt mit mittleren Rüstungen, Schilden und Kriegswaffen. Nach jeder langen Rast kannst du eine Waffe berühren, mit der du geübt bist und die nicht zweihändig ist: Bis zur nächsten langen Rast nimmst du für Angriffs- und Schadenswürfe mit ihr deinen Charismamodifikator. Das gilt auch für deine Paktwaffe.")],
        6: [f("Verfluchter Schemen", "Erschlägst du einen Humanoiden, kannst du seinen Geist als Schemen erheben. Er dient dir bis zum Ende deiner nächsten langen Rast, hat temporäre Trefferpunkte in Höhe der halben Hexenmeisterstufe und einen Angriffsbonus in Höhe deines Charismamodifikators. Einmal pro langer Rast.")],
        10: [f("Rüstung der Verwünschungen", "Trifft ein von dir verfluchtes Wesen dich mit einem Angriff, würfelst du einen W6: Bei einer 4 oder mehr verfehlt der Angriff stattdessen.")],
        14: [f("Meister der Verwünschungen", "Stirbt ein von dir verfluchtes Wesen, kannst du den Fluch auf ein anderes Wesen innerhalb von 9 Metern übertragen, ohne eine Anwendung zu verbrauchen. Du erhältst die Heilung des Fluchs dann nicht.")],
    }, "Xanathar's Guide to Everything");

  unterklasse("warlock", "the-fathomless", "Der Abgrundtiefe",
    "Hexenmeister mit einem Patron aus der Tiefsee – Tentakel, Strömung und Druck gehorchen ihnen.",
    {
        1: [f("Tentakel der Tiefe", "Als Bonusaktion beschwörst du eine Minute lang ein geisterhaftes Tentakel an einem Punkt innerhalb von 18 Metern. Beim Beschwören und als Bonusaktion in späteren Zügen kannst du mit ihm einen Nahkampf-Zauberangriff gegen ein Wesen innerhalb von 3 Metern um das Tentakel ausführen: 1W8 Kälteschaden, und die Bewegungsrate des Ziels sinkt bis zum Beginn deines nächsten Zuges um 3 Meter. Als Bonusaktion kannst du das Tentakel 9 Meter weit bewegen. So oft wie dein Übungsbonus je lange Rast."),
            f("Geschenk des Meeres", "Du erhältst eine Schwimmbewegungsrate von 12 Metern und kannst unter Wasser atmen.")],
        6: [f("Ozeanische Seele", "Du hast Resistenz gegen Kälteschaden. Bist du vollständig unter Wasser, kannst du telepathisch mit jedem Wesen innerhalb von 36 Metern sprechen, das eine Sprache beherrscht."),
            f("Schützende Umschlingung", "Erleidest du oder ein Wesen, das du sehen kannst und das höchstens 3 Meter von deinem Tentakel entfernt ist, Schaden, kannst du als Reaktion diesen Schaden um 1W8 senken (2W8 ab Stufe 10).")],
        10: [f("Greifende Tentakel", "Du lernst Schwarze Tentakel, das nicht gegen die Zahl deiner bekannten Zauber zählt. Du kannst es einmal pro langer Rast ohne Zauberplatz wirken. Beim Wirken erhältst du temporäre Trefferpunkte in Höhe deiner Hexenmeisterstufe, und du darfst festlegen, dass der Zauber keine Konzentration braucht; dann beträgt seine Wirkungsdauer 1 Minute.")],
        14: [f("Abgründiger Sturz", "Als Aktion teleportierst du dich und bis zu so viele willige Wesen innerhalb von 9 Metern, wie dein Charismamodifikator beträgt (mindestens 1), an einen Ort, den du in den letzten 24 Stunden gesehen hast und der höchstens 1,5 Kilometer entfernt an oder in einem Gewässer liegt. Einmal pro kurzer oder langer Rast.")],
    }, "Tasha's Cauldron of Everything");

  unterklasse("wizard", "war-magic", "Kriegsmagie",
    "Magier, die Verteidigung und Angriff in einer Kunst vereinen – Kampfmagier, die auf dem Schlachtfeld ebenso bestehen wie in der Bibliothek.",
    {
        2: [f("Arkane Ablenkung", "Wirst du von einem Angriff getroffen oder misslingt dir ein Rettungswurf, kannst du als Reaktion +2 auf die Rüstungsklasse gegen diesen Angriff oder +4 auf diesen Rettungswurf erhalten. Danach kannst du bis zum Ende deines nächsten Zuges nur Zaubertricks wirken."),
            f("Taktischer Scharfsinn", "Du addierst deinen Intelligenzmodifikator zu deinen Initiativewürfen.")],
        6: [f("Kraftschub", "Du kannst bis zu so viele Kraftschübe speichern, wie dein Intelligenzmodifikator beträgt (mindestens 1). Nach jeder langen Rast fällt ihre Zahl auf 1 zurück. Beendest du erfolgreich einen Zauber mit Magie bannen oder Gegenzauber, erhältst du einen weiteren, und beendest du eine kurze Rast ohne Kraftschub, erhältst du einen. Einmal pro Zug kannst du einen ausgeben, wenn du einem Wesen oder Gegenstand mit einem Magierzauber Schaden zufügst: Das Ziel erleidet zusätzlich Energieschaden in Höhe der halben Magierstufe.")],
        10: [f("Beständige Magie", "Solange du dich auf einen Zauber konzentrierst, erhältst du +2 auf deine Rüstungsklasse und auf alle Rettungswürfe.")],
        14: [f("Ablenkender Schleier", "Nutzt du Arkane Ablenkung, können Kraftlinien bis zu drei Wesen deiner Wahl innerhalb von 18 Metern treffen: Jedes erleidet Energieschaden in Höhe der halben Magierstufe.")],
    }, "Xanathar's Guide to Everything");

  // ===================================================================
  // Artifizier (Tasha)
  // ===================================================================
  if (!findClass("artificer")) {
    const asi = f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.");
    D.classes.push({
      slug: "artificer", name: "Artifizier",
      description: "Erfinder und Tüftler, die Magie in Gegenstände weben – sie schmieden Wunder aus Werkzeug, Draht und arkaner Formel.",
      hitDie: 8, primaryAbility: "intelligence", spellcastingAbility: "intelligence",
      savingThrowProficiencies: ["constitution", "intelligence"], spellcasting: true,
      subclassLevel: 3,
      skillChoices: { count: 2, from: ["arcana", "history", "investigation", "medicine", "nature", "perception", "sleightOfHand"] },
      featuresByLevel: {
      1: [f("Magische Bastelei", "Du berührst einen winzigen nichtmagischen Gegenstand und gibst ihm eine der folgenden Eigenschaften: Er strahlt Licht aus (Radius 1,5 Meter), gibt eine aufgezeichnete Nachricht von bis zu 6 Sekunden wieder, sobald er berührt wird, sendet ständig einen Geruch oder ein nichtverbales Geräusch aus oder zeigt ein statisches Bild. Die Eigenschaft hält, bis du sie beendest. Du kannst so oft damit tüfteln wie dein Intelligenzmodifikator je lange Rast (mindestens einmal)."),
          f("Zauberwirken", "Du hast gelernt, Magie durch Werkzeug und Gegenstände zu lenken. Intelligenz ist dein Zauberattribut. Als Zauberfokus dienen Diebeswerkzeug oder Handwerkszeug, mit dem du geübt bist. Du bereitest nach einer langen Rast so viele Zauber aus der Artifizier-Liste vor, wie dein Intelligenzmodifikator plus deine halbe Artifizierstufe (abgerundet, mindestens 1) beträgt, und kannst Zauber als Ritual wirken, wenn sie das Merkmal Ritual tragen.")],
      2: [f("Gegenstände infundieren", "Du kennst vier Infusionen aus der Liste der Artifizier-Infusionen (sechs ab Stufe 6, acht ab Stufe 10, zehn ab Stufe 14) und kannst nach einer langen Rast bis zu zwei Gegenstände infundieren (drei ab Stufe 6, vier ab Stufe 10, fünf ab Stufe 14). Die Infusion verleiht dem berührten nichtmagischen Gegenstand eine magische Wirkung, die endet, wenn du sie ersetzt, der Gegenstand zerstört wird oder du stirbst. Jeder Gegenstand trägt höchstens eine Infusion.")],
      3: [f("Das richtige Werkzeug", "Mit Diebeswerkzeug oder Handwerkszeug kannst du in einer Stunde (auch während einer Rast) ein Set Handwerkszeug herstellen, das so lange hält, bis du dieses Merkmal erneut nutzt.")],
      6: [f("Werkzeugexpertise", "Dein Übungsbonus verdoppelt sich bei jeder Probe, bei der du ein Werkzeug benutzt, mit dem du geübt bist.")],
      7: [f("Geistesblitz", "Machst du eine Probe oder einen Rettungswurf, oder siehst du, dass ein Wesen innerhalb von 9 Metern das tut, kannst du als Reaktion deinen Intelligenzmodifikator auf das Ergebnis addieren. So oft wie dein Intelligenzmodifikator je lange Rast (mindestens einmal).")],
      10: [f("Meister magischer Gegenstände", "Du kannst auf bis zu vier magische Gegenstände gleichzeitig eingestimmt sein. Das Herstellen gewöhnlicher und ungewöhnlicher magischer Gegenstände dauert für dich nur ein Viertel der Zeit und kostet nur die Hälfte des Goldes.")],
      11: [f("Zauberspeichernder Gegenstand", "Nach einer langen Rast kannst du einen Zauber des 1. oder 2. Grades aus der Artifizier-Liste in einen Gegenstand speichern, der eine einfache Waffe oder ein Zauberfokus ist und dessen Wirkzeit 1 Aktion beträgt. Wer ihn hält, kann den Zauber so oft wirken, wie das Doppelte deines Intelligenzmodifikators beträgt (mindestens 2) – mit deinem Zauberattribut.")],
      14: [f("Experte für magische Gegenstände", "Du kannst auf bis zu fünf magische Gegenstände gleichzeitig eingestimmt sein. Du ignorierst alle Klassen-, Rassen-, Zauber- und Stufenvoraussetzungen für das Einstimmen oder Benutzen eines magischen Gegenstands.")],
      18: [f("Meister der magischen Gegenstände", "Du kannst auf bis zu sechs magische Gegenstände gleichzeitig eingestimmt sein.")],
      20: [f("Seele der Kunstfertigkeit", "Du erhältst +1 auf alle Rettungswürfe für jeden magischen Gegenstand, auf den du eingestimmt bist. Außerdem kannst du als Reaktion, wenn du auf 0 Trefferpunkte fällst und nicht sofort stirbst, eine deiner Infusionen beenden und stattdessen 1 Trefferpunkt behalten.")],
        4: [asi], 8: [asi], 12: [asi], 16: [asi], 19: [asi],
      },
      subclasses: [],
      id: "artificer", isHomebrew: false, source: "Tasha's Cauldron of Everything",
    });
    unterklasse("artificer", "alchemist", "Alchemist",
      "Artifizier, die Tränke und Tinkturen brauen – ihre Elixiere heilen, beflügeln und verwandeln.",
      {
          3: [f("Werkzeugübung des Alchemisten", "Du wirst geübt mit Alchemistenausrüstung. Hast du sie schon, wählst du ein anderes Handwerkszeug."),
              f("Experimentelles Elixier", "Nach jeder langen Rast kannst du in einem leeren Fläschchen ein Elixier mit zufälliger Wirkung herstellen (zwei Elixiere ab Stufe 6, drei ab Stufe 15): Heilung (2W4 plus Intelligenzmodifikator Trefferpunkte), Behändigkeit (+3 Meter Bewegungsrate, 1 Stunde), Zähigkeit (+1 auf die Rüstungsklasse, 10 Minuten), Kühnheit (1W4 auf Angriffs- und Rettungswürfe, 1 Minute), Flug (Flugbewegungsrate 3 Meter, 10 Minuten) oder Verwandlung (Wirkung von Selbstverwandlung, 10 Minuten). Zusätzlich kannst du als Aktion einen Zauberplatz ausgeben, um ein weiteres Elixier herzustellen; dessen Wirkung wählst du dann selbst.")],
          5: [f("Alchemistischer Kenner", "Wirkst du einen Zauber mit Alchemistenausrüstung als Fokus, der Säure-, Feuer-, Gift- oder nekrotischen Schaden verursacht oder Trefferpunkte zurückgibt, addierst du deinen Intelligenzmodifikator (mindestens +1) zu einem Wurf dieses Zaubers.")],
          9: [f("Wiederherstellende Reagenzien", "Wer ein Experimentelles Elixier trinkt, erhält temporäre Trefferpunkte in Höhe von 2W6 plus deinem Intelligenzmodifikator (mindestens 1). Außerdem kannst du Schwache Genesung ohne Zauberplatz wirken, so oft wie dein Intelligenzmodifikator je lange Rast (mindestens einmal).")],
          15: [f("Chemische Meisterschaft", "Du hast Resistenz gegen Säure- und Giftschaden und bist immun gegen den Zustand vergiftet. Zusätzlich kannst du Vollständige Genesung und Heilung ohne Zauberplatz wirken – je einmal pro langer Rast, ohne Materialkomponenten.")],
      }, "Tasha's Cauldron of Everything");

    unterklasse("artificer", "armorer", "Rüstungsmeister",
      "Artifizier, die ihre Rüstung zu einer lebendigen Waffe ausbauen – Panzer als zweite Haut, mit Handschuhen aus Donner oder Blitz.",
      {
          3: [f("Werkzeug des Handwerks", "Du wirst geübt mit schwerer Rüstung und mit Schmiedewerkzeug. Hast du Letzteres schon, wählst du ein anderes Handwerkszeug."),
              f("Arkane Rüstung", "Als Aktion verwandelst du eine Rüstung, die du trägst, in arkane Rüstung. Sie verliert Stärkevoraussetzungen, kann nicht gegen deinen Willen entfernt werden, passt sich deinem Körper an und ersetzt fehlende Gliedmaßen. Du kannst sie in einer Aktion wieder abnehmen oder anlegen. Sie wirkt als Zauberfokus."),
              f("Rüstungsmodell", "Nach jeder kurzen oder langen Rast wählst du ein Modell für deine Rüstung. Wächter: Donnerhandschuhe (Waffen, 1W8 Schallschaden; das erste Ziel, das du triffst, hat Nachteil auf Angriffe gegen andere als dich) und ein Schutzfeld (als Bonusaktion temporäre Trefferpunkte in Höhe deiner Artifizierstufe, so oft wie dein Übungsbonus je lange Rast). Infiltrator: Blitzwerfer (Fernkampf, 1W6 Blitzschaden, 27/90 Meter; einmal pro Zug +1W6 beim Treffer), +1,5 Meter Bewegungsrate und Vorteil auf Heimlichkeit.")],
          5: [f("Zusätzlicher Angriff", "Du kannst zweimal angreifen, statt einmal, wenn du die Aktion Angreifen ausführst.")],
          9: [f("Rüstungsmodifikationen", "Du lernst, Rüstung zu veredeln: Brustplatte, Stiefel, Helm und die Waffe der Rüstung zählen für die Infusionen als eigene Gegenstände. Die Zahl deiner Infusionen steigt um zwei, aber nur für sie.")],
          15: [f("Vollendete Rüstung", "Deine Rüstung erhält ein weiteres Merkmal je nach Modell. Wächter: Als Reaktion auf einen Treffer gegen dich zieht deine Rüstung den Angreifer (höchstens Größe riesig) bis zu 9 Meter zu dir heran, falls er einen Stärkerettungswurf nicht besteht. Infiltrator: Wer vom Blitzwerfer getroffen wurde, leuchtet bis zum Beginn deines nächsten Zuges und erleidet vom nächsten Angriff eines Verbündeten 1W6 zusätzlichen Blitzschaden.")],
      }, "Tasha's Cauldron of Everything");

    unterklasse("artificer", "artillerist", "Artillerist",
      "Artifizier, die arkane Geschütze bauen – Flammenwerfer, Kraftkanonen und schützende Türme.",
      {
          3: [f("Werkzeugübung des Artilleristen", "Du wirst geübt mit Holzschnitzerwerkzeug. Hast du es schon, wählst du ein anderes Handwerkszeug."),
              f("Arkanes Geschütz", "Als Aktion erschaffst du in einem freien Raum innerhalb von 1,5 Metern ein kleines oder winziges Geschütz (Rüstungsklasse 18, Trefferpunkte fünffach deiner Artifizierstufe). Du wählst: Flammenwerfer (4,5-Meter-Kegel, 2W8 Feuerschaden, Geschicklichkeitsrettungswurf halbiert), Kraftballista (Fernkampf-Zauberangriff, 36 Meter, 2W8 Energieschaden, stößt 1,5 Meter weg) oder Beschützer (temporäre Trefferpunkte 1W8 plus Intelligenzmodifikator für Wesen in 3 Metern). Es handelt nach deinem Befehl als Bonusaktion und hält eine Stunde. Einmal pro langer Rast, oder gegen einen Zauberplatz.")],
          5: [f("Arkane Feuerwaffe", "Nach einer langen Rast kannst du einen Zauberstab, Stab oder ähnlichen Gegenstand aus Holz, Metall oder Knochen als arkane Feuerwaffe herrichten. Wirkst du damit als Fokus einen Artifizierzauber, addierst du 1W8 zu einem Schadenswurf des Zaubers.")],
          9: [f("Explosives Geschütz", "Der Schaden deines Geschützes steigt um 1W8. Außerdem kannst du als Aktion dein Geschütz zünden: Befindest du dich innerhalb von 18 Metern, erleiden alle Wesen in 6 Metern um das Geschütz 3W8 Energieschaden (Geschicklichkeitsrettungswurf halbiert), und das Geschütz wird zerstört.")],
          15: [f("Befestigte Stellung", "Du und deine Verbündeten innerhalb von 3 Metern um dein Geschütz haben halbe Deckung. Außerdem kannst du zwei Geschütze gleichzeitig haben: Du erschaffst beide mit derselben Aktion (und demselben Zauberplatz), und beide folgen demselben Befehl als Bonusaktion.")],
      }, "Tasha's Cauldron of Everything");

    unterklasse("artificer", "battle-smith", "Gefechtsschmied",
      "Artifizier, die Heilkunst und Waffenschmiedekunst verbinden – sie kämpfen an der Seite eines selbstgebauten Stahlverteidigers.",
      {
          3: [f("Werkzeugübung des Gefechtsschmieds", "Du wirst geübt mit Schmiedewerkzeug. Hast du es schon, wählst du ein anderes Handwerkszeug."),
              f("Kampfbereit", "Du wirst geübt mit Kriegswaffen. Mit magischen Waffen, mit denen du geübt bist, darfst du für Angriffs- und Schadenswürfe Intelligenz statt Stärke oder Geschicklichkeit nehmen."),
              f("Stahlverteidiger", "Nach einer langen Rast kannst du in 1 Stunde einen Stahlverteidiger bauen oder wieder herrichten. Er ist dir freundlich gesinnt, handelt in deinem Zug und gehorcht deinen Befehlen. Seine Werte folgen deinem Übungsbonus und deiner Artifizierstufe; er kann Angriffe ablenken (Reaktion: Nachteil für einen Angriff gegen ein Wesen in 1,5 Metern) und mit Reparatur (2W8 Trefferpunkte) geheilt werden.")],
          5: [f("Zusätzlicher Angriff", "Du kannst zweimal angreifen, statt einmal, wenn du die Aktion Angreifen ausführst.")],
          9: [f("Arkaner Stoß", "Triffst du mit einem Angriff mit einer magischen Waffe, oder trifft dein Stahlverteidiger, kannst du dem Ziel 2W6 Energieschaden zufügen oder ein Wesen innerhalb von 9 Metern um 2W6 heilen. So oft wie dein Intelligenzmodifikator je lange Rast (mindestens einmal).")],
          15: [f("Verbesserter Verteidiger", "Der Schaden bzw. die Heilung deines Arkanen Stoßes steigt auf 4W6. Dein Stahlverteidiger erhält +2 auf die Rüstungsklasse, und seine Abwehr fügt dem Angreifer 1W4 plus deinen Intelligenzmodifikator Energieschaden zu.")],
      }, "Tasha's Cauldron of Everything");
  }

  // ===================================================================
  // Zauberliste des Artifiziers
  // ===================================================================
  const LISTE = ["srd-acid-splash","xge-booming-blade","xge-create-bonfire","srd-dancing-lights","srd-fire-bolt","xge-frostbite","xge-green-flame-blade","srd-guidance","srd-light","xge-lightning-lure","srd-mage-hand","srd-mending","srd-message","srd-poison-spray","srd-prestidigitation","srd-ray-of-frost","srd-resistance","srd-shocking-grasp","srd-spare-the-dying","xge-thunderclap","xge-absorb-elements","srd-alarm","xge-catapult","srd-cure-wounds","srd-detect-magic","srd-disguise-self","srd-expeditious-retreat","srd-faerie-fire","srd-false-life","srd-feather-fall","srd-grease","srd-identify","srd-jump","srd-longstrider","srd-purify-food-and-drink","srd-sanctuary","xge-snare","tce-caustic-brew","srd-aid","srd-alter-self","srd-arcane-lock","srd-blur","srd-continual-flame","srd-darkvision","srd-enhance-ability","srd-enlarge-reduce","srd-heat-metal","srd-invisibility","srd-lesser-restoration","srd-levitate","srd-magic-mouth","srd-magic-weapon","srd-protection-from-poison","srd-rope-trick","srd-see-invisibility","srd-spider-climb","srd-web","srd-blink","xge-catnap","srd-create-food-and-water","srd-dispel-magic","phb-elemental-weapon","xge-flame-arrows","srd-fly","srd-glyph-of-warding","srd-haste","srd-protection-from-energy","srd-revivify","xge-tiny-servant","srd-water-breathing","srd-water-walk","tce-intellect-fortress","srd-arcane-eye","xge-elemental-bane","srd-fabricate","srd-freedom-of-movement","srd-secret-chest","srd-faithful-hound","srd-private-sanctum","srd-resilient-sphere","srd-stone-shape","srd-stoneskin","tce-summon-construct","srd-animate-objects","srd-arcane-hand","srd-creation","srd-greater-restoration","xge-skill-empowerment","xge-transmute-rock","srd-wall-of-stone"];
  const set = new Set(LISTE);
  for (const sp of D.spells || []) {
    if (set.has(sp.slug) && !(sp.classes || []).includes("artificer")) {
      sp.classes = [...(sp.classes || []), "artificer"];
    }
  }
})();
