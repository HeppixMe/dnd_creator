// Merkmale, die im Datenbestand nur als Name stehen - mit den konkreten
// Werten dahinter.
//
// Nachgeprueft: "Kanalisiere Göttlichkeit" steht beim Kleriker auf Stufe 2
// ohne jeden Text, und "Untote vertreiben" taucht ueberhaupt erst ab Stufe 5
// als "(verbessert)" auf - die Grundfaehigkeit, auf die sich das bezieht,
// fehlte ganz. Genauso ist die "Odemwaffe" des Drachengeborenen ein blosser
// Trait-String ohne Schaden, Form oder Rettungswurf.
//
// Namen und Mechanik sind uebernommen (nicht schutzfaehig), die Saetze sind
// selbst geschrieben. Alle Entfernungen metrisch.
(function () {
  const D = window.DND_DATA;
  if (!D || !Array.isArray(D.classes)) return;

  const nameOf = (f) => (typeof f === "string" ? f : (f && f.name) || "");
  const textOf = (f) => (typeof f === "string" ? "" : (f && f.text) || "");

  // Ein Merkmal in `featuresByLevel` mit Text versehen. Vorhandene Texte
  // bleiben stehen - diese Datei fuellt Luecken, sie ueberschreibt nicht.
  function setzeText(traeger, stufe, name, text) {
    const liste = traeger?.featuresByLevel?.[stufe];
    if (!Array.isArray(liste)) return false;
    const i = liste.findIndex((f) => nameOf(f) === name);
    if (i < 0) return false;
    if (textOf(liste[i])) return true;
    liste[i] = { name, text };
    return true;
  }

  // Ein fehlendes Merkmal ergaenzen, ohne ein gleichnamiges zu verdoppeln.
  function ergaenze(traeger, stufe, name, text) {
    if (!traeger) return;
    traeger.featuresByLevel = traeger.featuresByLevel || {};
    const liste = (traeger.featuresByLevel[stufe] = traeger.featuresByLevel[stufe] || []);
    if (liste.some((f) => nameOf(f) === name)) return setzeText(traeger, stufe, name, text);
    liste.push({ name, text });
  }

  const kleriker = D.classes.find((c) => c.slug === "cleric");
  if (kleriker) {
    setzeText(kleriker, 2, "Kanalisiere Göttlichkeit",
      "Du ziehst göttliche Energie unmittelbar aus deiner Gottheit und lenkst sie in einen von mehreren Effekten. " +
      "Ab Stufe 2 steht dir **eine** Anwendung zwischen zwei Rasten zu, ab Stufe 6 zwei und ab Stufe 18 drei; " +
      "verbraucht sind sie erst wieder nach einer kurzen oder langen Rast. Jeder Kleriker beherrscht *Untote vertreiben*, " +
      "die Götterdomäne fügt mindestens einen weiteren Effekt hinzu. " +
      "Der Rettungswurf-SG gegen deine Effekte ist dein Zauberrettungswurf-SG, also 8 + Übungsbonus + Weisheitsmodifikator.");

    ergaenze(kleriker, 2, "Untote vertreiben",
      "Als Aktion hältst du dein heiliges Symbol hoch. Jeder Untote, der dich in **9 Metern** sehen oder hören kann, " +
      "muss einen **Weisheitsrettungswurf** gegen deinen Zauberrettungswurf-SG bestehen. Misslingt er, ist der Untote " +
      "**1 Minute lang vertrieben**: er muss sich in jedem Zug so weit wie möglich von dir fortbewegen, kann sich nicht " +
      "freiwillig auf 9 Meter an dich heranbewegen und weder Reaktionen nutzen noch etwas anderes tun als die Flucht " +
      "(ausweichen, wenn kein Weg frei ist). Nimmt er Schaden, endet die Wirkung für ihn sofort. " +
      "Diese Anwendung verbraucht eine Nutzung von Kanalisiere Göttlichkeit.");

    // "(verbessert)" hiess bisher nur so - ab welchem HG vernichtet statt
    // vertrieben wird, stand nirgends. Je Stufe ein eigener Wert.
    const ZERSTOERT = { 5: "1/2", 8: "1", 11: "2", 14: "3", 17: "4" };
    for (const [stufe, hg] of Object.entries(ZERSTOERT)) {
      setzeText(kleriker, Number(stufe), "Untote vertreiben (verbessert)",
        `Untote mit einem Herausforderungsgrad von **${hg} oder niedriger** werden nicht nur vertrieben, sondern ` +
        "sofort vernichtet, wenn ihr Rettungswurf misslingt.");
    }
  }


  // --- Klassenmerkmale ohne Text ----------------------------------------
  // Nachgeprueft: 162 der 503 Merkmale in `featuresByLevel` standen als
  // blosser Name da - darunter praktisch alles, was ein Charakter auf den
  // Stufen 1 bis 5 bekommt. Wer "Kampfrausch" nachschlug, fand "Kampfrausch".
  //
  // Aufbau je Zeile: [Klassen-Slug, Unterklassen-Name oder "", Stufe, Name, Text].
  // Namen und Mechanik der SRD-Klassen sind uebernommen (Spielmechanik ist
  // nicht schutzfaehig), die Saetze selbst geschrieben. Die Merkmale der
  // Homebrew-Klassen sind ohnehin eigene Entwuerfe. Entfernungen metrisch.
  const KLASSENTEXTE = [
    ["barbarian", "", 1, "Kampfrausch",
      "Als Bonusaktion versetzt du dich in Rage: Vorteil auf Stärkeproben und Stärkerettungswürfe, ein Schadensbonus auf Nahkampfangriffe mit Stärke (+2 ab Stufe 1, +3 ab Stufe 9, +4 ab Stufe 16) und Resistenz gegen Wucht-, Stich- und Hiebschaden. Sie hält eine Minute und endet vorzeitig, wenn du bewusstlos wirst oder einen Zug lang weder angegriffen noch Schaden genommen hast. Zauberwirken ist im Kampfrausch nicht möglich. Du hast 2 Rasereien je lange Rast, ab Stufe 3 drei, ab 6 vier, ab 12 fünf, ab 17 sechs und ab Stufe 20 unbegrenzt viele."],
    ["barbarian", "", 1, "Ungepanzerte Verteidigung",
      "Trägst du keine Rüstung, ist deine Rüstungsklasse 10 + Geschicklichkeitsmodifikator + Konstitutionsmodifikator. Ein Schild ist erlaubt und zählt zusätzlich."],
    ["barbarian", "", 2, "Rücksichtsloser Angriff",
      "Zu Beginn deines Zuges kannst du dich für Rücksichtslosigkeit entscheiden: Deine Nahkampfangriffe mit Stärke haben in diesem Zug Vorteil – dafür haben bis zu deinem nächsten Zug alle Angriffe gegen dich ebenfalls Vorteil."],
    ["barbarian", "", 2, "Gefahreninstinkt",
      "Du hast Vorteil auf Geschicklichkeitsrettungswürfe gegen Effekte, die du sehen kannst – etwa Fallen und Zauber. Bewegungsunfähig, blind oder handlungsunfähig hilft dir das nicht."],
    ["barbarian", "", 3, "Pfad des Primitiven",
      "Du wählst den Pfad, dem dein Kampfrausch folgt. Er gibt dir jetzt und auf den Stufen 6, 10 und 14 weitere Merkmale."],
    ["barbarian", "", 5, "Zusätzlicher Angriff",
      "Nimmst du die Angriffsaktion, greifst du zweimal statt einmal an."],
    ["barbarian", "", 5, "Schneller Ansturm",
      "Deine Bewegungsrate steigt um 3 Meter, solange du keine schwere Rüstung trägst."],
    ["barbarian", "Pfad des Berserkers", 3, "Raserei",
      "Gerätst du in Rage, kannst du in Raserei verfallen: Solange sie anhält, greifst du in jedem Zug als Bonusaktion einmal zusätzlich mit einer Nahkampfwaffe an. Endet der Kampfrausch, erhältst du eine Stufe Erschöpfung."],
    ["barbarian", "Pfad des Berserkers", 6, "Geistlose Wut",
      "Im Kampfrausch kannst du weder bezaubert noch verängstigt werden. Warst du es bereits, ist die Wirkung für die Dauer der Rage ausgesetzt."],
    ["bard", "", 1, "Bardische Inspiration",
      "Als Bonusaktion gibst du einer Kreatur in 18 Metern, die dich hören kann, einen Inspirationswürfel (W6, ab Stufe 5 W8, ab 10 W10, ab 15 W12). Sie darf ihn innerhalb von zehn Minuten auf einen Attributswurf, Angriffswurf oder Rettungswurf addieren – auch noch nach dem Wurf, aber bevor der Spielleiter das Ergebnis verkündet. Du hast so viele Anwendungen wie deinen Charismamodifikator (mindestens eine) und bekommst sie nach einer langen Rast zurück, ab Stufe 5 schon nach einer kurzen."],
    ["bard", "", 1, "Zauberwirken",
      "Du wirkst Zauber aus der Bardenliste. Charisma ist dein Zauberattribut: Zauberrettungswurf-SG 8 + Übungsbonus + Charismamodifikator, Zauberangriffsbonus Übungsbonus + Charismamodifikator. Du beginnst mit zwei Zaubertricks und vier bekannten Zaubern; beides wächst mit deiner Stufe (auf Stufe 20 sind es vier Tricks und 22 Zauber). Bei jedem Stufenaufstieg darfst du einen bekannten Zauber gegen einen anderen tauschen."],
    ["bard", "", 2, "Vielseitigkeit",
      "Bei jeder Attributsprobe, für die du nicht ohnehin geübt bist, addierst du die Hälfte deines Übungsbonus, abgerundet."],
    ["bard", "Kolleg des Wissens", 3, "Zusätzliche Zauber",
      "Du lernst zwei Zauber deiner Wahl aus einer beliebigen Klassenliste. Sie zählen als Bardenzauber und nicht gegen die Zahl deiner bekannten Zauber."],
    ["cleric", "", 1, "Götterdomäne",
      "Du wählst die Domäne deiner Gottheit. Sie gibt dir Domänenzauber – die immer vorbereitet sind und nicht gegen deine Zahl vorbereiteter Zauber zählen – sowie Merkmale auf den Stufen 1, 2, 6, 8 und 17."],
    ["cleric", "", 1, "Zauberwirken",
      "Du bereitest Zauber aus der Klerikerliste vor. Weisheit ist dein Zauberattribut: Zauberrettungswurf-SG 8 + Übungsbonus + Weisheitsmodifikator, Zauberangriffsbonus Übungsbonus + Weisheitsmodifikator. Nach einer langen Rast bereitest du Weisheitsmodifikator + Klerikerstufe Zauber vor (mindestens einen); die Auswahl darf jedes Mal anders ausfallen."],
    ["cleric", "Domäne des Lebens", 1, "Verstärkte Heilung",
      "Heilst du mit einem Zauber des 1. Grades oder höher Trefferpunkte, kommen 2 + der Grad des Zaubers obendrauf."],
    ["druid", "", 1, "Druidisch",
      "Du kennst Druidisch, die Geheimsprache der Druiden. Du kannst darin sprechen und verborgene Botschaften hinterlassen: Wer die Sprache kennt, findet sie ohne Weiteres, alle anderen brauchen eine erfolgreiche Weisheitsprobe (Wahrnehmung) und können sie ohne Magie nicht entziffern."],
    ["druid", "", 1, "Zauberwirken",
      "Du bereitest Zauber aus der Druidenliste vor. Weisheit ist dein Zauberattribut: Zauberrettungswurf-SG 8 + Übungsbonus + Weisheitsmodifikator, Zauberangriffsbonus Übungsbonus + Weisheitsmodifikator. Nach einer langen Rast bereitest du Weisheitsmodifikator + Druidenstufe Zauber vor (mindestens einen). Als druidischen Fokus kannst du einen Mistelzweig, ein Totem, einen Holzstab oder einen Eibenzweig verwenden."],
    ["druid", "", 2, "Druidenzirkel",
      "Du schließt dich einem Zirkel an, der dir jetzt und auf den Stufen 6, 10 und 14 Merkmale gibt."],
    ["druid", "", 2, "Wilde Gestalt",
      "Als Aktion nimmst du zweimal je Rast die Gestalt einer Bestie an, die du schon gesehen hast. Auf Stufe 2 höchstens HG 1/4 ohne Schwimm- oder Flugbewegungsrate, ab Stufe 4 HG 1/2 ohne Flug, ab Stufe 8 HG 1. Du bleibst Stunden gleich deiner halben Druidenstufe darin, oder bis deine Trefferpunkte in Tiergestalt auf 0 fallen – dann kehrst du zurück und der überzählige Schaden trifft deine eigene Form."],
    ["druid", "", 5, "Zauber des 3. Grades",
      "Du erhältst Zauberplätze des 3. Grades und kannst damit Zauber dieses Grades wirken."],
    ["druid", "Zirkel des Landes", 2, "Bonus-Zaubertrick",
      "Du lernst einen zusätzlichen Zaubertrick aus der Druidenliste."],
    ["druid", "Zirkel des Landes", 2, "Natürliche Erholung",
      "Bei einer kurzen Rast erhältst du verbrauchte Zauberplätze zurück, deren Gradsummen zusammen höchstens deiner halben Druidenstufe entsprechen (aufgerundet) – kein Platz höher als der 5. Grad. Einmal je lange Rast."],
    ["druid", "Zirkel des Landes", 3, "Zirkelzauber",
      "Deine Verbundenheit mit einer Landschaft gibt dir zusätzliche Zauber. Sie sind immer vorbereitet und zählen nicht gegen deine Zahl vorbereiteter Zauber. Welche es sind, hängt von der bei der Wahl des Zirkels festgelegten Landschaft ab."],
    ["fighter", "", 1, "Kampfstil",
      "Du wählst einen Kampfstil, der deine Art zu kämpfen ausprägt. Denselben Stil kannst du kein zweites Mal nehmen, auch nicht über eine andere Klasse."],
    ["fighter", "", 1, "Zweiter Atem",
      "Als Bonusaktion schöpfst du Kraft: Du erhältst 1W10 + Kämpferstufe Trefferpunkte zurück. Danach brauchst du eine kurze oder lange Rast, bevor es wieder geht."],
    ["fighter", "", 2, "Waffenaktion",
      "Als Aktion kannst du dich über deine Grenze hinaus antreiben und in diesem Zug eine zusätzliche Aktion nehmen. Danach brauchst du eine kurze oder lange Rast; ab Stufe 17 geht es zweimal je Rast, aber nur einmal im selben Zug."],
    ["fighter", "", 5, "Extra-Angriff",
      "Nimmst du die Angriffsaktion, greifst du zweimal statt einmal an. Ab Stufe 11 dreimal, ab Stufe 20 viermal."],
    ["fighter", "Champion", 3, "Verbesserter Kritischer Treffer",
      "Deine Angriffswürfe sind schon bei einer 19 oder 20 kritische Treffer, nicht erst bei einer 20."],
    ["monk", "", 1, "Kampfkunst",
      "Mit unbewaffneten Angriffen und Mönchswaffen darfst du Geschicklichkeit statt Stärke für Angriff und Schaden nutzen, würfelst den Schaden mit deinem Kampfkunstwürfel (W4, ab Stufe 5 W6, ab 11 W8, ab 17 W10) und darfst nach der Angriffsaktion als Bonusaktion einen unbewaffneten Angriff anhängen."],
    ["monk", "", 1, "Ungepanzerte Verteidigung",
      "Trägst du weder Rüstung noch Schild, ist deine Rüstungsklasse 10 + Geschicklichkeitsmodifikator + Weisheitsmodifikator."],
    ["monk", "", 2, "Ki",
      "Du hast Ki-Punkte in Höhe deiner Mönchsstufe und bekommst sie nach einer kurzen oder langen Rast zurück. Damit bezahlst du Schneller Rückzug, Schlagflut und Geduldige Verteidigung; der Rettungswurf-SG gegen deine Ki-Merkmale ist 8 + Übungsbonus + Weisheitsmodifikator."],
    ["monk", "", 2, "Ungepanzerte Bewegung",
      "Ohne Rüstung und Schild steigt deine Bewegungsrate um 3 Meter, ab Stufe 6 um 4,5, ab 10 um 6, ab 14 um 7,5 und ab 18 um 9 Meter."],
    ["monk", "", 3, "Geschosse ablenken",
      "Triffst dich ein Fernkampfwaffenangriff, kannst du als Reaktion den Schaden um 1W10 + deinen Geschicklichkeitsmodifikator + deine Mönchsstufe senken. Fällt er dadurch auf 0, fängst du das Geschoss und kannst es für 1 Ki-Punkt sofort zurückwerfen."],
    ["monk", "", 3, "Klosterttradition",
      "Du wählst die Tradition deines Klosters. Sie gibt dir jetzt und auf den Stufen 6, 11 und 17 Merkmale."],
    ["monk", "", 5, "Betäubender Schlag",
      "Triffst du eine Kreatur mit einem Nahkampfangriff, kannst du 1 Ki-Punkt ausgeben: Sie muss einen Konstitutionsrettungswurf bestehen oder ist bis zum Ende deines nächsten Zuges betäubt."],
    ["monk", "", 5, "Zusätzlicher Angriff",
      "Nimmst du die Angriffsaktion, greifst du zweimal statt einmal an."],
    ["monk", "Weg der offenen Hand", 3, "Technik der offenen Hand",
      "Triffst du mit einem Angriff der Schlagflut, kannst du je nach Wahl eines auslösen: Das Ziel muss einen Geschicklichkeitsrettungswurf bestehen oder wird zu Boden geworfen; oder einen Stärkerettungswurf oder es wird 4,5 Meter zurückgestoßen; oder es kann bis zum Ende deines nächsten Zuges keine Reaktionen nutzen."],
    ["monk", "Weg der offenen Hand", 6, "Heilende Ruhe",
      "Als Aktion erhältst du Trefferpunkte in Höhe deiner dreifachen Mönchsstufe zurück. Einmal je lange Rast."],
    ["paladin", "", 1, "Göttliches Gespür",
      "Als Aktion nimmst du bis zum Ende deines nächsten Zuges wahr, wo sich in 18 Metern eine himmlische, teuflische oder untote Kreatur befindet – und geweihte oder entweihte Orte und Gegenstände. Du hast 1 + Charismamodifikator Anwendungen je lange Rast."],
    ["paladin", "", 1, "Handauflegen",
      "Du verfügst über einen Vorrat an Heilkraft, der sich nach jeder langen Rast auf das Fünffache deiner Paladinstufe füllt. Als Aktion entnimmst du beliebig viele Punkte und heilst damit durch Berührung. Für 5 Punkte kannst du stattdessen eine Krankheit oder ein Gift beenden."],
    ["paladin", "", 2, "Göttliches Zuschlagen",
      "Triffst du mit einem Nahkampfwaffenangriff, kannst du einen Zauberplatz verbrauchen: 2W8 zusätzlicher gleißender Schaden, je Grad über dem ersten 1W8 mehr, höchstens 5W8. Gegen Untote und Unholde kommt 1W8 obendrauf."],
    ["paladin", "", 2, "Kampfstil",
      "Du wählst einen Kampfstil. Denselben Stil kannst du kein zweites Mal nehmen."],
    ["paladin", "", 2, "Zauberwirken",
      "Du bereitest Zauber aus der Paladinliste vor. Charisma ist dein Zauberattribut: Zauberrettungswurf-SG 8 + Übungsbonus + Charismamodifikator, Zauberangriffsbonus Übungsbonus + Charismamodifikator. Nach einer langen Rast bereitest du Charismamodifikator + halbe Paladinstufe Zauber vor (mindestens einen)."],
    ["paladin", "", 3, "Göttliche Gesundheit",
      "Die Magie in dir macht dich immun gegen Krankheiten."],
    ["paladin", "", 3, "Heiliger Eid",
      "Du schwörst deinen Eid. Er gibt dir Eidzauber – immer vorbereitet und nicht gegen deine Zahl gerechnet –, eine Anwendung von Kanalisierter Göttlichkeit und Merkmale auf den Stufen 7, 15 und 20."],
    ["paladin", "", 5, "Zusätzlicher Angriff",
      "Nimmst du die Angriffsaktion, greifst du zweimal statt einmal an."],
    ["paladin", "Eid der Hingabe", 3, "Kanalisierte Göttlichkeit: Heilige Waffe",
      "Als Aktion legst du göttliche Kraft in eine Waffe, die du hältst: Eine Minute lang zählt dein Charismamodifikator (mindestens +1) auf ihre Angriffswürfe, sie gilt als magisch und leuchtet hell im Umkreis von 6 Metern."],
    ["paladin", "Eid der Hingabe", 7, "Aura der Hingabe",
      "Du und alle Verbündeten in 3 Metern könnt nicht bezaubert werden, solange du bei Bewusstsein bist. Ab Stufe 18 reicht die Aura 9 Meter weit."],
    ["ranger", "", 1, "Favorisierter Feind",
      "Du wählst eine Art von Feind. Gegen sie hast du Vorteil auf Weisheitsproben (Überlebenskunst), um sie zu verfolgen, und auf Intelligenzproben, um dich an sie zu erinnern. Dazu lernst du eine Sprache, die sie spricht. Auf den Stufen 6 und 14 kommt je eine weitere Art dazu."],
    ["ranger", "", 1, "Naturkundiger",
      "Du wählst einen Lebensraum. Dort verdoppelt sich dein Übungsbonus bei Intelligenz- und Weisheitsproben, die ihn betreffen. Beim Reisen verlierst du dich nicht ohne Magie, bleibst auch bei anderer Tätigkeit wachsam, bewegst dich im Schleichtempo mit normaler Geschwindigkeit, findest allein doppelt so viel Nahrung und erkennst bei Spuren Zahl, Größe und Alter der Kreaturen. Auf den Stufen 6 und 10 kommt je ein weiterer Lebensraum dazu."],
    ["ranger", "", 2, "Kampfstil",
      "Du wählst einen Kampfstil: Bogenschießen, Duellieren, Verteidigung oder Zweiwaffenkampf. Denselben Stil kannst du kein zweites Mal nehmen."],
    ["ranger", "", 2, "Zauberwirken",
      "Du kennst Zauber aus der Waldläuferliste. Weisheit ist dein Zauberattribut: Zauberrettungswurf-SG 8 + Übungsbonus + Weisheitsmodifikator, Zauberangriffsbonus Übungsbonus + Weisheitsmodifikator. Du kennst ab Stufe 2 zwei Zauber, ab Stufe 20 elf; Zaubertricks hat der Waldläufer keine. Bei jedem Stufenaufstieg darfst du einen bekannten Zauber tauschen."],
    ["ranger", "Jäger", 3, "Jägerbeute",
      "Du wählst eine von drei Spezialisierungen: Kolossbezwinger (einmal je Zug 1W8 zusätzlicher Schaden gegen eine Kreatur, die unter ihrem Trefferpunktemaximum liegt), Riesenbezwinger (Reaktionsangriff, wenn eine große oder größere Kreatur dich in 1,5 Metern trifft) oder Hordenbrecher (nach einem Angriff ein zweiter gegen eine andere Kreatur in Reichweite)."],
    ["rogue", "", 1, "Gaunersprache",
      "Du beherrschst den Geheimcode der Diebe: eine Mischung aus Zeichen, Andeutungen und Symbolen. Wer ihn kennt, versteht dich; alle anderen hören ein belangloses Gespräch. Es dauert viermal so lange wie normales Sprechen, etwas mitzuteilen."],
    ["rogue", "", 1, "Hinterhältiger Angriff",
      "Einmal je Zug fügst du zusätzlichen Schaden zu, wenn du mit einer Finesse- oder Fernkampfwaffe triffst und entweder Vorteil auf den Angriffswurf hast oder ein handlungsfähiger Verbündeter innerhalb von 1,5 Metern des Ziels steht und du keinen Nachteil hast.\n\nDer Schaden ist **1W6 auf Stufe 1** und steigt auf jeder ungeraden Stufe um 1W6: 2W6 ab Stufe 3, 3W6 ab 5, 4W6 ab 7, 5W6 ab 9, 6W6 ab 11, 7W6 ab 13, 8W6 ab 15, 9W6 ab 17 und **10W6 ab Stufe 19**."],
    ["rogue", "", 2, "Ausweichmanöver",
      "Als Bonusaktion kannst du in jedem deiner Züge Spurten, Rückzug oder Verstecken nehmen."],
    ["rogue", "Dieb", 3, "Flinke Finger",
      "Als Bonusaktion kannst du zusätzlich eine Geschicklichkeitsprobe (Fingerfertigkeit) ablegen, Diebeswerkzeug einsetzen, um ein Schloss zu knacken oder eine Falle zu entschärfen, oder einen Gegenstand benutzen."],
    ["sorcerer", "", 1, "Ursprung der Zauberkraft",
      "Du wählst die Quelle deiner angeborenen Magie. Sie gibt dir jetzt und auf den Stufen 6, 14 und 18 Merkmale."],
    ["sorcerer", "", 1, "Zauberwirken",
      "Du kennst Zauber aus der Zaubererliste. Charisma ist dein Zauberattribut: Zauberrettungswurf-SG 8 + Übungsbonus + Charismamodifikator, Zauberangriffsbonus Übungsbonus + Charismamodifikator. Du beginnst mit vier Zaubertricks und zwei bekannten Zaubern; auf Stufe 20 sind es sechs Tricks und fünfzehn Zauber. Bei jedem Stufenaufstieg darfst du einen bekannten Zauber tauschen."],
    ["sorcerer", "", 2, "Quelle der Magie",
      "Du hast Zauberpunkte in Höhe deiner Zaubererstufe und bekommst sie nach einer langen Rast zurück. Du kannst einen Zauberplatz als Bonusaktion in Punkte umwandeln (Punkte gleich dem Grad) oder Punkte ausgeben, um einen Platz zu erzeugen: 2 Punkte für den 1. Grad, 3 für den 2., 5 für den 3., 6 für den 4. und 7 für den 5."],
    ["sorcerer", "", 3, "Metamagie",
      "Du wählst zwei Metamagie-Optionen, mit denen du deine Zauber verbiegen kannst. Auf den Stufen 10 und 17 kommt je eine weitere dazu. Je Zauber darfst du nur eine anwenden, sofern nicht anders angegeben."],
    ["sorcerer", "", 5, "Zauber des 3. Grades",
      "Du erhältst Zauberplätze des 3. Grades und kannst damit Zauber dieses Grades wirken."],
    ["warlock", "", 1, "Jenseitiger Patron",
      "Du schließt einen Pakt mit einem Wesen von jenseits. Es gibt dir Paktzauber – immer vorbereitet und nicht gegen deine bekannten Zauber gerechnet – und Merkmale auf den Stufen 1, 6, 10 und 14."],
    ["warlock", "", 1, "Paktmagie",
      "Deine Magie folgt eigenen Regeln: Du hast wenige Plätze, die aber alle denselben – stets höchsten – Grad haben und schon nach einer kurzen Rast zurückkommen. Charisma ist dein Zauberattribut: Zauberrettungswurf-SG 8 + Übungsbonus + Charismamodifikator, Zauberangriffsbonus Übungsbonus + Charismamodifikator."],
    ["warlock", "", 2, "Schauerliche Anrufungen",
      "Du erlernst Bruchstücke verbotenen Wissens, die dir dauerhafte Fähigkeiten geben. Auf Stufe 2 sind es zwei, danach kommen auf den Stufen 5, 7, 9, 12, 15 und 18 weitere dazu. Manche setzen eine Mindeststufe oder eine bestimmte Paktgabe voraus; bei jedem Stufenaufstieg darfst du eine tauschen."],
    ["warlock", "", 3, "Paktgabe",
      "Dein Patron beschenkt dich: Pakt der Kette (ein besonderer Vertrauter), Pakt der Klinge (eine Paktwaffe, die du in einer Aktion herbeirufst und in der du geübt bist) oder Pakt des Buches (ein Buch der Schatten mit drei zusätzlichen Zaubertricks aus beliebigen Listen)."],
    ["warlock", "", 5, "Zauber des 3. Grades",
      "Deine Paktmagie-Plätze steigen auf den 3. Grad."],
    ["warlock", "Der Unhold", 1, "Dunkler Segen",
      "Bringst du eine feindliche Kreatur auf 0 Trefferpunkte, erhältst du temporäre Trefferpunkte in Höhe deines Charismamodifikators + deiner Hexenmeisterstufe (mindestens 1)."],
    ["warlock", "Der Unhold", 6, "Dunkles Glück",
      "Brauchst du einen Attributswurf oder Rettungswurf, kannst du 1W10 addieren – auch noch, nachdem du gewürfelt hast, aber bevor das Ergebnis feststeht. Einmal je kurze oder lange Rast."],
    ["wizard", "", 1, "Arkane Wiederherstellung",
      "Nach einer kurzen Rast erhältst du verbrauchte Zauberplätze zurück, deren Gradsummen zusammen höchstens deiner halben Magierstufe entsprechen (aufgerundet) – kein Platz höher als der 5. Grad. Einmal je lange Rast."],
    ["wizard", "", 1, "Zauberbuch",
      "Dein Zauberbuch enthält zu Beginn sechs Zauber des 1. Grades. Bei jedem Stufenaufstieg schreibst du zwei weitere hinein; gefundene Zauberrollen kannst du für 50 GM und zwei Stunden je Grad abschreiben. Nach einer langen Rast bereitest du Intelligenzmodifikator + Magierstufe Zauber daraus vor (mindestens einen). Intelligenz ist dein Zauberattribut."],
    ["wizard", "", 2, "Arkane Tradition",
      "Du wählst die Schule, auf die du dich spezialisierst. Sie gibt dir jetzt und auf den Stufen 6, 10 und 14 Merkmale."],
    ["wizard", "Schule der Hervorrufung", 2, "Hervorrufungs-Kenner",
      "Ein Zauber der Hervorrufung kostet dich beim Abschreiben ins Zauberbuch nur die Hälfte an Zeit und Geld."],
    ["sorcerer", "Drachenblütige Blutlinie", 1, "Drachenahn",
      "Du wählst einen Drachentyp als Ahn. Du kannst Drakonisch lesen, schreiben und sprechen, und bei Charismaproben gegenüber Drachen zählt dein Übungsbonus doppelt. Die Wahl legt zugleich die Schadensart für Elementare Affinität fest."],
    ["sorcerer", "Drachenblütige Blutlinie", 1, "Drachenzähigkeit",
      "Dein Trefferpunktemaximum steigt um 1 und mit jeder weiteren Zaubererstufe um 1 mehr. Trägst du keine Rüstung, ist deine Rüstungsklasse 13 + Geschicklichkeitsmodifikator – Schuppen bedecken Teile deiner Haut."],
    ["sorcerer", "Drachenblütige Blutlinie", 6, "Elementare Affinität",
      "Wirkst du einen Zauber, der Schaden der Art deines Drachenahns verursacht, addierst du deinen Charismamodifikator auf den Schaden. Für 1 Zauberpunkt erhältst du zusätzlich eine Stunde lang Resistenz gegen diese Schadensart."],
    ["homebrew-alchemist", "", 1, "Alchemistische Formeln",
      "Nach einer langen Rast braust du eine Zahl von Elixieren gleich deinem Intelligenzmodifikator (mindestens eines). Beim Trinken wirkt jedes wie ein Zauber des 1. Grades deiner Formelliste. Ungenutzte Elixiere verderben bei der nächsten langen Rast."],
    ["homebrew-alchemist", "", 1, "Wurfphiole",
      "Als Aktion wirfst du eine Phiole bis 9 Meter weit. Das Ziel muss einen Geschicklichkeitsrettungswurf gegen 8 + Übungsbonus + Intelligenzmodifikator bestehen oder erleidet 2W6 Säureschaden; bei Erfolg die Hälfte. Der Schaden steigt auf den Stufen 5, 11 und 17 um je 1W6."],
    ["homebrew-alchemist", "", 2, "Experimentelle Mischung",
      "Beim Brauen kannst du zwei Formeln zu einer verbinden. Die Mischung wirkt wie beide, aber du würfelst 1W6: Bei einer 1 trifft die zweite Wirkung dich statt das Ziel."],
    ["homebrew-artificer-basic", "", 1, "Magische Bastelei",
      "Du versiehst einen Gegenstand, den du berührst, mit einem kleinen magischen Effekt deiner Wahl: Er leuchtet schwach, gibt einen Ton oder Geruch von sich oder zeigt ein Bild auf seiner Oberfläche. Der Effekt hält, bis du ihn beendest oder einen dritten anlegst."],
    ["homebrew-artificer-basic", "", 1, "Zauberwirken",
      "Du wirkst Zauber, indem du sie in Werkzeuge und Gegenstände einbaust. Intelligenz ist dein Zauberattribut: Zauberrettungswurf-SG 8 + Übungsbonus + Intelligenzmodifikator. Du brauchst stets Werkzeug in der Hand, um zu zaubern."],
    ["homebrew-artificer-basic", "", 2, "Infusionen",
      "Du kennst vier Infusionen und kannst nach einer langen Rast zwei davon in Gegenstände legen. Eine Infusion endet, wenn du sie ersetzt oder der Gegenstand zerstört wird."],
    ["homebrew-summoner", "", 1, "Beschworener Gefährte",
      "Ein Wesen aus einer anderen Ebene ist an dich gebunden. Es hat Trefferpunkte gleich deinem fünffachen Klassenlevel, handelt in deiner Initiative und nimmt in seinem Zug eine Aktion, die du bestimmst. Fällt es auf 0, kannst du es nach einer langen Rast zurückrufen."],
    ["homebrew-summoner", "", 1, "Zauberwirken",
      "Du wirkst Zauber deiner Beschwörerliste. Charisma ist dein Zauberattribut: Zauberrettungswurf-SG 8 + Übungsbonus + Charismamodifikator."],
    ["homebrew-summoner", "", 2, "Gefährten-Verbindung",
      "Du und dein Gefährte teilt euch die Sinne, solange ihr in 30 Metern voneinander seid. Du kannst als Bonusaktion durch seine Augen sehen; währenddessen bist du selbst blind."],
    ["homebrew-blood-hunter", "", 1, "Blutmal-Fluch",
      "Als Bonusaktion belegst du eine sichtbare Kreatur in 9 Metern mit einem Blutmal. Bis zum Ende deines nächsten Zuges verursachen deine Waffenangriffe gegen sie 1W6 zusätzlichen Nekroseschaden. Du hast Anwendungen gleich deinem Übungsbonus je lange Rast."],
    ["homebrew-blood-hunter", "", 1, "Jägerbann",
      "Du bist geübt darin, Monstrositäten und Untote zu lesen: Vorteil auf Intelligenzproben, um ihre Fähigkeiten und Schwächen zu erkennen."],
    ["homebrew-blood-hunter", "", 1, "Karmesinrot-Ritus",
      "Du opferst eigenes Blut für Macht: Verliere 1W4 Trefferpunkte, um einer Waffe eine Minute lang zusätzlichen Schaden einer Art deiner Wahl (Feuer, Kälte, Blitz oder Nekrose) in Höhe von 1W4 zu geben."],
    ["homebrew-blood-hunter", "", 2, "Kampfüberlegenheit",
      "Du erhältst Überlegenheitswürfel (W8) gleich deinem Übungsbonus und kennst drei Manöver. Der Rettungswurf-SG ist 8 + Übungsbonus + Stärke- oder Geschicklichkeitsmodifikator. Die Würfel kommen nach einer kurzen oder langen Rast zurück."],
    ["homebrew-bloodrager", "", 1, "Angeborene Magie",
      "In deinem Blut steckt rohe Magie. Du beherrschst zwei Zaubertricks deiner Wahl aus der Zaubererliste; Konstitution ist dein Zauberattribut dafür."],
    ["homebrew-bloodrager", "", 1, "Blutrausch",
      "Als Bonusaktion gerätst du in einen Rausch: +2 Schaden auf Nahkampfangriffe mit Stärke und Resistenz gegen Wucht-, Stich- und Hiebschaden. Anders als beim Barbaren kannst du dabei weiter zaubern. Er hält eine Minute; Anwendungen gleich deinem Übungsbonus je lange Rast."],
    ["homebrew-bloodrager", "", 2, "Rasende Zauberkraft",
      "Im Blutrausch kannst du einmal je Zug nach der Angriffsaktion einen Zaubertrick als Bonusaktion wirken."],
    ["homebrew-chronomancer", "", 1, "Zauberwirken",
      "Du wirkst Zauber, die Zeit dehnen und stauchen. Intelligenz ist dein Zauberattribut: Zauberrettungswurf-SG 8 + Übungsbonus + Intelligenzmodifikator."],
    ["homebrew-chronomancer", "", 1, "Zeitgespür",
      "Du spürst den Verlauf der Zeit auf die Sekunde genau und weißt immer, wie spät es ist. Zusätzlich hast du Vorteil auf Initiativewürfe."],
    ["homebrew-chronomancer", "", 2, "Kurze Rückspulung (1x/Tag)",
      "Nach einem Angriffswurf, Attributswurf oder Rettungswurf – deinem eigenen oder dem einer Kreatur in 9 Metern – kannst du als Reaktion den Wurf wiederholen lassen. Einmal je lange Rast."],
    ["homebrew-elementalist", "", 1, "Elementarbindung",
      "Du bindest ein Element an dich – Luft, Erde, Feuer oder Wasser. Du hast Resistenz gegen die zugehörige Schadensart und kannst Zauber dieser Art mit einem zusätzlichen Schadenswürfel wirken, wenn du einen Zauberplatz des 3. Grades oder höher verbrauchst."],
    ["homebrew-elementalist", "", 1, "Zauberwirken",
      "Du wirkst Zauber deines Elements. Charisma ist dein Zauberattribut: Zauberrettungswurf-SG 8 + Übungsbonus + Charismamodifikator."],
    ["homebrew-elementalist", "", 2, "Elementarform (klein)",
      "Als Aktion nimmst du zehn Minuten lang teilweise Elementargestalt an: Deine Bewegungsrate steigt um 3 Meter, und deine unbewaffneten Angriffe verursachen 1W6 Schaden deines Elements. Einmal je kurze oder lange Rast."],
    ["homebrew-investigator", "", 1, "Deduktion",
      "Als Bonusaktion nimmst du eine Kreatur oder einen Ort genau in den Blick. Bis zum Ende deines nächsten Zuges hast du Vorteil auf die nächste Intelligenzprobe (Nachforschungen) und auf den nächsten Angriffswurf gegen diese Kreatur."],
    ["homebrew-investigator", "", 1, "Geschärfte Beobachtung",
      "Du bist in Nachforschungen und Wahrnehmung geübt, und dein Übungsbonus zählt bei einer der beiden doppelt."],
    ["homebrew-investigator", "", 2, "Improvisierte Taktik",
      "Einmal je kurze oder lange Rast kannst du eine misslungene Intelligenz- oder Weisheitsprobe wiederholen und musst das zweite Ergebnis nehmen."],
    ["homebrew-pugilist", "", 1, "Eiserne Fäuste",
      "Deine unbewaffneten Angriffe verursachen 1W4 + Stärkemodifikator Wuchtschaden. Der Würfel steigt auf Stufe 5 auf 1W6, auf Stufe 11 auf 1W8 und auf Stufe 17 auf 1W10."],
    ["homebrew-pugilist", "", 1, "Kombo-Schlag",
      "Triffst du in deinem Zug mit einem unbewaffneten Angriff, kannst du als Bonusaktion einen weiteren führen."],
    ["homebrew-pugilist", "", 2, "Ausweichen im Ring",
      "Solange du keine Rüstung trägst und handlungsfähig bist, haben Gelegenheitsangriffe gegen dich Nachteil."],
    ["homebrew-sculptor", "", 1, "Erdformung",
      "Als Aktion formst du Erde oder Stein in einem Würfel von 1,5 Metern Kantenlänge, den du berührst: Du kannst ihn erweichen, härten, glätten oder eine einfache Form hineinarbeiten."],
    ["homebrew-sculptor", "", 1, "Zauberwirken",
      "Du wirkst Zauber, die Stein und Erde bewegen. Weisheit ist dein Zauberattribut: Zauberrettungswurf-SG 8 + Übungsbonus + Weisheitsmodifikator."],
    ["homebrew-sculptor", "", 2, "Steinkonstrukt (klein)",
      "Als Aktion erschaffst du aus vorhandenem Stein einen kleinen Diener mit 15 Trefferpunkten, Rüstungsklasse 15 und einem Schlagangriff für 1W8 + dein Weisheitsmodifikator. Er hält eine Stunde. Einmal je lange Rast."],
    ["homebrew-scholar", "", 1, "Feldmanöver",
      "Du kennst zwei Manöver aus der Liste des Kampfmeisters und hast zwei Überlegenheitswürfel (W6), die nach einer kurzen oder langen Rast zurückkommen."],
    ["homebrew-scholar", "", 1, "Taktisches Wissen",
      "Du bist in zwei Wissensfertigkeiten deiner Wahl geübt, und dein Übungsbonus zählt bei einer davon doppelt."],
    ["homebrew-scholar", "", 2, "Vertiefte Spezialisierung",
      "Du wählst ein Fachgebiet. Bei Proben darin kannst du deine Intelligenz statt des sonst geforderten Attributs verwenden."],
    ["homebrew-craftsman-class", "", 1, "Feldreparatur",
      "In zehn Minuten setzt du einen beschädigten Gegenstand instand oder gibst einer Rüstung bis zur nächsten langen Rast 1 Rüstungsklasse zurück, die sie durch Beschädigung verloren hat."],
    ["homebrew-craftsman-class", "", 1, "Improvisierte Waffenmeisterschaft",
      "Du bist mit improvisierten Waffen geübt und verursachst mit ihnen 1W8 statt 1W4 Schaden."],
    ["homebrew-craftsman-class", "", 2, "Werkzeugarsenal",
      "Du bist mit drei Handwerkszeugen deiner Wahl geübt und trägst sie so verstaut, dass du eines als Bonusaktion in die Hand bekommst."],
    ["homebrew-witch", "", 1, "Hexenzeichen",
      "Als Bonusaktion zeichnest du ein Mal auf eine sichtbare Kreatur in 18 Metern. Bis zum Ende deines nächsten Zuges hat sie Nachteil auf ihren nächsten Rettungswurf gegen deine Zauber. Anwendungen gleich deinem Übungsbonus je lange Rast."],
    ["homebrew-witch", "", 1, "Vertrauter",
      "Du hast einen Vertrauten wie durch den Zauber Vertrauten finden, ohne dafür einen Zauberplatz oder Material zu brauchen. Stirbt er, rufst du ihn nach einer langen Rast zurück."],
    ["homebrew-witch", "", 2, "Fluchweben",
      "Du kennst drei Flüche. Als Aktion belegst du eine Kreatur damit, die einen Weisheitsrettungswurf gegen 8 + Übungsbonus + Charismamodifikator ablegt. Sie hält eine Minute; einmal je kurze oder lange Rast."],
    ["homebrew-merchant-class", "", 1, "Handelsgespür",
      "Du erkennst den Wert eines Gegenstands auf den ersten Blick und hast Vorteil auf Charismaproben beim Feilschen."],
    ["homebrew-merchant-class", "", 1, "Sofortangebot",
      "Als Aktion machst du einer Kreatur, die dich versteht, ein Angebot. Sie muss einen Weisheitsrettungswurf gegen 8 + Übungsbonus + Charismamodifikator bestehen oder kann bis zum Ende deines nächsten Zuges dich nicht angreifen. Einmal je kurze oder lange Rast."],
    ["homebrew-merchant-class", "", 2, "Vertragsbindung",
      "Du schließt mit einer einwilligenden Kreatur einen Pakt. Solange ihr beide ihn haltet, könnt ihr über beliebige Entfernung auf derselben Ebene je einmal am Tag miteinander sprechen."],
    ["homebrew-warlord", "", 1, "Kampfbefehl",
      "Als Bonusaktion befiehlst du einem Verbündeten, der dich hört: Er darf sofort als Reaktion einen Waffenangriff führen. Anwendungen gleich deinem Übungsbonus je lange Rast."],
    ["homebrew-warlord", "", 1, "Taktisches Auge",
      "Du und alle Verbündeten in 9 Metern haben Vorteil auf Initiativewürfe, solange du bei Bewusstsein bist."],
    ["homebrew-warlord", "", 2, "Anführer-Manöver",
      "Du kennst drei Manöver aus der Liste des Kampfmeisters und hast vier Überlegenheitswürfel (W8), die nach einer kurzen oder langen Rast zurückkommen."],
    ["homebrew-magus", "", 1, "Zauberklinge",
      "Du kannst eine Waffe als Zauberfokus nutzen und deine Zauber durch sie hindurch wirken – auch solche mit Reichweite Berührung."],
    ["homebrew-magus", "", 1, "Zauberwirken",
      "Du wirkst Zauber aus der Magierliste. Intelligenz ist dein Zauberattribut: Zauberrettungswurf-SG 8 + Übungsbonus + Intelligenzmodifikator."],
    ["homebrew-magus", "", 2, "Zauberstoß",
      "Wirkst du einen Zaubertrick mit einer Aktion, kannst du als Bonusaktion einen Waffenangriff anhängen."],
    ["homebrew-mystic-gish", "", 1, "Grundlegende Disziplin",
      "Du wählst eine psionische Disziplin. Sie gibt dir einen Effekt, den du für Kraftpunkte auslösen kannst, und einen dauerhaften Vorteil."],
    ["homebrew-mystic-gish", "", 1, "Psionische Kraftpunkte",
      "Du hast Kraftpunkte gleich deiner doppelten Klassenstufe und bekommst sie nach einer langen Rast zurück. Je Effekt kannst du höchstens so viele Punkte einsetzen, wie dein Übungsbonus beträgt."],
    ["homebrew-mystic-gish", "", 2, "Kampfgeist",
      "Für 2 Kraftpunkte umgibst du dich eine Minute lang mit einem Kraftfeld: +1 Rüstungsklasse und deine Waffenangriffe verursachen 1W6 zusätzlichen psychischen Schaden."],
    ["homebrew-necromancer-class", "", 1, "Diener erwecken",
      "Als Aktion erweckst du einen Leichnam in 3 Metern zu einem Skelett oder Zombie unter deinem Befehl. Du kannst so viele Diener gleichzeitig führen, wie dein Intelligenzmodifikator beträgt; sie zerfallen nach 24 Stunden, wenn du sie nicht erneuerst."],
    ["homebrew-necromancer-class", "", 1, "Zauberwirken",
      "Du wirkst Zauber der Nekromantie. Intelligenz ist dein Zauberattribut: Zauberrettungswurf-SG 8 + Übungsbonus + Intelligenzmodifikator."],
    ["homebrew-necromancer-class", "", 2, "Lebensentzug",
      "Bringst du eine Kreatur mit einem Zauber auf 0 Trefferpunkte, erhältst du temporäre Trefferpunkte in Höhe des Grades des Zaubers plus deinem Intelligenzmodifikator."],
    ["homebrew-occultist", "", 1, "Riten-Wissen",
      "Du kannst jeden Zauber mit dem Vermerk „Ritual“ aus deiner Liste als Ritual wirken, auch ohne ihn vorbereitet zu haben – es dauert zehn Minuten länger."],
    ["homebrew-occultist", "", 1, "Zauberwirken",
      "Du wirkst Zauber aus alten Riten. Charisma ist dein Zauberattribut: Zauberrettungswurf-SG 8 + Übungsbonus + Charismamodifikator."],
    ["homebrew-occultist", "", 2, "Zweiter Ritus",
      "Du kannst zwei Rituale gleichzeitig aufrechterhalten, statt nur eines."],
    ["homebrew-psion", "", 1, "Psionische Kraft",
      "Du hast Psi-Punkte gleich deiner doppelten Klassenstufe und bekommst sie nach einer langen Rast zurück. Der Rettungswurf-SG gegen deine psionischen Effekte ist 8 + Übungsbonus + Intelligenzmodifikator."],
    ["homebrew-psion", "", 1, "Telepathie",
      "Du kannst mit jeder Kreatur in 18 Metern gedanklich sprechen, sofern ihr eine gemeinsame Sprache habt. Sie kann dir nur antworten, wenn sie selbst Telepathie beherrscht."],
    ["homebrew-psion", "", 2, "Psi-Disziplin",
      "Du wählst eine Disziplin, die dir mehrere Effekte gibt, für die du Psi-Punkte ausgibst. Auf höheren Stufen kommen weitere hinzu."],
    ["homebrew-gunslinger", "", 1, "Schnellzieher",
      "Du hast Vorteil auf Initiativewürfe, und im ersten Zug eines Kampfes kannst du eine Feuerwaffe als Teil deiner Aktion ziehen und laden."],
    ["homebrew-gunslinger", "", 1, "Trickschuss",
      "Du kennst zwei Trickschüsse. Triffst du mit einer Feuerwaffe, kannst du einen Grießwürfel (W6) ausgeben, um einen davon auszulösen. Du hast Grießwürfel gleich deinem Übungsbonus je lange Rast."],
    ["homebrew-gunslinger", "", 2, "Trefferserie",
      "Triffst du in einem Zug zweimal dieselbe Kreatur, erhältst du einen Grießwürfel zurück – höchstens einen je Zug."],
    ["homebrew-runekeeper", "", 1, "Runenschrift",
      "Du kennst drei Runen. Nach einer langen Rast schreibst du eine davon auf einen Gegenstand; sie verleiht ihm bis zur nächsten langen Rast ihre Wirkung."],
    ["homebrew-runekeeper", "", 1, "Zauberwirken",
      "Du wirkst Zauber, indem du Runen in die Luft zeichnest. Intelligenz ist dein Zauberattribut: Zauberrettungswurf-SG 8 + Übungsbonus + Intelligenzmodifikator."],
    ["homebrew-runekeeper", "", 2, "Runengebundene Waffe",
      "Du bindest eine Rune an eine Waffe. Sie zählt als magisch, und einmal je Zug fügst du 1W6 zusätzlichen Schaden der Art der Rune zu."],
    ["homebrew-shaman", "", 1, "Geistbindung",
      "Ein Geist begleitet dich. Als Bonusaktion rufst du ihn an einen sichtbaren Platz in 9 Metern; Verbündete in 3 Metern um ihn haben Vorteil auf ihren nächsten Rettungswurf."],
    ["homebrew-shaman", "", 1, "Zauberwirken",
      "Du wirkst Zauber, die dir die Geister eingeben. Weisheit ist dein Zauberattribut: Zauberrettungswurf-SG 8 + Übungsbonus + Weisheitsmodifikator."],
    ["homebrew-shaman", "", 2, "Pfadwahl",
      "Du wählst den Pfad deiner Geister. Er gibt dir zusätzliche Zauber, die immer vorbereitet sind, und weitere Merkmale auf höheren Stufen."],
    ["homebrew-beastmaster-class", "", 1, "Tierbindung",
      "Ein Tier mit einem Herausforderungsgrad von höchstens 1/4 ist dein Gefährte. Es handelt in deiner Initiative, hat Trefferpunkte gleich deinem vierfachen Klassenlevel und addiert deinen Übungsbonus auf Rüstungsklasse, Angriffe, Schaden, Rettungswürfe und geübte Fertigkeiten."],
    ["homebrew-beastmaster-class", "", 1, "Wilder Befehl",
      "Als Bonusaktion befiehlst du deinem Gefährten eine Aktion. Ohne Befehl greift er nicht an, verteidigt sich aber."],
    ["homebrew-beastmaster-class", "", 2, "Symbiotischer Kampf",
      "Greift ihr dieselbe Kreatur an, habt ihr beide Vorteil auf eure Angriffswürfe gegen sie."],
    ["homebrew-dancer", "", 1, "Fließende Bewegung",
      "Solange du keine Rüstung trägst, ist deine Rüstungsklasse 10 + Geschicklichkeitsmodifikator + Charismamodifikator, und Gelegenheitsangriffe gegen dich haben Nachteil."],
    ["homebrew-dancer", "", 1, "Kampftanz",
      "Als Bonusaktion beginnst du einen Tanz, der eine Minute anhält. Du wählst eine Form, die dir und Verbündeten in 3 Metern einen Vorteil gibt. Anwendungen gleich deinem Übungsbonus je lange Rast."],
    ["homebrew-dancer", "", 2, "Tanzform wechseln",
      "Du kannst als Bonusaktion die Form deines Kampftanzes wechseln, ohne ihn neu beginnen zu müssen."],
    ["homebrew-tinkerer", "", 1, "Improvisierte Erfindung",
      "In zehn Minuten baust du aus Kleinteilen ein Gerät, das eine einfache Aufgabe erfüllt. Es hält eine Stunde oder bis zum ersten Einsatz."],
    ["homebrew-tinkerer", "", 1, "Mechanischer Begleiter",
      "Du hast einen selbstgebauten Begleiter mit 5 × Klassenstufe Trefferpunkten, Rüstungsklasse 13 und einem Angriff für 1W6 + dein Intelligenzmodifikator. Bei 0 Trefferpunkten reparierst du ihn in einer Stunde."],
    ["homebrew-tinkerer", "", 2, "Fallenbau",
      "Du stellst in zehn Minuten eine Falle, die auslöst, wenn eine Kreatur sie berührt: Geschicklichkeitsrettungswurf gegen 8 + Übungsbonus + Intelligenzmodifikator oder 2W6 Schaden."],
    ["homebrew-vanguard", "", 1, "Aufmerksamer Verteidiger",
      "Als Reaktion kannst du einen Angriff auf einen Verbündeten in 1,5 Metern auf dich umlenken, wenn du einen Schild trägst."],
    ["homebrew-vanguard", "", 1, "Schildwall",
      "Trägst du einen Schild, gibt er dir 1 zusätzliche Rüstungsklasse, und du hast Vorteil auf Rettungswürfe gegen Effekte, die dich fortbewegen oder zu Boden werfen."],
    ["homebrew-vanguard", "", 2, "Bannerträger",
      "Du und alle Verbündeten in 3 Metern haben Vorteil auf Rettungswürfe gegen Verängstigung, solange du bei Bewusstsein bist."],
    ["homebrew-spellblade", "", 1, "Klingenzauber",
      "Du kannst Zauber mit Reichweite Berührung durch eine Waffe wirken, die du hältst, und dabei die Reichweite der Waffe nutzen."],
    ["homebrew-spellblade", "", 1, "Zauberwirken",
      "Du verbindest Schwertkunst mit Magie. Intelligenz ist dein Zauberattribut: Zauberrettungswurf-SG 8 + Übungsbonus + Intelligenzmodifikator."],
    ["homebrew-spellblade", "", 2, "Verwobener Schlag",
      "Triffst du mit einem Waffenangriff, kannst du einen Zauberplatz verbrauchen: 1W8 zusätzlicher Kraftschaden je Grad des Platzes."],
  ];

  let gesetzt = 0, verfehlt = [];
  for (const [slug, subName, stufe, name, text] of KLASSENTEXTE) {
    const cls = D.classes.find((c) => c.slug === slug);
    const traeger = subName ? (cls?.subclasses || []).find((s) => s.name === subName) : cls;
    if (setzeText(traeger, stufe, name, text)) gesetzt++;
    else verfehlt.push(`${slug}${subName ? "/" + subName : ""} St${stufe} ${name}`);
  }
  // Zum Nachsehen in der Konsole, falls sich ein Merkmalsname einmal aendert.
  D.klassentexte = { gesetzt, verfehlt };

  // --- Volksmerkmale ------------------------------------------------------
  // Die 110 verschiedenen Merkmale der Voelker stehen im Bestand als blosse
  // Namen ("Steinkundig", "Trance statt Schlaf"). Wer nicht schon weiss, was
  // sie bedeuten, erfaehrt es nirgends. Homebrew-Merkmale tragen ihre
  // Erklaerung meist in Klammern hinter sich und brauchen nichts weiter;
  // hier stehen die uebrigen.
  const MERKMALSTEXTE = {
    "Trance statt Schlaf": "Elfen schlafen nicht. Sie verbringen vier Stunden täglich in einer halbwachen Meditation und sind danach so erholt wie ein Mensch nach acht Stunden Schlaf.",
    "Kein Schlafbedarf": "Du brauchst keinen Schlaf. Für eine lange Rast genügen sechs Stunden ruhiger, wacher Tätigkeit.",
    "Steinkundig": "Bei Intelligenzproben zu Steinmetzarbeit gilt dein Übungsbonus doppelt – du erkennst Herkunft und Machart eines Mauerwerks auf einen Blick.",
    "Zwergische Waffenübung": "Du bist geübt im Umgang mit Streitaxt, Handaxt, Wurfhammer und Kriegshammer.",
    "Zwergische Rüstungsübung": "Du bist geübt im Tragen leichter und mittlerer Rüstung.",
    "Zwergenzähigkeit (+1 TP pro Stufe)": "Dein Trefferpunktemaximum steigt um 1, und mit jeder weiteren Stufe um 1 mehr.",
    "Widerstandsfähigkeit gegen Gift": "Du hast Vorteil auf Rettungswürfe gegen Gift und Resistenz gegen Giftschaden.",
    "Giftresistenz": "Du hast Vorteil auf Rettungswürfe gegen Gift und Resistenz gegen Giftschaden.",
    "Scharfe Sinne (Übung in Wahrnehmung)": "Du bist in der Fertigkeit Wahrnehmung geübt.",
    "Feenblut (Vorteil gegen Bezauberung)": "Du hast Vorteil auf Rettungswürfe gegen Bezaubern, und Magie kann dich nicht in Schlaf versetzen.",
    "Feenabstammung (Vorteil gegen Bezauberung)": "Du hast Vorteil auf Rettungswürfe gegen Bezaubern, und Magie kann dich nicht in Schlaf versetzen.",
    "Maskierung in der Wildnis": "Du kannst versuchen dich zu verstecken, sobald dich Regen, fallender Schnee, Nebel, hohes Gras oder ähnliches natürliches Phänomen leicht verdeckt.",
    "Sonnenlichtempfindlichkeit": "Bei direktem Sonnenlicht hast du Nachteil auf Angriffswürfe und auf Wahrnehmungsproben, die auf Sehen beruhen.",
    "Halblingflinkheit": "Du kannst dich durch den Raum jeder Kreatur bewegen, die eine Größenklasse über dir liegt.",
    "Glücklich": "Würfelst du bei einem Angriffs-, Attributs- oder Rettungswurf eine 1, darfst du den Würfel neu werfen und musst das zweite Ergebnis nehmen.",
    "Glück (Wiederholung von 1en)": "Würfelst du bei einem Angriffs-, Attributs- oder Rettungswurf eine 1, darfst du den Würfel neu werfen und musst das zweite Ergebnis nehmen.",
    "Tapfer": "Du hast Vorteil auf Rettungswürfe gegen Verängstigung.",
    "Tapferkeit (Vorteil gegen Furcht)": "Du hast Vorteil auf Rettungswürfe gegen Verängstigung.",
    "Unauffällig (Verstecken hinter größeren Kreaturen)": "Du kannst dich auch dann verstecken, wenn dich nur eine Kreatur verdeckt, die mindestens eine Größenklasse über dir liegt.",
    "Erfindergeist": "Du bist im Umgang mit Handwerkszeug deiner Wahl geübt und stellst damit kleine mechanische Spielereien her.",
    "Bastler": "Du bist im Umgang mit Handwerkszeug geübt und kannst daraus in einer Stunde ein winziges Gerät bauen, das einen einfachen Zweck erfüllt.",
    "Gnomische List (Vorteil gegen Magie auf INT/WEI/CHA)": "Du hast Vorteil auf alle Rettungswürfe auf Intelligenz, Weisheit und Charisma gegen Magie.",
    "Bedrohliches Auftreten": "Du bist in der Fertigkeit Einschüchtern geübt.",
    "Unerbittliche Zähigkeit": "Fielest du auf 0 Trefferpunkte, ohne getötet zu werden, bleibt dir stattdessen 1 Trefferpunkt. Danach erst wieder nach einer langen Rast.",
    "Wilde Angriffe": "Erzielst du mit einer Nahkampfwaffe einen kritischen Treffer, wirfst du einen der Schadenswürfel ein weiteres Mal und zählst ihn dazu.",
    "Vielseitigkeit: +1 auf alle Attributswerte": "Jeder deiner sechs Attributswerte steigt um 1.",
    "Höllische Widerstandsfähigkeit (Feuerresistenz)": "Du hast Resistenz gegen Feuerschaden.",
    "Infernalisches Erbe (Zaubertricks)": "Du beherrschst den Zaubertrick Thaumaturgie. Ab Stufe 3 kannst du Höllischer Tadel einmal je lange Rast wirken, ab Stufe 5 Dunkelheit.",
    "Ein Zaubertrick der Zauberer-Klasse": "Du beherrschst einen Zaubertrick deiner Wahl aus der Zaubererliste. Intelligenz ist dein Zauberattribut dafür.",
    "Wasseratmung": "Du kannst sowohl Luft als auch Wasser atmen.",
    "Spinnenklettern": "Du kannst Wände und Decken entlangklettern, ohne die Hände zu benutzen, und behältst dabei deine Bewegungsrate.",
    "Klettern = Gehgeschwindigkeit": "Du hast eine Kletterbewegungsrate in Höhe deiner normalen Bewegungsrate.",
    // Merkmale der Simianer (js/data-races-homebrew.js).
    "Greifschwanz": "Dein Schwanz kann greifen. Du kannst mit ihm einen Gegenstand halten, ihn aufheben oder fallen lassen und dich an einem Ast festhalten. Für Angriffe, zum Tragen eines Schildes oder für Handgriffe, die Fingerfertigkeit verlangen, taugt er nicht.",
    "Trittsicher": "Du hast Vorteil auf Rettungswürfe und Attributswürfe dagegen, hingelegt oder weggestoßen zu werden, solange du auf den Beinen stehst oder dich festhalten kannst.",
    "Übung in Akrobatik": "Du bist in der Fertigkeit Akrobatik geübt.",
    "Sumpftarnung": "In Sumpf- und Moorgelände kannst du dich auch dann verstecken, wenn du nur leicht verdeckt bist.",
    "Unbeugsam (Vorteil gegen Erschöpfung)": "Du hast Vorteil auf Rettungswürfe gegen Erschöpfung.",
    "Zwei Attribute nach Wahl +1": "Zwei Attributswerte deiner Wahl steigen um je 1.",
    "Zwei Fertigkeiten nach Wahl": "Du bist in zwei Fertigkeiten deiner Wahl geübt.",
    // Merkmale des Menschen (Variante), siehe js/data-races-buecher.js.
    "Eine Fertigkeit nach Wahl": "Du bist in einer Fertigkeit deiner Wahl geübt.",
    // Merkmale des Schattenelfen (Shadar-kai), siehe js/data-races-buecher.js.
    "Nekrotische Resistenz": "Du hast Resistenz gegen nekrotischen Schaden.",
    "Segen der Rabenkönigin": "Als Bonusaktion kannst du dich bis zu 9 Meter weit an einen freien Ort teleportieren, den du sehen kannst. Du kannst das so oft nutzen, wie dein Übungsbonus beträgt, und erhältst alle Anwendungen nach einer langen Rast zurück. Ab Stufe 3 hast du außerdem bis zum Beginn deines nächsten Zuges Resistenz gegen jeden Schaden, sobald du dich auf diese Weise teleportierst.",
    "Ein Talent nach Wahl": "Du erhältst bereits auf Stufe 1 ein Talent deiner Wahl - sonst gibt es Talente erst auf den Steigerungsstufen deiner Klasse.",
    "Telepathie über kurze Distanz": "Du kannst mit einer Kreatur in 9 Metern gedanklich sprechen, sofern ihr eine gemeinsame Sprache habt. Sie kann dir nur antworten, wenn sie selbst Telepathie beherrscht.",
    "Kraftvoller Körperbau": "Beim Bestimmen deiner Tragkraft und dessen, was du schieben, ziehen oder heben kannst, zählst du als eine Größenklasse größer.",
    "Hornstoß-Angriff": "Deine Hörner sind eine Nahkampfwaffe: bei einem Treffer 1W6 + Stärkemodifikator Wuchtschaden.",
    "Magieresistenz gegen Bezauberung": "Du hast Vorteil auf Rettungswürfe gegen Bezaubern, und Magie kann dich nicht in Schlaf versetzen.",
    "Lichtempfindlichkeit": "Bei direktem Sonnenlicht hast du Nachteil auf Angriffswürfe und auf Wahrnehmungsproben, die auf Sehen beruhen.",
    "Blitzresistenz": "Du hast Resistenz gegen Blitzschaden.",
    "Zwergische Zähigkeit gegen Gift": "Du hast Vorteil auf Rettungswürfe gegen Gift und Resistenz gegen Giftschaden.",
    "Übung mit zwergischen Waffen": "Du bist geübt im Umgang mit Streitaxt, Handaxt, Wurfhammer und Kriegshammer.",
    "Steinkunde": "Bei Intelligenzproben zu Steinmetzarbeit gilt dein Übungsbonus doppelt.",
    "Übung in Einschüchtern": "Du bist in der Fertigkeit Einschüchtern geübt.",
    "Übung in Heimlichkeit": "Du bist in der Fertigkeit Heimlichkeit geübt.",
    "Schadensresistenz je nach Abstammung": "Du hast Resistenz gegen die Schadensart deiner drachischen Abstammung – dieselbe, die auch deine Odemwaffe verursacht.",

    // --- Nachtrag: die Merkmale der Stammvoelker ------------------------
    // Sie kamen mit js/data-races-extra.js dazu und formulieren dieselben
    // Faehigkeiten etwas anders als die Untervoelker - deshalb eigene
    // Schluessel statt einer Normalisierung, die zu leicht danebengreift.
    "Feenblut: Vorteil gegen Bezauberung, kein Zauberschlaf": "Du hast Vorteil auf Rettungswürfe gegen Bezaubern, und Magie kann dich nicht in Schlaf versetzen.",
    "Trance: vier Stunden Ruhe genügen": "Elfen schlafen nicht. Vier Stunden halbwacher Meditation ersetzen acht Stunden Schlaf.",
    "Geschärfte Sinne (Wahrnehmung)": "Du bist in der Fertigkeit Wahrnehmung geübt.",
    "Glücklich: eine 1 beim Angriff, Attributswurf oder Rettungswurf darf neu gewürfelt werden": "Würfelst du bei einem Angriffs-, Attributs- oder Rettungswurf eine 1, wirfst du den Würfel neu und nimmst das zweite Ergebnis – auch wenn es schlechter ist.",
    "Tapfer: Vorteil gegen Furcht": "Du hast Vorteil auf Rettungswürfe gegen Verängstigung.",
    "Halblingflinkheit: durch den Raum größerer Wesen bewegen": "Du kannst dich durch den Raum jeder Kreatur bewegen, die mindestens eine Größenklasse über dir liegt.",
    "Gnomische List: Vorteil bei INT-, WEI- und CHA-Rettungswürfen gegen Magie": "Du hast Vorteil auf alle Rettungswürfe auf Intelligenz, Weisheit und Charisma gegen Magie.",
    "Gnomische List (Vorteil bei INT-, WEI- und CHA-Rettungswürfen gegen Magie)": "Du hast Vorteil auf alle Rettungswürfe auf Intelligenz, Weisheit und Charisma gegen Magie.",

    // --- Dunkelelf und Waldgnom ----------------------------------------
    "Überlegene Dunkelsicht 36 m": "Du siehst in Dunkelheit bis 36 Meter weit, als wäre sie schwaches Licht – doppelt so weit wie andere Elfen, allerdings nur in Graustufen.",
    "Feenblut (Vorteil gegen Bezauberung, kein magischer Schlaf)": "Du hast Vorteil auf Rettungswürfe gegen Bezaubern, und Magie kann dich nicht in Schlaf versetzen.",
    "Sonnenempfindlichkeit: Nachteil bei Angriffen und Sichtproben im hellen Sonnenlicht": "Im hellen Sonnenlicht hast du Nachteil auf Angriffswürfe und auf Weisheitsproben (Wahrnehmung), die auf Sehen beruhen – dein Volk lebt seit Generationen ohne Sonne.",
    "Dunkelelfenmagie: Tanzende Lichter; ab Stufe 3 Feenfeuer, ab Stufe 5 Dunkelheit (je einmal pro langer Rast)": "Du beherrschst den Zaubertrick Tanzende Lichter. Ab Stufe 3 kannst du Feenfeuer, ab Stufe 5 zusätzlich Dunkelheit je einmal pro langer Rast wirken, ohne einen Zauberplatz zu verbrauchen. Charisma ist dein Zauberattribut dafür.",
    "Übung mit Rapier, Kurzschwert und Handarmbrust": "Du bist geübt im Umgang mit Rapier, Kurzschwert und Handarmbrust.",
    "Naturbegabter Illusionist: du beherrschst den Zaubertrick Kleinere Illusion (Intelligenz)": "Du beherrschst den Zaubertrick Kleinere Illusion. Intelligenz ist dein Zauberattribut dafür.",
    "Mit Tieren sprechen: du kannst kleinen Tieren einfache Gedanken mitteilen": "Du kannst dich über Laute und Gesten mit kleinen Tieren verständigen und ihnen einfache Gedanken mitteilen – Waldgnome behaupten, die Tiere antworteten auch.",

    // --- Homebrew-Voelker ----------------------------------------------
    "Netz weben (wie der Zauber Netz, 1x/Tag)": "Du kannst den Zauber Netz einmal je lange Rast wirken, ohne Materialkomponenten. Geschicklichkeit ist dein Zauberattribut dafür.",
    "Acht Augen (Vorteil gegen Blendung)": "Du hast Vorteil auf Rettungswürfe gegen Blenden – was ein Auge nicht sieht, sehen die sieben anderen.",
    "Naturtarnung (Vorteil beim Verstecken in Pflanzenbewuchs)": "In Unterholz, hohem Gras oder dichtem Blattwerk hast du Vorteil auf Geschicklichkeitsproben (Heimlichkeit).",
    "Wurzelgriff (schwer umzustoßen)": "Du hast Vorteil auf Rettungswürfe und Proben, mit denen du dem Umgestoßen- oder Fortbewegtwerden widerstehst, solange du auf Erdboden stehst.",
    "Photosynthese (reduzierter Nahrungsbedarf)": "Verbringst du am Tag zwei Stunden im Sonnenlicht, brauchst du nur die Hälfte der üblichen Nahrung.",
    "Vampirischer Biss (1W4 Nekroseschaden + Heilung)": "Dein Biss ist eine Nahkampfwaffe: 1W4 + Stärkemodifikator Nekroseschaden. Trifft er eine lebende Kreatur, erhältst du Trefferpunkte in Höhe des Schadenswürfels zurück. Einmal je kurze oder lange Rast.",
    "Kristallhaut (+1 Rüstungsklasse)": "Solange du keine Rüstung trägst, ist deine Rüstungsklasse 1 höher – die Kristalladern in deiner Haut fangen Hiebe ab.",
    "Lichtbrechung (Vorteil gegen Blenden)": "Du hast Vorteil auf Rettungswürfe gegen Blenden; grelles Licht bricht sich in deiner Haut, statt dich zu treffen.",
    "Funkelnder Schimmer (schwaches Licht im Nahbereich)": "Du gibst in einem Radius von 1,5 Metern schwaches Licht ab. Du kannst das Leuchten als Aktion an- und abstellen.",
    "Lautloser Flug (begrenzte Flugreichweite)": "Du hast eine Flugbewegungsrate von 9 Metern; in mittlerer oder schwerer Rüstung kannst du nicht fliegen. Dein Flug macht keinen Laut – Wahrnehmungsproben, dich fliegend zu hören, misslingen.",
    "Scharfe Krallen (1W4 Hiebschaden)": "Deine Krallen sind eine Nahkampfwaffe: 1W4 + Stärkemodifikator Hiebschaden.",
    "Feenflug (1x/Tag unsichtbar werden)": "Du kannst den Zauber Unsichtbarkeit einmal je lange Rast auf dich selbst wirken, ohne Materialkomponenten. Charisma ist dein Zauberattribut dafür.",
    "Weiter Sprung (verdoppelte Sprungweite)": "Deine Sprungweite und Sprunghöhe sind doppelt so groß wie üblich.",
    "Elementarerbe (wählbare Widerstandsfähigkeit)": "Du wählst bei der Erschaffung ein Element – Luft, Erde, Feuer oder Wasser. Du hast Resistenz gegen die zugehörige Schadensart: Blitz, Wucht, Feuer oder Kälte.",
    "Elementartrick (ein Zaubertrick nach Wahl des Elements)": "Du beherrschst einen Zaubertrick, der zu deinem Element passt: Schockgriff (Luft), Säurespritzer (Erde), Flammenhand (Feuer) oder Frostschlag (Wasser). Konstitution ist dein Zauberattribut dafür.",
    "Rudeltaktik (Vorteil bei Angriffen neben Verbündeten)": "Du hast Vorteil auf Angriffswürfe gegen eine Kreatur, wenn mindestens ein handlungsfähiger Verbündeter innerhalb von 1,5 Metern von ihr steht.",
    "Bisswaffe (1W4 Hiebschaden)": "Dein Gebiss ist eine Nahkampfwaffe: 1W4 + Stärkemodifikator Hiebschaden.",
    "Bisswaffe (1W4 Giftschaden)": "Deine Giftzähne sind eine Nahkampfwaffe: 1W4 + Stärkemodifikator Giftschaden.",
    "Fuchsfeuer (Zaubertrick Blendlicht)": "Du beherrschst den Zaubertrick Blendlicht. Charisma ist dein Zauberattribut dafür.",
    "Natürlicher Panzer (+1 Rüstungsklasse)": "Solange du keine Rüstung trägst, ist deine Rüstungsklasse 1 höher – dein Chitinpanzer zählt mit.",
    "Vierarmig (Vorteil bei Grapple/Werkzeugnutzung)": "Du hast vier Arme. Du hast Vorteil auf Proben, mit denen du eine Kreatur greifst oder festhältst, und kannst zwei Werkzeuge gleichzeitig führen.",
    "Kammergeist (Vorteil bei Fallen legen)": "Du hast Vorteil auf Proben, um Fallen zu bauen, zu verbergen oder zu entschärfen.",
    "Konstruktresilienz (Immunität gegen Gift)": "Du bist immun gegen Giftschaden und gegen den Zustand Vergiftet. Krankheiten können dir nichts anhaben.",
    "Integriertes Werkzeug (Übung in einem Handwerkszeug nach Wahl)": "In deinen Körper ist ein Handwerkszeug deiner Wahl eingelassen. Du bist damit geübt, und es lässt sich dir nicht abnehmen.",
    "Korallenhaut (Resistenz gegen Kälteschaden)": "Du hast Resistenz gegen Kälteschaden.",
    "Unheimliches Auftreten (Vorteil beim Einschüchtern)": "Du hast Vorteil auf Charismaproben (Einschüchtern) gegen Kreaturen, die dich sehen können – etwas an dir stimmt nicht, und das merkt jeder.",
    "Formwandel (Beine ↔ Fischschwanz)": "Als Aktion wandelst du deine Beine in einen Fischschwanz und zurück. Mit Schwanz hast du eine Schwimmbewegungsrate von 9 Metern und keine Gehbewegungsrate.",
    "Sporenwolke (kurzzeitig Blenden, 1x/Tag)": "Als Aktion stößt du eine Sporenwolke aus. Jede Kreatur innerhalb von 1,5 Metern muss einen Konstitutionsrettungswurf (SG 8 + Übungsbonus + Konstitutionsmodifikator) bestehen oder ist bis zum Ende deines nächsten Zuges blind. Einmal je lange Rast.",
    "Nagezähne (1W4 Hiebschaden)": "Deine Nagezähne sind eine Nahkampfwaffe: 1W4 + Stärkemodifikator Hiebschaden. Du kannst dich damit auch durch Holz und Seil nagen.",
    "Feenbund (Vorteil gegen alle Zaubersprüche)": "Du hast Vorteil auf Rettungswürfe gegen Zauber und andere magische Effekte.",
    "Hornstoß (1W6 Wuchtschaden)": "Deine Hörner sind eine Nahkampfwaffe: 1W6 + Stärkemodifikator Wuchtschaden.",
    "Schattenschritt (1x/Tag kurze Teleportation zwischen Schatten)": "Stehst du in Dämmerlicht oder Dunkelheit, kannst du dich als Bonusaktion bis zu 9 Meter weit an einen unbesetzten Platz teleportieren, den du sehen kannst und der ebenfalls im Halbdunkel liegt. Einmal je kurze oder lange Rast.",
    "Schlangenzunge (Vorteil beim Täuschen)": "Du hast Vorteil auf Charismaproben (Täuschen) – deine Stimme trägt einen Unterton, dem man glauben will.",
    "Krallenangriff (1W6 Hiebschaden)": "Deine Krallen sind eine Nahkampfwaffe: 1W6 + Stärkemodifikator Hiebschaden.",
    "Rätselgespür (Übung in Arkane Kunde oder Geschichte)": "Du bist in Arkane Kunde oder Geschichte geübt – deiner Wahl.",
    "Fliegen 9m (nur kurze Sprünge)": "Du hast eine Flugbewegungsrate von 9 Metern, kannst dich damit aber höchstens bis zum Ende deines Zuges in der Luft halten. Endet dein Zug in der Luft, stürzt du.",
    "Donnerschritt (kurzer Sprint als Bonusaktion)": "Als Bonusaktion bewegst du dich bis zu 4,5 Meter weit, ohne Gelegenheitsangriffe auszulösen. Einmal je kurze oder lange Rast.",
    "Statische Entladung (1W4 Blitzschaden bei Berührung, 1x/Tag)": "Trifft dich eine Kreatur innerhalb von 1,5 Metern mit einem Nahkampfangriff, kannst du als Reaktion 1W4 Blitzschaden verursachen. Einmal je kurze oder lange Rast.",
    "Rudelgeheul (Bonusaktion, stärkt Verbündete)": "Als Bonusaktion heulst du. Bis zu deinem Übungsbonus viele Verbündete, die dich hören, haben bis zum Ende deines nächsten Zuges Vorteil auf ihren nächsten Angriffswurf. Einmal je lange Rast.",
    "Hufangriff (1W6 Wuchtschaden)": "Deine Hufe sind eine Nahkampfwaffe: 1W6 + Stärkemodifikator Wuchtschaden.",
    "Ansturm (zusätzlicher Schaden nach 3m Bewegung)": "Bewegst du dich in einem Zug mindestens 9 Meter geradeaus und triffst danach mit einem Nahkampfangriff, verursachst du 1W6 zusätzlichen Schaden derselben Art.",
    "Vierbeiniger Stand (Vorteil gegen Umstoßen)": "Auf vier Beinen stehst du fester: Vorteil auf Rettungswürfe und Proben gegen Umgestoßenwerden.",
  };

  // Merkmale, die nur den Wert selbst nennen ("+2 Konstitution",
  // "Sprachen: Gemeinsprache und Zwergisch"). Sie stehen so bei den
  // Stammvoelkern und brauchen keine Erklaerung, sondern eine Einordnung.
  const STAMMVOLK_MUSTER = [
    [/^\+(\d+)\s+(Stärke|Geschicklichkeit|Konstitution|Intelligenz|Weisheit|Charisma)$/i,
      (m) => `Dein ${{ "stärke": "Stärkewert", "geschicklichkeit": "Geschicklichkeitswert", "konstitution": "Konstitutionswert",
        "intelligenz": "Intelligenzwert", "weisheit": "Weisheitswert", "charisma": "Charismawert" }[m[2].toLowerCase()]} steigt um ${m[1]}. `
        + "Das gilt für jedes Untervolk; welche weiteren Attribute dazukommen, entscheidet die Wahl des Untervolks."],
    [/^Sprachen:\s*(.+)$/i,
      (m) => `Du sprichst, liest und schreibst ${m[1]}.`],
  ];

  // Generische Merkmale mit Zahl im Namen: der Text bleibt derselbe, nur die
  // Entfernung wechselt. Ein Muster spart 25 fast gleiche Eintraege.
  const MUSTER = [
    [/^Dunkelsicht\s*([\d,]+)\s*m$/i, (m) => `Du siehst in Dunkelheit bis ${m[1]} Meter weit, als wäre sie schwaches Licht – allerdings nur in Graustufen.`],
    [/^Schwimmen\s*([\d,]+)\s*m$/i, (m) => `Du hast eine Schwimmbewegungsrate von ${m[1]} Metern.`],
    [/^Flug\s*([\d,]+)\s*m$/i, (m) => `Du hast eine Flugbewegungsrate von ${m[1]} Metern. In mittlerer oder schwerer Rüstung kannst du nicht fliegen.`],
  ];

  function merkmalsText(name) {
    const key = String(name || "").trim();
    if (MERKMALSTEXTE[key]) return MERKMALSTEXTE[key];
    // "Dunkelsicht 18m" und "Dunkelsicht 18 m" sind derselbe Eintrag.
    const eng = key.replace(/\s*m$/i, " m").replace(/\s+/g, " ");
    for (const [muster, bau] of [...MUSTER, ...STAMMVOLK_MUSTER]) {
      const treffer = muster.exec(eng);
      if (treffer) return bau(treffer);
    }
    return "";
  }
  D.merkmalsText = merkmalsText;

  // --- Odemwaffe des Drachengeborenen -----------------------------------
  // Der Trait stand als blosser Name in `traits`. Als Merkmal mit Text ist er
  // im Nachschlagen lesbar; die Abstammungstabelle liefert js/data-choices.js.
  const drache = D.races.find((r) => r.slug === "dragonborn");
  if (drache && Array.isArray(drache.traits)) {
    drache.odemwaffe = {
      text: "Statt eines Waffenangriffs speist du deinen Odem aus. Die Form (Kegel oder Linie), die Schadensart " +
        "und der Rettungswurf hängen von deiner drachischen Abstammung ab. Der SG ist **8 + Übungsbonus + " +
        "Konstitutionsmodifikator**. Bei bestandenem Rettungswurf gibt es halben Schaden. Der Schaden beträgt " +
        "**2W6**, ab Stufe 6 3W6, ab Stufe 11 4W6 und ab Stufe 16 5W6. Nach dem Einsatz brauchst du eine kurze " +
        "oder lange Rast, bis du erneut ausatmen kannst.",
    };
  }
  // --- Gegenstandsnamen ---------------------------------------------------
  // Ein einzelner Ausreisser aus dem generierten Bestand: der Quarterstaff
  // blieb halb uebersetzt stehen. Die Startausruestung der Klassen nennt ihn
  // bereits "Kampfstab", der Gegenstand selbst hiess "Quarterstab" - im
  // Assistenten passte damit die Ausruestungszeile nicht zum Gegenstand.
  const ITEMNAMEN = { "srd-weapon-quarterstaff": ["Kampfstab", "Quarterstab"] };
  for (const item of D.items || []) {
    const eintrag = ITEMNAMEN[item.slug];
    if (!eintrag || item.name !== eintrag[1]) continue;
    item.name = eintrag[0];
    item.aliases = [...new Set([...(item.aliases || []), eintrag[1]])];
  }
})();
