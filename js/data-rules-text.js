// Regeltexte zum Nachschlagen: Zustände, Waffeneigenschaften und die
// Kurzregeln, die am Spieltisch am häufigsten gebraucht werden.
//
// Warum es diese Datei gibt: `DND_LIB.CONDITIONS` waren bislang 15 blanke
// Namen ohne Regeltext, und Waffeneigenschaften standen nur als freie Strings
// in `items[].stats.properties`. Wer "Bezaubert" oder "Vielseitig"
// nachschlagen wollte, fand nichts. `js/data.js` ist auto-generiert und wird
// nicht von Hand angefasst, deshalb liegt das hier als Overlay - genauso wie
// `js/data-srd-extra.js` es macht.
//
// Quelle: SRD 5.1, veröffentlicht unter CC-BY-4.0. Übersetzung ins Deutsche
// sinngemäß und regelgetreu.
window.DND_RULES_TEXT = (function () {
  const SRD = "SRD 5.1 (CC-BY-4.0)";

  const conditions = [
    {
      slug: "geblendet", name: "Geblendet",
      description: "- Eine geblendete Kreatur kann nicht sehen und verpatzt automatisch alle Attributswürfe, für die Sehen erforderlich ist.\n- Angriffswürfe gegen die Kreatur haben Vorteil, ihre eigenen Angriffswürfe haben Nachteil.",
    },
    {
      slug: "bezaubert", name: "Bezaubert",
      description: "- Eine bezauberte Kreatur kann den Bezauberer weder angreifen noch ihn mit schädlichen Fähigkeiten oder magischen Effekten ins Ziel nehmen.\n- Der Bezauberer hat Vorteil bei allen Attributswürfen für gesellschaftliche Interaktion mit der Kreatur.",
    },
    {
      slug: "taub", name: "Taub",
      description: "- Eine taube Kreatur kann nicht hören und verpatzt automatisch alle Attributswürfe, für die Hören erforderlich ist.",
    },
    {
      slug: "erschoepfung", name: "Erschöpfung",
      description: "Erschöpfung wird in sechs Stufen gemessen. Ein Effekt kann einer Kreatur eine oder mehrere Stufen geben. Die Wirkungen der Stufen sind kumulativ: Wer Stufe 2 hat, erleidet auch alles von Stufe 1.\n\n- **Stufe 1:** Nachteil bei Attributswürfen\n- **Stufe 2:** Bewegungsrate halbiert\n- **Stufe 3:** Nachteil bei Angriffswürfen und Rettungswürfen\n- **Stufe 4:** Trefferpunktemaximum halbiert\n- **Stufe 5:** Bewegungsrate auf 0 reduziert\n- **Stufe 6:** Tod\n\nEine lange Rast beseitigt eine Stufe Erschöpfung, sofern die Kreatur außerdem etwas zu essen und zu trinken hatte.",
    },
    {
      slug: "veraengstigt", name: "Verängstigt",
      description: "- Eine verängstigte Kreatur hat Nachteil bei Attributswürfen und Angriffswürfen, solange die Quelle ihrer Angst in Sichtweite ist.\n- Sie kann sich nicht freiwillig näher an die Quelle ihrer Angst heranbewegen.",
    },
    {
      slug: "gepackt", name: "Gepackt",
      description: "- Die Bewegungsrate einer gepackten Kreatur wird auf 0 gesetzt, und sie kann von keinem Bonus auf ihre Bewegungsrate profitieren.\n- Der Zustand endet, wenn der Packende handlungsunfähig wird.\n- Der Zustand endet außerdem, wenn ein Effekt die gepackte Kreatur aus der Reichweite des Packenden oder des packenden Effekts entfernt, etwa wenn sie durch den Zauber *Donnerwoge* weggeschleudert wird.",
    },
    {
      slug: "handlungsunfaehig", name: "Handlungsunfähig",
      description: "- Eine handlungsunfähige Kreatur kann weder Aktionen noch Reaktionen ausführen.",
    },
    {
      slug: "unsichtbar", name: "Unsichtbar",
      description: "- Eine unsichtbare Kreatur ist ohne Hilfe von Magie oder besonderen Sinnen nicht zu sehen. Für das Verstecken gilt sie als stark verschleiert: Ihre Position kann noch durch Geräusche oder Spuren verraten werden.\n- Angriffswürfe gegen die Kreatur haben Nachteil, ihre eigenen Angriffswürfe haben Vorteil.",
    },
    {
      slug: "paralysiert", name: "Paralysiert",
      description: "- Eine paralysierte Kreatur ist handlungsunfähig, kann sich nicht bewegen und nicht sprechen.\n- Sie verpatzt automatisch Rettungswürfe auf Stärke und Geschicklichkeit.\n- Angriffswürfe gegen die Kreatur haben Vorteil.\n- Jeder Angriff, der die Kreatur trifft, ist ein kritischer Treffer, wenn der Angreifer sich innerhalb von 1,5 Metern befindet.",
    },
    {
      slug: "versteinert", name: "Versteinert",
      description: "- Eine versteinerte Kreatur wird samt allen nichtmagischen Gegenständen, die sie trägt, in eine feste, unbelebte Substanz verwandelt, gewöhnlich Stein. Ihr Gewicht verzehnfacht sich, und sie hört auf zu altern.\n- Sie ist handlungsunfähig, kann sich nicht bewegen und nicht sprechen und ist sich ihrer Umgebung nicht bewusst.\n- Angriffswürfe gegen sie haben Vorteil.\n- Sie verpatzt automatisch Rettungswürfe auf Stärke und Geschicklichkeit.\n- Sie ist widerstandsfähig gegen jeglichen Schaden.\n- Sie ist immun gegen Gift und Krankheit, wobei ein bereits wirkendes Gift oder eine bereits wirkende Krankheit während der Versteinerung lediglich ausgesetzt ist.",
    },
    {
      slug: "vergiftet", name: "Vergiftet",
      description: "- Eine vergiftete Kreatur hat Nachteil bei Angriffswürfen und Attributswürfen.",
    },
    {
      slug: "liegend", name: "Liegend",
      description: "- Eine liegende Kreatur kann sich nur kriechend fortbewegen, sofern sie nicht zuerst aufsteht und damit den Zustand beendet.\n- Sie hat Nachteil bei Angriffswürfen.\n- Angriffswürfe gegen sie haben Vorteil, wenn der Angreifer sich innerhalb von 1,5 Metern befindet, sonst Nachteil.",
    },
    {
      slug: "festgesetzt", name: "Festgesetzt",
      description: "- Die Bewegungsrate einer festgesetzten Kreatur wird auf 0 gesetzt, und sie kann von keinem Bonus auf ihre Bewegungsrate profitieren.\n- Angriffswürfe gegen die Kreatur haben Vorteil, ihre eigenen Angriffswürfe haben Nachteil.\n- Sie hat Nachteil bei Rettungswürfen auf Geschicklichkeit.",
    },
    {
      slug: "betaeubt", name: "Betäubt",
      description: "- Eine betäubte Kreatur ist handlungsunfähig, kann sich nicht bewegen und nur stockend sprechen.\n- Sie verpatzt automatisch Rettungswürfe auf Stärke und Geschicklichkeit.\n- Angriffswürfe gegen sie haben Vorteil.",
    },
    {
      slug: "bewusstlos", name: "Bewusstlos",
      description: "- Eine bewusstlose Kreatur ist handlungsunfähig, kann sich nicht bewegen und nicht sprechen und ist sich ihrer Umgebung nicht bewusst.\n- Sie lässt fallen, was sie hält, und fällt hin.\n- Sie verpatzt automatisch Rettungswürfe auf Stärke und Geschicklichkeit.\n- Angriffswürfe gegen sie haben Vorteil.\n- Jeder Angriff, der sie trifft, ist ein kritischer Treffer, wenn der Angreifer sich innerhalb von 1,5 Metern befindet.",
    },
  ];

  const weaponProperties = [
    {
      slug: "finesse", name: "Finesse",
      description: "Beim Angriff mit einer Finesse-Waffe entscheidest du selbst, ob du Stärke oder Geschicklichkeit für Angriffs- und Schadenswurf verwendest. Für beide Würfe muss dasselbe Attribut benutzt werden.",
    },
    {
      slug: "schwer", name: "Schwer",
      description: "Kleine Kreaturen haben Nachteil bei Angriffswürfen mit schweren Waffen. Die Größe und das Gewicht einer solchen Waffe machen sie für eine kleine Kreatur zu unhandlich, um sie wirksam zu führen.",
    },
    {
      slug: "leicht", name: "Leicht",
      description: "Eine leichte Waffe ist klein und handlich und eignet sich damit für den Kampf mit zwei Waffen. Führst du in einer Hand eine leichte Nahkampfwaffe und greifst mit der Aktion Angriff an, kannst du als Bonusaktion einen zusätzlichen Angriff mit einer leichten Nahkampfwaffe in der anderen Hand ausführen. Der Schadensbonus dieses Angriffs enthält kein Attributsmodifikator, sofern dieser nicht negativ ist.",
    },
    {
      slug: "munition", name: "Munition",
      description: "Um mit einer Munitionswaffe anzugreifen, brauchst du passende Geschosse. Jeder Angriff verbraucht ein Stück Munition. Das Ziehen der Munition gehört zum Angriff. Nach dem Kampf kannst du die Hälfte der verschossenen Munition wieder einsammeln, wenn du eine Minute dafür aufwendest. Hast du keine Munition mehr und benutzt die Waffe im Nahkampf, gilt sie als improvisierte Waffe.",
    },
    {
      slug: "nachladen", name: "Nachladen",
      description: "Wegen der Ladezeit kannst du mit dieser Waffe pro Aktion, Bonusaktion oder Reaktion nur die angegebene Anzahl an Geschossen abfeuern - unabhängig davon, wie viele Angriffe du normalerweise ausführen dürftest.",
    },
    {
      slug: "reichweite", name: "Reichweite",
      description: "Eine Waffe mit Reichweite erhöht die Distanz, auf die du mit ihr Nahkampfangriffe ausführen kannst, um 1,5 Meter. Das gilt auch für Gelegenheitsangriffe.",
    },
    {
      slug: "wurfwaffe", name: "Wurfwaffe",
      description: "Eine Wurfwaffe kannst du werfen, um einen Fernkampfangriff auszuführen. Ist es eine Nahkampfwaffe, verwendest du dasselbe Attribut wie beim Nahkampfangriff. Wirfst du zum Beispiel ein Handbeil, benutzt du Stärke; bei einem Dolch kannst du Stärke oder Geschicklichkeit nehmen, weil er Finesse hat.",
    },
    {
      slug: "zweihaendig", name: "Zweihändig",
      description: "Diese Waffe erfordert beim Angriff beide Hände.",
    },
    {
      slug: "vielseitig", name: "Vielseitig",
      description: "Eine vielseitige Waffe kann ein- oder zweihändig geführt werden. Der in Klammern angegebene Schadenswurf gilt, wenn die Waffe zweihändig für einen Nahkampfangriff benutzt wird.",
    },
    {
      slug: "moenchswaffe", name: "Mönchswaffe",
      description: "Mönche können mit dieser Waffe ihre Kampfkunst-Merkmale nutzen: Sie dürfen Geschicklichkeit statt Stärke verwenden, den Kampfkunst-Schadenswürfel anstelle des normalen Schadens werfen und nach einem Angriff mit ihr als Bonusaktion einen waffenlosen Schlag ausführen. Zu den Mönchswaffen zählen Handgemenge, Einfache Nahkampfwaffen sowie Kurzschwerter - sofern sie nicht die Eigenschaft Zweihändig oder Schwer besitzen.",
    },
    {
      slug: "besonders", name: "Besonders",
      description: "Eine Waffe mit dieser Eigenschaft folgt Sonderregeln, die in ihrer Beschreibung stehen. Die Lanze etwa hat Nachteil, wenn sie ein Ziel innerhalb von 1,5 Metern angreift, und erfordert beim Führen ohne Reittier beide Hände.",
    },
  ];

  const quickRules = [
    {
      slug: "vorteil-nachteil", name: "Vorteil und Nachteil",
      description: "Manchmal wird ein Attributswurf, Angriffswurf oder Rettungswurf durch besondere Umstände beeinflusst. Dann würfelst du einen zweiten W20 und nimmst bei Vorteil das höhere, bei Nachteil das niedrigere Ergebnis.\n\nHast du gleichzeitig Vorteil und Nachteil, heben sie sich auf und du würfelst nur einen Würfel - egal wie viele Quellen für das eine oder andere sprechen.\n\nVorteil und Nachteil werden nicht gestapelt: Zwei Quellen für Vorteil geben trotzdem nur einen zusätzlichen Würfel.",
    },
    {
      slug: "deckung", name: "Deckung",
      description: "Wände, Bäume, Kreaturen und andere Hindernisse können ein Ziel schwerer zu treffen machen. Es gibt drei Deckungsgrade; nur der stärkste zählt, sie summieren sich nicht.\n\n- **Halbe Deckung:** +2 auf Rüstungsklasse und Rettungswürfe auf Geschicklichkeit.\n- **Dreiviertel-Deckung:** +5 auf Rüstungsklasse und Rettungswürfe auf Geschicklichkeit.\n- **Vollständige Deckung:** Das Ziel kann nicht direkt von einem Angriff oder Zauber ins Ziel genommen werden.",
    },
    {
      slug: "ueberraschung", name: "Überraschung",
      description: "Der Spielleiter bestimmt, wer beim Beginn eines Kampfes überrascht ist. Dazu wird bei einem Hinterhalt die Heimlichkeit der einen Seite gegen die passive Wahrnehmung der anderen verglichen.\n\nEine überraschte Kreatur bewegt sich in ihrem ersten Zug nicht und führt keine Aktion aus; sie kann auch keine Reaktion nutzen, bis dieser Zug vorbei ist. Ein Mitglied einer Gruppe kann überrascht sein, auch wenn die übrigen es nicht sind.",
    },
    {
      slug: "todesrettungswuerfe", name: "Todesrettungswürfe",
      description: "Fällst du auf 0 Trefferpunkte, wirfst du zu Beginn jedes deiner Züge einen Todesrettungswurf: einen W20 ohne Modifikatoren.\n\n- **10 oder höher:** Erfolg. **9 oder niedriger:** Fehlschlag.\n- Beim dritten Erfolg wirst du stabilisiert, beim dritten Fehlschlag stirbst du. Erfolge und Fehlschläge müssen nicht aufeinanderfolgen.\n- Eine **1** zählt als zwei Fehlschläge, eine **20** bringt dich sofort mit 1 Trefferpunkt zurück.\n- Erleidest du bei 0 Trefferpunkten Schaden, zählt das als ein Fehlschlag; bei einem kritischen Treffer als zwei. Ist der Schaden mindestens so hoch wie dein Trefferpunktemaximum, stirbst du sofort.",
    },
    {
      slug: "rasten", name: "Kurze und lange Rast",
      description: "**Kurze Rast** dauert mindestens eine Stunde, in der nichts Anstrengenderes als Essen, Trinken, Lesen und Wundversorgung geschieht. Du kannst Trefferwürfel ausgeben: Wirf den Würfel, addiere deinen Konstitutionsmodifikator und heile so viele Trefferpunkte (mindestens 0).\n\n**Lange Rast** dauert mindestens 8 Stunden, davon höchstens 2 Stunden Wache halten oder leichte Tätigkeit. Danach hast du alle Trefferpunkte zurück und gewinnst Trefferwürfel in Höhe der Hälfte deines Maximums (mindestens einen) zurück. Eine lange Rast wirkt nur einmal in 24 Stunden, und du musst vor Beginn mindestens 1 Trefferpunkt haben.",
    },
    {
      slug: "belastung", name: "Belastung",
      description: "Deine Tragkraft beträgt deinen Stärkewert mal 7,5 kg. So viel kannst du tragen, was für die meisten Charaktere mehr ist als je nötig.\n\nWer es genauer mag, nutzt die optionale Belastungsregel:\n\n- Trägst du mehr als **deinen Stärkewert mal 2,5 kg**, bist du **belastet**: deine Bewegungsrate sinkt um 3 Meter.\n- Trägst du mehr als **deinen Stärkewert mal 5 kg**, bist du **schwer belastet**: deine Bewegungsrate sinkt um 6 Meter und du hast Nachteil bei Angriffswürfen, Attributswürfen und Rettungswürfen auf Stärke, Geschicklichkeit und Konstitution.\n\nBei winzigen Kreaturen halbieren sich diese Werte, bei großen verdoppeln sie sich, bei riesigen vervierfachen sie sich.",
    },
    {
      slug: "springen", name: "Springen",
      description: "**Weitsprung:** Nach mindestens 3 Metern Anlauf springst du 30 cm je Punkt deines Stärkewerts weit. Ohne Anlauf ist es die Hälfte.\n\n**Hochsprung:** Nach mindestens 3 Metern Anlauf springst du 90 cm plus 30 cm je Punkt deines Stärkemodifikators hoch. Ohne Anlauf ist es die Hälfte. Beim Sprung kannst du die Arme um 45 cm über deine Körperhöhe ausstrecken.\n\nJeder Sprung kostet Bewegung in Höhe der zurückgelegten Strecke.",
    },
    {
      slug: "klettern", name: "Klettern und Schwimmen",
      description: "Klettern und Schwimmen kosten für jeden zurückgelegten Meter einen zusätzlichen Meter Bewegung - in schwierigem Gelände zwei zusätzliche Meter. Der Spielleiter kann bei glatten oder gefährlichen Oberflächen einen Attributswurf auf Stärke (Athletik) verlangen.\n\nEine Kreatur mit Kletter- oder Schwimmbewegungsrate zahlt diese zusätzlichen Kosten nicht.",
    },
    {
      slug: "ergreifen-schieben", name: "Ergreifen und Schieben",
      description: "Führst du die Aktion Angriff aus, kannst du einen deiner Angriffe durch einen besonderen Nahkampfangriff ersetzen.\n\n**Ergreifen:** Ziel darf höchstens eine Größenkategorie größer sein und in deiner Reichweite stehen. Statt eines Angriffswurfs machst du einen Vergleichswurf: dein Stärkewurf (Athletik) gegen die Wahl des Ziels aus Stärke (Athletik) oder Geschicklichkeit (Akrobatik). Gewinnst du, ist das Ziel gepackt.\n\n**Schieben:** Derselbe Vergleichswurf. Gewinnst du, stößt du das Ziel entweder 1,5 Meter von dir weg oder wirfst es zu Boden.",
    },
    {
      slug: "konzentration", name: "Konzentration",
      description: "Manche Zauber halten nur an, solange du dich konzentrierst. Die Konzentration endet, wenn du\n\n- einen weiteren Zauber wirkst, der Konzentration erfordert,\n- Schaden erleidest und den fälligen Rettungswurf auf Konstitution verpatzt: Schwierigkeitsgrad 10 oder die Hälfte des erlittenen Schadens, je nachdem, was höher ist,\n- handlungsunfähig wirst oder stirbst.\n\nDer Spielleiter kann auch bei starker Ablenkung, etwa in einem Sturm oder bei einer Welle, einen Rettungswurf auf Konstitution gegen Schwierigkeitsgrad 10 verlangen.",
    },
    {
      slug: "zauberkomponenten", name: "Zauberkomponenten",
      description: "Zauber haben bis zu drei Arten von Komponenten:\n\n- **V (verbal):** eine gemurmelte Formel. Wer nicht sprechen kann, kann den Zauber nicht wirken.\n- **G (gestisch):** eine freie Hand, die die Geste ausführt. Dieselbe Hand darf auch das materielle Wirkmittel halten.\n- **M (materiell):** die aufgeführten Zutaten. Sie können durch eine Komponententasche oder ein Zauberfokus ersetzt werden, sofern für die Komponente kein Preis angegeben ist. Wird die Komponente vom Zauber verbraucht, musst du sie ausdrücklich besitzen.",
    },
    {
      slug: "rituale", name: "Rituale",
      description: "Trägt ein Zauber den Vermerk *Ritual*, kannst du ihn als Ritual wirken. Das dauert 10 Minuten länger als üblich und verbraucht keinen Zauberplatz. Der Zauber wirkt dann immer auf seinem Grundgrad; du kannst ihn beim Ritualwirken nicht auf einem höheren Grad wirken.\n\nDu musst zusätzlich das Merkmal Ritualwirken deiner Klasse besitzen, oder der Zauber muss aus deinem Zauberbuch stammen, wenn deine Klasse es so vorsieht.",
    },
    {
      slug: "aktionen-im-kampf", name: "Aktionen im Kampf",
      description: "In deinem Zug kannst du dich bis zu deiner Bewegungsrate bewegen und eine Aktion ausführen. Zur Auswahl stehen unter anderem:\n\n- **Angriff:** ein Nahkampf- oder Fernkampfangriff.\n- **Zaubern:** ein Zauber mit einer Wirkzeit von 1 Aktion.\n- **Sprinten:** zusätzliche Bewegung in Höhe deiner Bewegungsrate.\n- **Rückzug:** deine Bewegung löst diesen Zug keine Gelegenheitsangriffe aus.\n- **Ausweichen:** Angriffe gegen dich haben Nachteil, deine Rettungswürfe auf Geschicklichkeit haben Vorteil.\n- **Helfen:** ein Verbündeter erhält Vorteil bei seiner nächsten Probe oder seinem nächsten Angriff gegen eine Kreatur in deiner Reichweite.\n- **Verstecken:** ein Attributswurf auf Geschicklichkeit (Heimlichkeit).\n- **Bereithalten:** du legst einen Auslöser und eine Reaktion darauf fest.\n- **Suchen, Gegenstand benutzen:** wie beschrieben.",
    },
    {
      slug: "gelegenheitsangriff", name: "Gelegenheitsangriff",
      description: "Verlässt eine feindliche Kreatur deine Reichweite, indem sie sich wegbewegt, kannst du als Reaktion einen Nahkampfangriff gegen sie ausführen. Der Angriff erfolgt, kurz bevor sie deine Reichweite verlässt.\n\nDu löst keinen Gelegenheitsangriff aus, wenn du dich nur teleportierst, wenn dich jemand ohne dein Zutun bewegt, oder wenn du in diesem Zug die Aktion Rückzug benutzt hast.",
    },
  ];

  // --- Metamagie ----------------------------------------------------------
  //
  // Stand bisher nur als Auswahlliste in js/data-choices.js - beim
  // Nachschlagen war Metamagie also nicht zu finden, obwohl sie am Spieltisch
  // genauso oft gebraucht wird wie ein Zustand.
  //
  // Dabei kam heraus, dass drei der dortigen Eintraege falsch waren. Gegen
  // /api/2014/features/metamagic-* geprueft:
  //
  //   * "Machtvoller Zauber" liess "1en und 2en auf Schadenswuerfeln neu
  //     wuerfeln" - das ist der Kampfstil "Kampf mit grossen Waffen", der
  //     zwanzig Zeilen hoeher in derselben Datei steht. Empowered Spell
  //     wuerfelt bis zu Charismamodifikator viele Schadenswuerfel neu,
  //     unabhaengig davon, was sie zeigen.
  //   * "Sorgfaeltiger Zauber" gab dem Ziel fuer 3 Punkte VORTEIL auf seinen
  //     Rettungswurf - man haette drei Zauberpunkte ausgegeben, um dem
  //     Gegner zu helfen. Gemeint war Heightened Spell, und dort bekommt das
  //     Ziel Nachteil.
  //   * "Verstaerkter Zauber" war dieselbe Metamagie noch einmal, mit dem
  //     richtigen Effekt aber dem falschen Preis (2 statt 3 Punkte).
  //
  // Das SRD kennt ACHT Optionen, nicht neun. Die Auswahlliste in
  // js/data-choices.js liest jetzt von hier, damit es nur eine Wahrheit gibt.
  // `kurz` ist die Zeile fuer den Auswahldialog, `description` der Regeltext
  // zum Nachschlagen.
  // `kosten` ist die Zahl der Zauberpunkte, "grad" heisst "so viel wie der
  // Grad des Zaubers". Maschinenlesbar, damit der Spielbereich sagen kann,
  // was gerade bezahlbar ist - in der Prosa allein konnte er damit nichts
  // anfangen.
  const metamagie = [
    {
      slug: "metamagie", name: "Metamagie",
      kurz: "Zauber verbiegen, bezahlt mit Zauberpunkten.",
      description: "Ab Stufe 3 beherrscht der Zauberer zwei **Metamagie-Optionen**, mit denen er seine Zauber verbiegen kann; auf den Stufen 10 und 17 kommt je eine weitere dazu.\n\nBezahlt wird mit **Zauberpunkten** (Quelle der Magie). Je Zauber darf nur **eine** Option eingesetzt werden – die einzige Ausnahme nennt sich selbst: *Machtvoller Zauber* darf zusätzlich zu einer anderen verwendet werden.",
    },
    {
      slug: "metamagie-achtsamer-zauber", kosten: 1, name: "Achtsamer Zauber",
      kurz: "1 Zauberpunkt: bis zu Charismamodifikator viele Kreaturen bestehen automatisch.",
      description: "**1 Zauberpunkt.** Wirkst du einen Zauber, der andere Kreaturen zu einem Rettungswurf zwingt, wähle bis zu deinem Charismamodifikator viele davon aus (mindestens eine). Eine gewählte Kreatur **besteht ihren Rettungswurf gegen diesen Zauber automatisch**.",
    },
    {
      slug: "metamagie-beschleunigter-zauber", kosten: 2, name: "Beschleunigter Zauber",
      kurz: "2 Zauberpunkte: eine Aktion wird zur Bonusaktion.",
      description: "**2 Zauberpunkte.** Hat ein Zauber die Wirkzeit 1 Aktion, wird sie für dieses eine Wirken zu **1 Bonusaktion**.",
    },
    {
      slug: "metamagie-ferner-zauber", kosten: 1, name: "Ferner Zauber",
      kurz: "1 Zauberpunkt: Reichweite verdoppelt, Berührung wird zu 9 m.",
      description: "**1 Zauberpunkt.** Hat ein Zauber eine Reichweite von 1,5 m oder mehr, **verdoppelt** sich seine Reichweite.\n\nHat er die Reichweite *Berührung*, wird sie zu **9 m**.",
    },
    {
      slug: "metamagie-gestreckter-zauber", kosten: 1, name: "Gestreckter Zauber",
      kurz: "1 Zauberpunkt: Wirkungsdauer verdoppelt, höchstens 24 Stunden.",
      description: "**1 Zauberpunkt.** Hat ein Zauber eine Wirkungsdauer von **1 Minute oder mehr**, verdoppelt sie sich – höchstens auf 24 Stunden.",
    },
    {
      slug: "metamagie-machtvoller-zauber", kosten: 1, name: "Machtvoller Zauber",
      kurz: "1 Zauberpunkt: bis zu Charismamodifikator viele Schadenswürfel neu würfeln.",
      description: "**1 Zauberpunkt.** Würfelst du den Schaden eines Zaubers, darfst du bis zu deinem Charismamodifikator viele Schadenswürfel neu würfeln (mindestens einen). **Die neuen Würfe gelten.**\n\nDiese Option darfst du einsetzen, auch wenn du bei demselben Zauber bereits eine andere Metamagie verwendet hast.",
    },
    {
      slug: "metamagie-gesteigerter-zauber", kosten: 3, name: "Gesteigerter Zauber",
      kurz: "3 Zauberpunkte: ein Ziel würfelt seinen ersten Rettungswurf mit Nachteil.",
      description: "**3 Zauberpunkte.** Wirkst du einen Zauber, gegen den eine Kreatur einen Rettungswurf ablegen muss, würfelt **ein Ziel** seinen **ersten** Rettungswurf gegen den Zauber mit **Nachteil**.",
    },
    {
      slug: "metamagie-subtiler-zauber", kosten: 1, name: "Subtiler Zauber",
      kurz: "1 Zauberpunkt: ohne verbale und gestische Komponenten.",
      description: "**1 Zauberpunkt.** Du wirkst den Zauber **ohne verbale und ohne gestische Komponenten** – unbemerkt, gefesselt oder in einer Zone der Stille.",
    },
    {
      slug: "metamagie-verdoppelter-zauber", kosten: "grad", name: "Verdoppelter Zauber",
      kurz: "Zauberpunkte gleich dem Grad (Zaubertrick: 1): ein zweites Ziel in Reichweite.",
      description: "**Zauberpunkte gleich dem Grad des Zaubers** (bei einem Zaubertrick: 1). Zielt ein Zauber auf **nur eine** Kreatur und hat nicht die Reichweite *Selbst*, triffst du damit eine **zweite Kreatur in Reichweite**.\n\nDer Zauber muss auf seinem jetzigen Grad überhaupt nur ein Ziel treffen **können**: *Magisches Geschoss* und *Sengender Strahl* gehen also nicht, *Frostblitz* schon.",
    },
    // Aus Tashas Kessel voller Alles, nicht aus dem SRD. Es gilt der Rahmen
    // aus CLAUDE.md: Name und Mechanik uebernommen (Spielmechanik ist nicht
    // schutzfaehig), die Prosa in beiden Sprachen eigene Arbeit. Die
    // englische Fassung liegt deshalb in tools/i18n-regeln-handarbeit.json
    // und nicht in der amtlichen Schnittstelle.
    //
    // Die zweite Metamagie des Bandes, Seeking Spell, fehlt hier bewusst -
    // dazu lag kein Auftrag vor.
    {
      slug: "metamagie-verwandelter-zauber", kosten: 1, name: "Verwandelter Zauber",
      kurz: "1 Zauberpunkt: Schadensart tauschen (Säure, Kälte, Feuer, Blitz, Gift, Donner).",
      description: "**1 Zauberpunkt.** Richtet ein Zauber Schaden einer der folgenden Arten an, tauschst du sie gegen eine andere aus derselben Liste: **Säure, Kälte, Feuer, Blitz, Gift, Donner**.\n\nDamit geht ein Zauber auch dann noch durch, wenn das Ziel gegen seine Schadensart resistent oder immun ist – gegen einen Feuerelementar wird aus dem *Feuerball* eben ein Blitz.",
      source: "Tasha's Cauldron of Everything",
    },
  ];

  // `source` steht voran, damit ein Eintrag sie ueberschreiben kann: Tashas
  // Metamagien stehen nicht im SRD.
  const tag = (list, group, groupLabel) => list.map((x) => ({ source: SRD, ...x, group, groupLabel, category: "rules" }));

  const all = [
    ...tag(conditions, "conditions", "Zustand"),
    ...tag(weaponProperties, "weaponProperties", "Waffeneigenschaft"),
    ...tag(quickRules, "quickRules", "Regel"),
    ...tag(metamagie, "metamagie", "Metamagie"),
  ];

  const bySlug = {};
  for (const x of all) bySlug[x.slug] = x;

  return { conditions: tag(conditions, "conditions", "Zustand"),
           weaponProperties: tag(weaponProperties, "weaponProperties", "Waffeneigenschaft"),
           quickRules: tag(quickRules, "quickRules", "Regel"),
           metamagie: tag(metamagie, "metamagie", "Metamagie"),
           all, bySlug };
})();
