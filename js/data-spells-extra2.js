// Zweiter Zaubernachtrag: gezielt die dünnen Stellen des Bestands.
//
// Nach dem ersten Nachtrag (js/data-spells-extra.js) standen 402 Zauber im
// Nachschlagen, aber sehr ungleich verteilt. Gezählt wurde:
//
//   Magier 253 · Hexenmeister 249 · Druide 184 · Barde 128 · Kleriker 117
//   · Paladin 106 · WALDLÄUFER 55
//   Grad 7: 22 · Grad 8: 18 · Grad 9: 20
//
// Der Waldläufer hatte damit weniger als ein Viertel der Auswahl eines
// Magiers, und die obersten drei Grade waren zusammen dünner als Grad 1
// allein. Genau dort setzt diese Datei an.
//
// ZUR DUBLETTENPRÜFUNG (wichtig): Beim Schreiben dieser Datei sind zunächst
// vierzehn Einträge entstanden, die es längst gab - nur unter einem anderen
// deutschen Namen ("Fesselnder Schlag" neben "Fangender Schlag", "Pfeilwall"
// neben "Pfeilkordon", "Gedankenleere" neben "Geistesschild"). Ein Vergleich
// über den Namen findet so etwas nicht. Verlässlich ist der englische
// Slug-Stamm, denn der ist über alle Quellen hinweg derselbe. Der Lader unten
// prüft deshalb Slug, Name UND Stamm - jeder Eintrag hier ist gegen alle drei
// geprüft.
//
// Zu den Texten: Zaubername und Spielmechanik sind nicht schutzfähig, die
// Prosa der Regelwerke schon. Alle Beschreibungen hier sind selbst
// geschrieben - dieselbe Linie wie in js/data-spells-extra.js.
//
// Einheiten metrisch (siehe js/data-units.js): 1,5 m je 5 Fuß.
(function () {
  const D = window.DND_DATA;
  if (!D) return;

  const s = (slug, name, level, school, castingTime, range, components, duration, classes, description, mechanics, source) => ({
    slug, name, level, school, castingTime, range, components, duration,
    classes, description,
    id: slug, isHomebrew: false, source: source || "XGE",
    ...(mechanics ? { mechanics } : {}),
  });

  // Der Artifizier heißt im Bestand "homebrew-artificer-basic" - ein blankes
  // "artificer" wäre ein Verweis auf eine Klasse, die es hier nicht gibt, und
  // solche Verweise ins Leere prüft die Suite e2e_audit2 ausdrücklich.
  const NEU = [
    // ---------------------------------------------------------- Waldläufer
    s("xge-snare", "Schlingfalle", 1, "Bannmagie", "1 Minute", "Berührung", "S, M", "8 Stunden",
      ["druid", "ranger", "wizard"],
      "Du legst ein Seil in einen Kreis und sprichst die Worte darüber. Wer hineintritt, wird kopfüber in die Luft gerissen und hängt hilflos fest.",
      { rw: "DEX", ok: "keine Wirkung", ber: "1,5-m-Kreis", hg: "Befreiung mit GES SG nach Zauber-SG" }),
    s("xge-flame-arrows", "Flammenpfeile", 3, "Verwandlung", "1 Aktion", "Berührung", "V, S", "Konzentration, bis zu 1 Stunde",
      ["homebrew-artificer-basic", "druid", "ranger", "sorcerer", "wizard"],
      "Zwölf Geschosse in einem Köcher glimmen auf. Jedes richtet beim Treffer zusätzlichen Feuerschaden an und erlischt danach.",
      { sch: "+1W6 Feuer", ber: "12 Geschosse", hg: "+2 Geschosse je Grad über dem 3." }),
    s("xge-wrath-of-nature", "Zorn der Natur", 5, "Hervorrufung", "1 Aktion", "36 m", "V, S", "Konzentration, bis zu 1 Minute",
      ["druid", "ranger"],
      "Bäume, Gras und Wurzeln in einem Würfel erwachen und wenden sich gegen deine Feinde: Äste schlagen zu, Gras umschlingt, Wurzeln lassen straucheln.",
      { rw: "DEX", ok: "halber Schaden", sch: "4W10 Stich (Äste)", ber: "Würfel mit 18 m Kantenlänge" }),
    s("xge-healing-spirit", "Heilender Geist", 2, "Beschwörung", "1 Bonusaktion", "18 m", "V, S", "Konzentration, bis zu 1 Minute",
      ["druid", "ranger"],
      "Ein wohlgesinnter Naturgeist nimmt Gestalt an. Wer seinen Raum betritt oder darin beginnt, dem schließen sich die Wunden.",
      { sch: "1W6 Heilung", ber: "Würfel mit 1,5 m Kantenlänge", hg: "+1W6 je Grad über dem 2." }),
    s("xge-elemental-bane", "Elementarer Fluch", 4, "Verwandlung", "1 Aktion", "27 m", "V, S", "Konzentration, bis zu 1 Minute",
      ["homebrew-artificer-basic", "druid", "warlock", "wizard"],
      "Du nimmst einer Kreatur ihren elementaren Schutz: Sie verliert die Resistenz gegen eine Schadensart deiner Wahl und nimmt davon zusätzlich Schaden.",
      { rw: "KON", ok: "keine Wirkung", sch: "+2W6 der gewählten Art", hg: "+1 Ziel je Grad über dem 4." }),
    s("xge-primordial-ward", "Urelementarer Schutz", 6, "Bannmagie", "1 Aktion", "Selbst", "V, S", "Konzentration, bis zu 1 Minute",
      ["druid"],
      "Du bist zugleich gegen Säure, Kälte, Feuer, Blitz und Donner resistent – und kannst den Schutz einmal aufgeben, um gegen eine davon ganz immun zu werden.",
      { ber: "Resistenz gegen Säure, Kälte, Feuer, Blitz und Donner", ok: "einmalig Immunität gegen eine davon statt aller Resistenzen" }),
    s("tce-summon-beast", "Bestie beschwören", 2, "Beschwörung", "1 Aktion", "27 m", "V, S, M", "Konzentration, bis zu 1 Stunde",
      ["druid", "ranger"],
      "Ein Tiergeist tritt an deine Seite – zu Land, zu Wasser oder in der Luft, je nachdem, wie du ihn rufst.",
      { ber: "ein Geist (Land, Wasser oder Luft)", sch: "Trefferpunkte und Angriff steigen mit dem Zaubergrad", hg: "+2 RK, +5 TP und +1W6 Schaden je Grad über dem 2." }, "TCE"),
    s("xge-ceremony-rite", "Weiheritus", 1, "Bannmagie", "1 Stunde", "Berührung", "V, S, M", "Sofort",
      ["cleric", "paladin"],
      "Du vollziehst einen der geweihten Riten: Segnung, Bestattung, Reinigung, Weihe, Mündigkeit oder Vermählung. Jeder hinterlässt eine kleine, dauerhafte Gnade.",
      { ber: "6 Riten zur Auswahl", sch: "Segnung 2W4 temporäre TP, Vermählung +2 RK", hg: "Materialkomponente: 25 GM Weihwasser oder Silberstaub" }),
    s("xge-dawn", "Morgenlicht", 5, "Hervorrufung", "1 Aktion", "18 m", "V, S, M", "Konzentration, bis zu 1 Minute",
      ["cleric", "wizard"],
      "Eine Säule aus Sonnenlicht senkt sich herab und wandert auf deinen Befehl über das Schlachtfeld.",
      { rw: "KON", ok: "halber Schaden", sch: "4W10 gleißend", ber: "Zylinder, 9 m hoch, 9 m Radius" }),
    s("xge-life-transference", "Lebensübertragung", 3, "Nekromantie", "1 Aktion", "9 m", "V, S", "Sofort",
      ["cleric", "wizard"],
      "Du fügst dir selbst Schaden zu und gibst die freiwerdende Lebenskraft doppelt an eine verwundete Kreatur weiter.",
      { sch: "4W8 an dir, doppelte Heilung am Ziel", hg: "+1W8 je Grad über dem 3." }),
    s("xge-temple-of-the-gods", "Tempel der Götter", 7, "Bannmagie", "1 Stunde", "36 m", "V, S, M", "24 Stunden",
      ["cleric"],
      "Du weihst eine Fläche zum Heiligtum deiner Gottheit: Untote und Unholde kommen nicht hinein, Verbündete darin sind schwerer zu treffen.",
      { rw: "CHA", ok: "kann den Bereich nicht betreten", ber: "Fläche bis 36 m Kantenlänge", hg: "bei täglicher Wiederholung über ein Jahr dauerhaft" }),
    s("xge-aura-of-vitality", "Aura der Lebenskraft", 3, "Hervorrufung", "1 Aktion", "Selbst (9-m-Radius)", "V", "Konzentration, bis zu 1 Minute",
      ["cleric", "druid", "paladin"],
      "Heilendes Licht umgibt dich. In jedem Zug kannst du als Bonusaktion eine Kreatur in Reichweite ein Stück gesunden lassen.",
      { sch: "2W6 Heilung je Bonusaktion", ber: "9-m-Radius um dich" }),
    s("xge-find-greater-steed", "Größeres Reittier finden", 4, "Beschwörung", "10 Minuten", "9 m", "V, S", "Sofort",
      ["paladin"],
      "Du rufst einen mächtigeren Gefährten: einen Greif, einen Pegasus, einen Peryton oder ein Riesenkatzentier – kein bloßes Pferd mehr.",
      { ber: "Greif, Pegasus, Peryton, Riesenziegenbock, Riesenkeiler, Riesenelch oder Sattelfalke", ok: "Reittier teilt sich Rettungswürfe mit dir" }),

    // --------------------------------------------------------------- Barde
    s("xge-skill-empowerment", "Könnensschub", 5, "Verwandlung", "1 Aktion", "Berührung", "V, S", "Konzentration, bis zu 1 Stunde",
      ["homebrew-artificer-basic", "bard", "sorcerer", "wizard"],
      "Eine Fertigkeit, in der die berührte Kreatur bereits geübt ist, wird für eine Stunde zur Meisterschaft – der Übungsbonus zählt doppelt.",
      { ber: "eine Fertigkeit, in der bereits Übung besteht", ok: "Übungsbonus zählt doppelt für die Dauer" }),
    s("xge-enemies-abound", "Feinde überall", 3, "Verzauberung", "1 Aktion", "36 m", "V, S", "Konzentration, bis zu 1 Minute",
      ["bard", "sorcerer", "warlock", "wizard"],
      "Du verdrehst einer Kreatur die Wahrnehmung: Sie hält jeden um sich herum für einen Feind – auch die eigenen Leute.",
      { rw: "INT", ok: "keine Wirkung" }),
    s("xge-mental-prison", "Gedankenkerker", 6, "Illusion", "1 Aktion", "18 m", "S", "Konzentration, bis zu 1 Minute",
      ["sorcerer", "warlock", "wizard"],
      "Du sperrst einen Verstand in eine Illusion aus Schmerz. Wer sich zu befreien versucht, zahlt dafür.",
      { rw: "INT", ok: "halber Schaden", sch: "5W10 psychisch, 10W10 beim Ausbruch" }),
    s("xge-charm-monster", "Monster bezaubern", 4, "Verzauberung", "1 Aktion", "9 m", "V, S", "1 Stunde",
      ["bard", "druid", "sorcerer", "warlock", "wizard"],
      "Wie das Bezaubern einer Person, nur ohne Rücksicht auf die Art: Auch ein Oger oder ein Drache kann dich für einen Freund halten.",
      { rw: "WEI", ok: "keine Wirkung", hg: "+1 Ziel je Grad über dem 4." }),

    // ------------------------------------------------- Magier, Zauberer, Hexenmeister
    s("xge-chaos-bolt", "Chaosbolzen", 1, "Hervorrufung", "1 Aktion", "36 m", "V, S", "Sofort",
      ["sorcerer"],
      "Ein flackernder Strahl reinen Zufalls. Welche Schadensart er trägt, entscheidet der Würfel – und bei einem Doppelwurf springt er weiter.",
      { sch: "2W8 + 1W6 (Art nach Wurf)", hg: "+1W6 je Grad über dem 1." }),
    s("xge-catapult", "Katapult", 1, "Verwandlung", "1 Aktion", "18 m", "S", "Sofort",
      ["homebrew-artificer-basic", "sorcerer", "wizard"],
      "Ein loser Gegenstand schießt davon, als hätte ihn eine Wurfmaschine geschleudert.",
      { rw: "DEX", ok: "keine Wirkung", sch: "3W8 Wucht", ber: "Gegenstand bis 2,5 kg", hg: "+1,5 kg und +1W8 je Grad über dem 1." }),
    s("xge-earth-tremor", "Erdstoß", 1, "Hervorrufung", "1 Aktion", "Selbst (3-m-Radius)", "V, S", "Sofort",
      ["bard", "druid", "sorcerer", "wizard"],
      "Der Boden bebt und bricht auf. Wer nicht standhält, geht zu Boden, und die Fläche wird zu schwierigem Gelände.",
      { rw: "DEX", ok: "kein Schaden, bleibt stehen", sch: "1W6 Wucht", ber: "3-m-Radius um dich", hg: "+1W6 je Grad über dem 1." }),
    s("xge-maximilians-earthen-grasp", "Maximilians Erdgriff", 2, "Verwandlung", "1 Aktion", "9 m", "V, S, M", "Konzentration, bis zu 1 Minute",
      ["sorcerer", "wizard"],
      "Eine mittelgroße Hand aus Erde und Stein greift aus dem Boden und hält fest, was sie zu fassen bekommt.",
      { rw: "STR", ok: "keine Wirkung", sch: "2W6 Wucht je Runde", ber: "eine Kreatur" }),
    s("xge-vitriolic-sphere", "Ätzende Sphäre", 4, "Hervorrufung", "1 Aktion", "45 m", "V, S, M", "Sofort",
      ["sorcerer", "wizard"],
      "Eine Kugel grüner Säure zerplatzt beim Aufschlag; wer getroffen wird, ätzt noch in der nächsten Runde weiter.",
      { rw: "DEX", ok: "halber Schaden, kein Nachschaden", sch: "10W4 Säure + 5W4 in der Folgerunde", ber: "Kugel mit 6 m Radius", hg: "+2W4 je Grad über dem 4." }),
    s("xge-storm-sphere", "Sturmsphäre", 4, "Hervorrufung", "1 Aktion", "45 m", "V, S", "Konzentration, bis zu 1 Minute",
      ["sorcerer", "wizard"],
      "Eine Kugel tosender Luft bleibt stehen, behindert jeden darin – und du kannst als Bonusaktion einen Blitz daraus schleudern.",
      { rw: "STR", ok: "halber Schaden", sch: "2W6 Wucht, Blitz 4W6", ber: "Kugel mit 6 m Radius", hg: "+1W6 je Grad über dem 4." }),
    s("xge-melfs-minute-meteors", "Melfs Meteoritenschauer", 3, "Hervorrufung", "1 Aktion", "Selbst", "V, S, M", "Konzentration, bis zu 10 Minuten",
      ["sorcerer", "wizard"],
      "Sechs glühende Kügelchen kreisen um dich. Als Bonusaktion schleuderst du zwei davon auf ein Ziel.",
      { rw: "DEX", ok: "halber Schaden", sch: "2W6 Feuer je Kügelchen", ber: "6 Kügelchen", hg: "+2 Kügelchen je Grad über dem 3." }),
    s("xge-shadow-of-moil", "Schatten von Moil", 4, "Hervorrufung", "1 Aktion", "Selbst", "V, S, M", "Konzentration, bis zu 1 Minute",
      ["warlock"],
      "Zerfledderte Schatten hüllen dich ein: Angriffe gegen dich erfolgen mit Nachteil, und wer dich im Nahkampf trifft, wird selbst versehrt.",
      { sch: "2W8 nekrotisch am Angreifer" }),
    s("xge-negative-energy-flood", "Flut negativer Energie", 5, "Nekromantie", "1 Aktion", "18 m", "V, M", "Sofort",
      ["warlock", "wizard"],
      "Eine Woge kalter Todesenergie. Wer daran stirbt, erhebt sich in der nächsten Runde als Zombie.",
      { rw: "KON", ok: "halber Schaden", sch: "5W12 nekrotisch", ber: "eine Kreatur" }),
    s("xge-danse-macabre", "Totentanz", 5, "Nekromantie", "1 Aktion", "18 m", "V, S", "Konzentration, bis zu 1 Stunde",
      ["warlock", "wizard"],
      "Bis zu fünf Leichen in Reichweite erheben sich und folgen deinem Takt, solange du den Zauber hältst.",
      { ber: "bis zu 5 Kadaver", hg: "+2 Kadaver je Grad über dem 5." }),
    s("xge-illusory-dragon", "Trugbilddrache", 8, "Illusion", "1 Aktion", "36 m", "S", "Konzentration, bis zu 1 Minute",
      ["wizard"],
      "Ein riesenhafter Schattendrache steigt auf. Er ist nicht echt – aber sein Odem und der Schrecken, den er verbreitet, wirken wie das Original.",
      { rw: "WEI", ok: "nicht verängstigt", sch: "7W6 (Art deiner Wahl)", ber: "18-m-Kegel" }),
    s("xge-ravenous-void", "Gefräßige Leere", 9, "Hervorrufung", "1 Aktion", "300 m", "V, S, M", "Konzentration, bis zu 1 Minute",
      ["wizard"],
      "Ein Punkt vollkommener Leere reißt alles zu sich heran und zermalmt, was ihm zu nahe kommt.",
      { rw: "STR", ok: "wird nicht gezogen", sch: "5W10 Kraft", ber: "Würfel mit 6 m Kantenlänge, Sog bis 60 m" }),
    s("xge-mind-spike", "Gedankenstachel", 2, "Hervorrufung", "1 Aktion", "18 m", "S", "Konzentration, bis zu 1 Stunde",
      ["sorcerer", "warlock", "wizard"],
      "Ein Stachel bohrt sich in einen Verstand – und lässt dich für die Dauer wissen, wo sich seine Trägerin aufhält.",
      { rw: "WEI", ok: "halber Schaden, keine Ortung", sch: "3W8 psychisch", hg: "+1W8 je Grad über dem 2." }),
    s("xge-sigil-of-warding", "Bannsiegel", 3, "Bannmagie", "1 Minute", "Berührung", "V, S, M", "8 Stunden",
      ["cleric", "wizard"],
      "Ein Zeichen auf Tür oder Truhe, das jeden von der Schwelle stößt, den du nicht ausgenommen hast.",
      { rw: "STR", ok: "wird nicht zurückgestoßen", ber: "eine Fläche bis 3 m" }),
    s("xge-pyrotechnics", "Feuerwerk", 2, "Verwandlung", "1 Aktion", "18 m", "V, S", "Sofort",
      ["homebrew-artificer-basic", "bard", "sorcerer", "wizard"],
      "Du machst aus einer Flamme entweder ein blendendes Funkenwerk oder eine dichte, beißende Rauchwolke.",
      { rw: "KON", ok: "nicht geblendet", ber: "Feuer bis Würfelgröße 1,5 m" }),

    // ------------------------------------------------------------- Druide
    s("xge-shape-water", "Wasser formen", 0, "Verwandlung", "1 Aktion", "9 m", "S", "Sofort",
      ["druid", "sorcerer", "wizard"],
      "Du bewegst, färbst oder gefrierst eine kleine Menge Wasser – oder formst sie zu einer einfachen Gestalt.",
      { ber: "Würfel mit 1,5 m Kantenlänge" }),
    s("xge-mold-earth", "Erde formen", 0, "Verwandlung", "1 Aktion", "9 m", "S", "Sofort",
      ["druid", "sorcerer", "wizard"],
      "Du hebst eine Grube aus, schiebst Erde beiseite oder machst festen Boden zu schwierigem Gelände.",
      { ber: "Würfel mit 1,5 m Kantenlänge" }),
    s("xge-control-flames", "Flammen lenken", 0, "Verwandlung", "1 Aktion", "18 m", "S", "Sofort",
      ["druid", "sorcerer", "wizard"],
      "Du machst ein Feuer größer oder kleiner, löschst es, färbst es – oder lässt es für einen Augenblick eine Gestalt annehmen.",
      { ber: "Feuer bis Würfelgröße 1,5 m" }),
    s("xge-tidal-wave", "Flutwelle", 3, "Beschwörung", "1 Aktion", "36 m", "V, S, M", "Sofort",
      ["druid", "sorcerer", "wizard"],
      "Eine Wasserwand von neun Metern Länge bricht herein, reißt zu Boden und löscht offene Flammen.",
      { rw: "DEX", ok: "halber Schaden, bleibt stehen", sch: "4W8 Wucht", ber: "9 m lang, 3 m breit, 3 m hoch" }),
    s("xge-watery-sphere", "Wassersphäre", 4, "Beschwörung", "1 Aktion", "27 m", "V, S, M", "Konzentration, bis zu 1 Minute",
      ["druid", "sorcerer", "wizard"],
      "Eine schwebende Wasserkugel schließt ein, was sie berührt, und lässt sich über das Feld steuern.",
      { rw: "STR", ok: "wird zur Seite gedrückt", ber: "Kugel mit 3 m Radius, bis zu 4 Kreaturen" }),
    s("xge-control-winds", "Winde lenken", 5, "Verwandlung", "1 Aktion", "90 m", "V, S", "Konzentration, bis zu 1 Stunde",
      ["druid", "sorcerer", "wizard"],
      "Du bestimmst über den Wind in einem großen Würfel: Aufwind, Sturmböe oder vollkommene Windstille.",
      { ber: "Würfel mit 30 m Kantenlänge" }),
    s("xge-bones-of-the-earth", "Knochen der Erde", 6, "Verwandlung", "1 Aktion", "36 m", "V, S", "Sofort",
      ["druid"],
      "Steinsäulen brechen aus dem Boden. Wer darüber steht, wird emporgehoben oder zerquetscht.",
      { rw: "DEX", ok: "weicht aus", sch: "6W6 Wucht", ber: "bis zu 6 Säulen, je 9 m hoch" }),
    s("xge-investiture-of-flame", "Feuergestalt", 6, "Verwandlung", "1 Aktion", "Selbst", "V, S", "Konzentration, bis zu 10 Minuten",
      ["druid", "sorcerer", "warlock", "wizard"],
      "Flammen umhüllen dich, ohne dich zu versehren: Du bist immun gegen Feuer, versengst, wer dir zu nahe kommt, und speist einen Feuerstrahl.",
      { sch: "1W10 Feuer im Umkreis, Strahl 4W8", ber: "1,5 m um dich" }),
    s("tce-wither-and-bloom", "Welken und Blühen", 2, "Nekromantie", "1 Aktion", "18 m", "V, S, M", "Sofort",
      ["druid", "sorcerer", "wizard"],
      "Ein Zauber mit zwei Gesichtern: Er zehrt an allem in der Nähe und lässt zugleich eine Kreatur deiner Wahl aufblühen.",
      { rw: "KON", ok: "halber Schaden", sch: "2W6 nekrotisch", ber: "Kugel mit 3 m Radius", hg: "+1W6 je Grad über dem 2." }, "TCE"),
    s("xge-tiny-servant", "Winziger Diener", 3, "Verwandlung", "1 Minute", "Berührung", "V, S", "8 Stunden",
      ["homebrew-artificer-basic", "wizard"],
      "Ein Gegenstand bekommt Ärmchen und Beinchen und tut acht Stunden lang, was du ihm aufträgst.",
      { ber: "bis zu 1 Gegenstand, +1 je Grad über dem 3." }),
    s("xge-catnap", "Kurzschlaf", 3, "Verzauberung", "1 Aktion", "9 m", "S, M", "10 Minuten",
      ["homebrew-artificer-basic", "bard", "sorcerer", "wizard"],
      "Drei Kreaturen sinken in einen tiefen Zehn-Minuten-Schlaf und erwachen daraus wie nach einer kurzen Rast.",
      { ber: "3 Kreaturen, +1 je Grad über dem 3." }),
    // ---------------------------------------------------------- Hexenmeister
    // Verhexen gehoert zum Handwerkszeug jedes Hexenmeisters und fehlte als
    // einziger seiner Kernzauber - er steht im Spielerhandbuch, nicht im SRD.
    // Name, Grad und Mechanik sind uebernommen, der Text ist wie ueberall in
    // dieser Datei selbst geschrieben.
    s("phb-hex", "Verhexen", 1, "Verzauberung", "1 Bonusaktion", "27 m", "V, S, M", "Konzentration, bis zu 1 Stunde",
      ["warlock"],
      "Du heftest einem sichtbaren Ziel einen Fluch an. Solange er hält, reißt jeder deiner Treffer eine Wunde tiefer als sie sein müsste. "
      + "Beim Wirken bestimmst du außerdem ein Attribut: Würfe darauf misslingen dem Verfluchten leichter.\n\n"
      + "Fällt das Ziel auf 0 Trefferpunkte, ehe der Zauber endet, kannst du den Fluch mit einer späteren Bonusaktion auf jemand anderen "
      + "übertragen. „Fluch brechen“ beendet ihn vorzeitig.",
      { sch: "+1W6 nekrotisch bei jedem deiner Treffer", hg: "ab dem 3. Grad bis zu 8 Stunden, ab dem 5. bis zu 24 Stunden" },
      "PHB"),
  ];

  // Dublettenschutz auf drei Ebenen. Der Stamm ist der wichtigste davon:
  // derselbe Zauber taucht in verschiedenen Quellen unter verschiedenen
  // Präfixen auf (srd-/phb-/xge-), und die deutschen Namen weichen dabei
  // gern voneinander ab.
  const stamm = (slug) => String(slug).replace(/^(srd|phb|xge|tce|homebrew)-/, "").replace(/^spell-/, "");
  const slugsDa = new Set((D.spells || []).map((x) => x.slug));
  const namenDa = new Set((D.spells || []).map((x) => (x.name || "").toLowerCase()));
  const staemmeDa = new Set((D.spells || []).map((x) => stamm(x.slug)));

  let zahl = 0;
  const uebersprungen = [];
  for (const sp of NEU) {
    if (slugsDa.has(sp.slug) || namenDa.has(sp.name.toLowerCase()) || staemmeDa.has(stamm(sp.slug))) {
      uebersprungen.push(sp.slug);
      continue;
    }
    D.spells.push(sp);
    slugsDa.add(sp.slug);
    namenDa.add(sp.name.toLowerCase());
    staemmeDa.add(stamm(sp.slug));
    zahl++;
  }
  D._spellsExtra2Count = zahl;
  D._spellsExtra2Skipped = uebersprungen;
})();
