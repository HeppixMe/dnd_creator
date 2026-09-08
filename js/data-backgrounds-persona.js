// Persoenlichkeitsmerkmal, Ideal, Bindung und Makel - die vier Angaben, die
// im Regelwerk zu jedem Hintergrund gehoeren und die hier bisher komplett
// fehlten. Weder die Daten noch ein Schritt im Assistenten waren vorhanden;
// der Bogen hatte nur ein gemeinsames Feld "Hintergrundgeschichte".
//
// Das Regelwerk gibt je Hintergrund acht Persoenlichkeitsmerkmale (W8) und je
// sechs Ideale, Bindungen und Makel (W6) als Anregung vor. Die Mechanik daran
// - vier Angaben, diese Wuerfelgroessen, Ideale mit Gesinnungsbezug - ist
// uebernommen; saemtliche Texte sind hier neu geschrieben und keine
// Uebersetzung der Vorlagen.
//
// Hintergruende ohne eigene Tabelle (die Homebrew-Eintraege) greifen auf
// ALLGEMEIN zurueck, damit der Schritt nie leer bleibt.
(function () {
  const D = window.DND_DATA;
  if (!D || !Array.isArray(D.backgrounds)) return;

  // Ideale tragen im Regelwerk einen Gesinnungsbezug. Er steht hier in
  // Klammern am Ende, weil der Bogen nur eine Textzeile dafuer hat.
  const TABELLEN = {
    "acolyte": {
      traits: [
        "Ich zitiere heilige Schriften bei jeder Gelegenheit - passend oder nicht.",
        "Ich sehe in jedem Fremden einen Menschen, dem geholfen werden kann.",
        "Ich habe für jede Lebenslage ein Sprichwort meines Ordens parat.",
        "Vor weltlicher Obrigkeit werde ich verlegen, vor Göttern nie.",
        "Ich rede leise, aber ich lasse mich nicht unterbrechen.",
        "Nichts erschüttert meine Geduld - ich habe jahrelang geschwiegen und gewartet.",
        "Ich beurteile Menschen danach, wie sie mit denen umgehen, die ihnen nichts nützen.",
        "Fremde Bräuche interessieren mich mehr, als es mein Orden gutheißt.",
      ],
      ideals: [
        "Tradition. Die alten Riten tragen uns, gerade wenn alles andere wankt. (Rechtschaffen)",
        "Barmherzigkeit. Wer leidet, hat ein Anrecht auf meine Zeit. (Gut)",
        "Glaube. Meine Gottheit lenkt mich; ich muss den Weg nicht verstehen. (Rechtschaffen)",
        "Freiheit. Kein Tempel darf einem Menschen vorschreiben, woran er glaubt. (Chaotisch)",
        "Macht. Wer im Orden aufsteigt, kann mehr bewirken - also steige ich auf. (Rechtschaffen)",
        "Wahrheit. Ich prüfe auch die Lehren, die mich großgezogen haben. (Neutral)",
      ],
      bonds: [
        "Ich würde für die Reliquie sterben, die man mir anvertraut hat.",
        "In meinem Tempel wachsen Kinder auf, die ohne ihn niemand hätte.",
        "Ein Vorfall in meiner Jugend hat mich in den Orden getrieben; niemand kennt ihn.",
        "Der Priester, der mich aufnahm, ist alt geworden. Ich schulde ihm alles.",
        "Ich suche nach dem Schriftstück, das mein Orden vor Jahrhunderten verlor.",
        "Meine Gemeinde ist arm. Was ich erbeute, geht zur Hälfte an sie.",
      ],
      flaws: [
        "Ich vertraue der Führung meines Ordens blind - auch dann noch, wenn ich es besser weiß.",
        "Andersgläubige behandle ich höflich und von oben herab.",
        "Ich verurteile mich für Fehler härter, als irgendjemand es täte.",
        "Ich rede über meinen Glauben, bis die Runde sich zerstreut.",
        "Ein Geheimnis aus meiner Tempelzeit würde mich alles kosten.",
        "Vor Blut wird mir schlecht, und ich schäme mich dafür.",
      ],
    },
    "charlatan": {
      traits: [
        "Ich habe für jeden eine passende Geschichte - und drei zur Auswahl.",
        "Ich merke mir Namen, Berufe und Schwächen beim ersten Hören.",
        "Ich zahle großzügig, wenn Zeugen dabei sind.",
        "Ich rede mich in jeden Raum hinein und wieder heraus.",
        "Wenn ich lüge, sage ich die Wahrheit über Nebensächlichkeiten.",
        "Ich wechsle Tonfall und Haltung so leicht wie einen Mantel.",
        "Ich verliere nie die Fassung - höchstens absichtlich.",
        "Ich sammle Titel, die mir niemand verliehen hat.",
      ],
      ideals: [
        "Unabhängigkeit. Ich schulde niemandem etwas, was ich nicht versprochen habe. (Chaotisch)",
        "Ausgleich. Ich nehme den Satten und gebe den Hungrigen. (Gut)",
        "Reichtum. Jede Münze bringt mich einen Schritt weiter weg von damals. (Neutral)",
        "Ehrlichkeit unter Gaunern. Ein Betrüger, der Betrüger betrügt, ist erbärmlich. (Rechtschaffen)",
        "Können. Es geht mir nicht ums Geld, sondern darum, ob es gelingt. (Beliebig)",
        "Freiheit. Regeln sind Vorschläge für Leute mit weniger Fantasie. (Chaotisch)",
      ],
      bonds: [
        "Jemand hat mich einmal ehrlich behandelt. Diese Schuld begleiche ich noch.",
        "Ein alter Schwindel läuft weiter, ohne dass ich ihn beenden kann.",
        "Ich schicke einen Teil meiner Beute an eine Familie, die mich nicht kennt.",
        "Ein Rivale trägt meinen alten Namen - und ruiniert ihn.",
        "Ich habe die falsche Person bestohlen und laufe seither.",
        "Meine Papiere sind gefälscht, mein Titel auch, meine Freunde nicht.",
      ],
      flaws: [
        "Ich kann eine gute Gelegenheit nicht auslassen, auch wenn sie alles gefährdet.",
        "Ich glaube meinen eigenen Geschichten irgendwann selbst.",
        "Ich unterschätze jeden, der einfach spricht.",
        "Ich lüge, wo die Wahrheit bequemer wäre - aus Gewohnheit.",
        "Verliere ich beim Spiel, spiele ich weiter.",
        "Ich lasse Verbündete stehen, sobald es eng wird - fast immer.",
      ],
    },
    "criminal": {
      traits: [
        "Ich rede wenig und höre viel.",
        "Ich suche in jedem Raum zuerst den zweiten Ausgang.",
        "Ich mache aus allem einen Plan, auch aus einem Abendessen.",
        "Ich lache über Dinge, die anderen den Atem nehmen.",
        "Ich schulde niemandem einen Gefallen, wenn ich es vermeiden kann.",
        "Ich lasse mir nie ansehen, was ich denke.",
        "Ich habe für Autorität einen sehr trockenen Ton.",
        "Ich zähle immer mit, wie viel ein Raum wert ist.",
      ],
      ideals: [
        "Loyalität. Meine Leute stehen über jedem Gesetz. (Beliebig)",
        "Ausgleich. Die Gesetze schützen die Falschen; ich gleiche das aus. (Chaotisch)",
        "Ehre. Es gibt Dinge, die ich nicht tue, egal für welchen Preis. (Rechtschaffen)",
        "Gier. Was ich greifen kann, gehört mir. (Böse)",
        "Freiheit. Käfige sind für Leute, die sich fangen lassen. (Chaotisch)",
        "Wiedergutmachung. Ich habe genug genommen; jetzt gebe ich zurück. (Gut)",
      ],
      bonds: [
        "Ich stehle, um jemanden durchzubringen, der davon nichts weiß.",
        "Ein Auftrag ging schief, und ein Freund sitzt dafür ein.",
        "Ich habe eine Schuld bei Leuten, die nicht mit sich reden lassen.",
        "Meine alte Bande würde mich aufnehmen - und nie wieder gehen lassen.",
        "Ein Wachhauptmann hat mich einmal laufen lassen. Ich weiß nicht, warum.",
        "Ich will den ausbezahlen, der mich verraten hat - in seiner Währung.",
      ],
      flaws: [
        "Ich traue niemandem länger als bis zur nächsten Auszahlung.",
        "Ich nehme mit, was herumliegt, ohne darüber nachzudenken.",
        "Wenn es hart wird, denke ich zuerst an meine Haut.",
        "Ich kann eine Beleidigung nicht stehen lassen.",
        "Ich halte mich für schlauer als jeden im Raum.",
        "Ein Name aus meiner Vergangenheit lässt mich alles stehen und liegen lassen.",
      ],
    },
    "entertainer": {
      traits: [
        "Ich kenne eine Geschichte zu jedem Ort, an dem wir stehen.",
        "Ich brauche Publikum wie andere Schlaf.",
        "Ich lerne Melodien schneller als Namen.",
        "Ich mache aus jedem Unglück später eine Nummer.",
        "Ich rede in Bildern, auch wenn eine Zahl genügen würde.",
        "Ich bin freigebig, solange die Kasse voll ist.",
        "Ich kann niemanden traurig sitzen lassen.",
        "Ich übertreibe. Immer. Auf Ehrenwort.",
      ],
      ideals: [
        "Schönheit. Was ich zeige, macht die Welt für einen Abend erträglicher. (Gut)",
        "Ruhm. Man soll meinen Namen noch kennen, wenn ich nicht mehr da bin. (Neutral)",
        "Unabhängigkeit. Kein Hof, kein Gönner, keine Leine. (Chaotisch)",
        "Handwerk. Ich übe, bis es aussieht, als hätte es mich nichts gekostet. (Beliebig)",
        "Ehrlichkeit. Meine Lieder sagen den Mächtigen, was ihnen keiner sagt. (Gut)",
        "Beständigkeit. Die alten Stücke gehören bewahrt, Note für Note. (Rechtschaffen)",
      ],
      bonds: [
        "Mein Instrument ist alles, was mir von zu Hause blieb.",
        "Eine Truppe wartet darauf, dass ich zurückkomme.",
        "Ich suche jemanden im Publikum, den ich seit Jahren nicht gefunden habe.",
        "Ein Gönner hat mich groß gemacht - und lässt mich das spüren.",
        "Ein Rivale hat mein bestes Stück gestohlen und Erfolg damit.",
        "Ich schreibe an einem Werk, das niemand hören soll, bevor es fertig ist.",
      ],
      flaws: [
        "Ich muss immer die interessanteste Person im Raum sein.",
        "Kritik nehme ich persönlicher, als sie gemeint ist.",
        "Ich gebe Geld aus, sobald ich welches habe.",
        "Ich flirte mich in Schwierigkeiten, aus denen andere mich holen müssen.",
        "Ich kann ein Geheimnis nicht behalten, wenn es eine gute Geschichte ist.",
        "Ich fliehe vor jedem Streit, der nicht mit Worten zu gewinnen ist.",
      ],
    },
    "folk-hero": {
      traits: [
        "Ich rede mit jedem so, wie ich zu Hause geredet habe.",
        "Ich packe an, bevor ich frage, wer zuständig ist.",
        "Ich misstraue feinen Kleidern grundsätzlich.",
        "Ich habe eine derbe Redensart für jede Lage.",
        "Ich erinnere mich an jeden, der mir je geholfen hat.",
        "Ich werde still, wenn man mich lobt.",
        "Ich frage lieber zweimal, als etwas falsch zu machen.",
        "Ich bin stur, wenn ich weiß, dass ich recht habe.",
      ],
      ideals: [
        "Gerechtigkeit. Der Starke hat keinen Anspruch auf den Schwachen. (Gut)",
        "Aufrichtigkeit. Ich sage, was ist, auch wenn es teuer wird. (Rechtschaffen)",
        "Gemeinschaft. Ein Dorf trägt jeden, der mitträgt. (Rechtschaffen)",
        "Mut. Angst ist kein Grund, stehen zu bleiben. (Beliebig)",
        "Freiheit. Kein Herr hat je für uns die Ernte eingebracht. (Chaotisch)",
        "Bescheidenheit. Ich bin nichts Besonderes - die Sache ist es. (Neutral)",
      ],
      bonds: [
        "Mein Dorf hat mir vertraut. Ich enttäusche es nicht.",
        "Die Werkzeuge meines alten Handwerks nehme ich überallhin mit.",
        "Ich schulde einer Familie das Leben ihres Sohnes.",
        "Ein Adliger hat mein Zuhause ruiniert; er weiß meinen Namen nicht.",
        "Ich schicke jeden Monat Geld nach Hause, ohne Nachricht.",
        "Der Tag, an dem ich mich einmal gewehrt habe, hält mich bis heute aufrecht.",
      ],
      flaws: [
        "Ich glaube, jedes Problem ließe sich mit gutem Willen lösen.",
        "Ich lasse mich zu leicht für fremde Zwecke einspannen.",
        "Vor Mächtigen verliere ich die Beherrschung.",
        "Ich halte an einem Plan fest, lange nachdem er gescheitert ist.",
        "Ich traue mir mehr zu, als ich kann, sobald jemand zusieht.",
        "Ich kann keine Hilfe annehmen, ohne mich zu schämen.",
      ],
    },
    "guild-artisan": {
      traits: [
        "Ich rede über meine Arbeit, bis andere das Thema wechseln.",
        "Ich prüfe fremde Ware, ohne zu fragen.",
        "Ich schätze Preise laut ein, auch bei Geschenken.",
        "Ich halte Verabredungen auf die Stunde genau.",
        "Ich lerne unterwegs, wie man Dinge anderswo macht.",
        "Ich bin höflich zu Kunden und ehrlich zu Kollegen.",
        "Ich habe eine feste Meinung zu Werkzeug.",
        "Ich rechne alles in Arbeitstagen um.",
      ],
      ideals: [
        "Qualität. Was meinen Namen trägt, hält. (Rechtschaffen)",
        "Gemeinschaft. Die Gilde trägt ihre Leute, und ihre Leute tragen sie. (Rechtschaffen)",
        "Aufstieg. Ich will meine eigene Werkstatt, und danach die beste. (Neutral)",
        "Großzügigkeit. Wohlstand ist dazu da, geteilt zu werden. (Gut)",
        "Erfindung. Es gibt immer eine bessere Art, es zu machen. (Chaotisch)",
        "Gewinn. Am Ende zählt, was in der Kasse liegt. (Böse)",
      ],
      bonds: [
        "Meine Werkstatt ist mein Lebenswerk und wartet auf mich.",
        "Ich verdanke der Gilde meine Ausbildung und zahle sie ab.",
        "Ein Meisterstück von mir liegt in fremden Händen; ich hole es zurück.",
        "Mein Lehrling führt den Betrieb allein weiter, viel zu jung.",
        "Ein Konkurrent hat mich ruiniert. Das war ein Fehler.",
        "Ich sammle Geld für eine Sache, über die ich nicht spreche.",
      ],
      flaws: [
        "Ich urteile über Menschen nach der Qualität ihrer Arbeit.",
        "Ich kann nichts halb fertig liegen lassen, selbst unter Beschuss nicht.",
        "Ich bin geizig, wo es peinlich wird.",
        "Ich halte jeden Nicht-Handwerker für ein wenig faul.",
        "Ich verrate Gildengeheimnisse, wenn man mich richtig lobt.",
        "Ich traue Neuerungen erst, wenn sie zehn Jahre alt sind.",
      ],
    },
    "hermit": {
      traits: [
        "Ich rede leise und selten, und dann lange.",
        "Ich brauche jeden Tag eine Stunde für mich allein.",
        "Ich vergesse Umgangsformen, die ich nie gebraucht habe.",
        "Ich beobachte, bevor ich handle - manchmal zu lange.",
        "Ich stelle Fragen, die andere unhöflich finden.",
        "Ich fühle mich in Menschenmengen körperlich unwohl.",
        "Ich freue mich über Kleinigkeiten wie ein Kind.",
        "Ich sage die Wahrheit, weil mir Höflichkeit nie beigebracht wurde.",
      ],
      ideals: [
        "Erkenntnis. Ich bin fortgegangen, um zu verstehen, und ich verstehe noch nicht genug. (Neutral)",
        "Selbstlosigkeit. Was ich gefunden habe, gehört allen. (Gut)",
        "Gelassenheit. Nichts, was mich aufregt, ist es wert. (Rechtschaffen)",
        "Freiheit. Ich habe mich aus allem gelöst, was mich hielt. (Chaotisch)",
        "Wandel. Die Welt muss sich ändern, und ich weiß, wie. (Chaotisch)",
        "Andacht. Mein Weg ist eine Übung, kein Ziel. (Rechtschaffen)",
      ],
      bonds: [
        "Ich habe in meiner Einsamkeit etwas entdeckt, das mich nicht loslässt.",
        "Meine Klause steht noch, und irgendwann gehe ich zurück.",
        "Ich schulde jemandem eine Antwort, die ich noch nicht habe.",
        "Ich schütze ein Wissen, das in falschen Händen Schaden anrichtet.",
        "Ein Fehler hat mich in die Wildnis getrieben; ich mache ihn wieder gut.",
        "Ein Tier war jahrelang mein einziger Umgang.",
      ],
      flaws: [
        "Ich halte meine Einsicht für wichtiger als das Leben anderer.",
        "Ich sage Dinge, die Freundschaften kosten, und merke es zu spät.",
        "Ich bin lange nicht mehr unter Menschen gewesen und misstraue ihnen.",
        "Ich verfolge einen Gedanken, bis alles andere liegen bleibt.",
        "Ich hänge an Regeln, die nur in meiner Klause galten.",
        "Ich fürchte, dass die Jahre allein umsonst waren.",
      ],
    },
    "noble": {
      traits: [
        "Ich achte darauf, dass man mich richtig anspricht.",
        "Ich weiß, wie man sich in jeder Gesellschaft bewegt.",
        "Ich zahle Rechnungen für alle, ohne es zu erwähnen.",
        "Ich verhandle, wo andere streiten.",
        "Ich habe für alles eine Anekdote aus dem Haus meiner Familie.",
        "Ich behandle Bedienstete höflicher als meinesgleichen.",
        "Ich ertrage Unbequemlichkeit stumm, um nichts zuzugeben.",
        "Ich sammle Beziehungen wie andere Münzen.",
      ],
      ideals: [
        "Verantwortung. Wer über anderen steht, schuldet ihnen etwas. (Gut)",
        "Ordnung. Der Stand hält das Land zusammen. (Rechtschaffen)",
        "Ehre. Mein Wort ist mehr wert als mein Siegel. (Rechtschaffen)",
        "Ehrgeiz. Ich will höher, als mein Vater kam. (Beliebig)",
        "Familie. Der Name geht vor der Person. (Beliebig)",
        "Gleichheit. Titel sind Zufälle der Geburt. (Chaotisch)",
      ],
      bonds: [
        "Meine Familie erwartet, dass ich mit etwas zurückkomme.",
        "Ich fühle mich für die Leute auf unserem Land verantwortlich.",
        "Ein Verlobungsversprechen wartet auf mich, ob ich will oder nicht.",
        "Unser Haus hat einen Makel, den ich tilgen will.",
        "Ein Rivale aus einem anderen Haus verfolgt mich seit der Kindheit.",
        "Ich bin ohne Erlaubnis fortgegangen und habe seither nicht geschrieben.",
      ],
      flaws: [
        "Ich sehe auf Leute ohne Namen herab, auch wenn ich mich zusammenreiße.",
        "Ich glaube, mit Geld ließe sich alles ordnen.",
        "Ich vertrage keinen Widerspruch vor Zeugen.",
        "Ich lasse mich von Schmeichelei einwickeln.",
        "Ich habe nie gelernt, mir selbst zu helfen.",
        "Ich fürchte nichts so sehr wie Blamage.",
      ],
    },
    "outlander": {
      traits: [
        "Ich merke mir Wege nach Bäumen, nicht nach Straßennamen.",
        "Ich esse und schlafe, wo es sich ergibt.",
        "Ich singe alte Lieder meines Volkes, wenn es lang wird.",
        "Ich verstehe Städte nicht und sage es auch.",
        "Ich rede mit Tieren, als hörten sie zu.",
        "Ich bin schweigsam, bis es um Wetter oder Fährten geht.",
        "Ich packe zu, ohne Aufhebens.",
        "Ich messe Entfernungen in Tagesmärschen.",
      ],
      ideals: [
        "Wandel. Das Leben zieht weiter; wer bleibt, verdorrt. (Chaotisch)",
        "Sippe. Meine Leute gehen vor allem anderen. (Gut)",
        "Natur. Was die Wildnis gibt, gehört ihr auch wieder. (Neutral)",
        "Stärke. Draußen überlebt, wer tragen kann. (Böse)",
        "Bewahrung. Es gibt Orte, die niemand betreten sollte. (Rechtschaffen)",
        "Neugier. Hinter dem Grat liegt der nächste Grat. (Beliebig)",
      ],
      bonds: [
        "Mein Volk zieht irgendwo weiter, ohne mich.",
        "Ich schulde dem Land die Jahre, die es mich getragen hat.",
        "Ein Ort in der Wildnis darf nicht gefunden werden.",
        "Ich suche jemanden, der vor Jahren nicht zurückkam.",
        "Ein Tier hat mir das Leben gerettet; ich zahle es an seiner Art ab.",
        "Die Zivilisation hat mein Zuhause verschluckt. Ich sehe zu, dass es aufhört.",
      ],
      flaws: [
        "Ich löse Auseinandersetzungen zu schnell mit den Händen.",
        "Ich verachte Bequemlichkeit und die, die sie brauchen.",
        "Ich vergesse, dass Städter andere Regeln haben.",
        "Ich vertraue meinem Gefühl auch dann, wenn alles dagegen spricht.",
        "Ich bin ungeduldig mit allem, was langsam geht.",
        "Ich halte mich für zäher, als ich bin, und breche zu spät ab.",
      ],
    },
    "sage": {
      traits: [
        "Ich erkläre gern - auch ungefragt.",
        "Ich merke mir Zitate besser als Gesichter.",
        "Ich muss jedes fremde Buch wenigstens aufschlagen.",
        "Ich formuliere sorgfältig, auch im Gasthaus.",
        "Ich verliere den Faden, wenn mir etwas Interessanteres einfällt.",
        "Ich frage nach, bis ich es wirklich verstanden habe.",
        "Ich schreibe alles auf, was ich sehe.",
        "Ich bin bei Alltagsdingen erstaunlich hilflos.",
      ],
      ideals: [
        "Wissen. Was man versteht, kann man ordnen. (Neutral)",
        "Wahrheit. Eine angenehme Lüge ist mir nichts wert. (Beliebig)",
        "Weitergabe. Wissen, das niemand teilt, ist verloren. (Gut)",
        "Vorsicht. Manche Erkenntnis gehört unter Verschluss. (Rechtschaffen)",
        "Macht. Wer die alten Werke liest, hält die Zügel. (Böse)",
        "Freiheit des Denkens. Keine Behörde entscheidet, was erforscht wird. (Chaotisch)",
      ],
      bonds: [
        "Meine Bibliothek ist mein eigentliches Zuhause.",
        "Ich arbeite an einer Frage, die mein Lehrer nicht beantworten konnte.",
        "Ein Werk, das ich brauche, gilt als verschollen.",
        "Ich habe versehentlich Wissen freigelegt, das Schaden anrichtet.",
        "Meine Kollegen erwarten Ergebnisse, die ich nicht habe.",
        "Ein Schüler von mir ist damit fortgegangen, was ich ihm beibrachte.",
      ],
      flaws: [
        "Ich halte jeden Ungebildeten für ein wenig dumm.",
        "Ich gerate über Nebensächlichkeiten in Streit.",
        "Ich verliere den Blick für die Gefahr, wenn etwas Neues auftaucht.",
        "Ich gebe Fehler nur unter Beweislast zu.",
        "Ich rede zu viel und im falschen Moment.",
        "Ich stehle Bücher. Nur Bücher, aber die zuverlässig.",
      ],
    },
    "sailor": {
      traits: [
        "Ich fluche in drei Sprachen und entschuldige mich in keiner.",
        "Ich erzähle Seemannsgarn, bis mir jemand glaubt.",
        "Ich arbeite lieber hart als still.",
        "Ich lese das Wetter, bevor ich den Raum lese.",
        "Ich bin abergläubisch und stehe dazu.",
        "Ich vertrage mehr als die meisten und beweise es gern.",
        "Ich rede laut, auch wenn es leise ginge.",
        "Ich fühle mich an Land nie ganz wohl.",
      ],
      ideals: [
        "Kameradschaft. Die Mannschaft lässt keinen zurück. (Gut)",
        "Weite. Der Horizont ist der einzige Herr, den ich anerkenne. (Chaotisch)",
        "Ordnung an Bord. Ohne Rangfolge sinkt jedes Schiff. (Rechtschaffen)",
        "Beute. Ich fahre nicht zum Vergnügen. (Böse)",
        "Meisterschaft. Ich will das Schiff besser fahren als jeder vor mir. (Beliebig)",
        "Schicksal. Die See entscheidet; ich halte nur das Ruder. (Neutral)",
      ],
      bonds: [
        "Mein altes Schiff ist mir mehr wert als jede Stadt.",
        "Ich schulde meinem Kapitän mein Leben.",
        "Ein Sturm hat mir Freunde genommen, deren Namen ich täglich sage.",
        "In einem Hafen wartet jemand, ohne es zu wissen.",
        "Ich wurde von Bord geworfen und will wissen, auf wessen Wort.",
        "Ich habe einmal Fracht befördert, die ich hätte versenken sollen.",
      ],
      flaws: [
        "Ich schlage zu, bevor die Beleidigung zu Ende ist.",
        "Ich kann kein Wirtshaus vorbeigehen lassen.",
        "Ich folge Befehlen, auch wenn ich sie für falsch halte.",
        "Ich glaube jedem Zeichen und Omen.",
        "Ich rede über Dinge, die an Bord bleiben sollten.",
        "Ich kann nicht schwimmen und habe es nie zugegeben.",
      ],
    },
    "soldier": {
      traits: [
        "Ich stehe gerade, auch wenn niemand hinsieht.",
        "Ich teile Aufgaben ein, ohne gefragt zu werden.",
        "Ich rede knapp und meine es so.",
        "Ich prüfe Ausrüstung jeden Abend.",
        "Ich habe schwarzen Humor und wenig Zeit für Feinheiten.",
        "Ich kenne Rangordnungen und halte mich daran.",
        "Ich schlafe überall und sofort.",
        "Ich sehe in jeder Landschaft zuerst die Deckung.",
      ],
      ideals: [
        "Pflicht. Ich tue, wozu ich mich verpflichtet habe. (Rechtschaffen)",
        "Kameradschaft. Der Mann neben mir zählt mehr als der Auftrag. (Gut)",
        "Sieg. Was gewinnt, ist richtig. (Böse)",
        "Verantwortung. Wer Waffen trägt, schützt die, die keine haben. (Gut)",
        "Ehre. Es gibt Befehle, die ich nicht ausführe. (Rechtschaffen)",
        "Unabhängigkeit. Ich habe genug für andere gekämpft. (Chaotisch)",
      ],
      bonds: [
        "Meine Einheit ist meine Familie, auch die Toten.",
        "Ein Befehl, den ich befolgt habe, verfolgt mich.",
        "Ich beschütze jemanden, den ich damals nicht beschützen konnte.",
        "Mein Hauptmann hat mich gedeckt; ich stehe in seiner Schuld.",
        "Ich trage das Abzeichen eines Gefallenen bei mir.",
        "Der Feind von damals lebt noch, und ich weiß, wo.",
      ],
      flaws: [
        "Ich denke im Kampf zuerst und im Gespräch zuletzt.",
        "Ich vertraue Zivilisten keine wichtigen Dinge an.",
        "Ich habe eine Tat begangen, die niemand erfahren darf.",
        "Ich gehorche Autorität auch dort, wo sie keine ist.",
        "Ich verachte Feigheit sichtbar.",
        "Ich werde unruhig, wenn zu lange nichts geschieht.",
      ],
    },
    "urchin": {
      traits: [
        "Ich esse schnell und stecke etwas ein.",
        "Ich kenne jede Abkürzung, sobald wir zwei Tage in einer Stadt sind.",
        "Ich bin misstrauisch gegenüber Freundlichkeit.",
        "Ich rede schneller, als andere zuhören können.",
        "Ich mache mich klein, wenn Uniformen auftauchen.",
        "Ich teile alles mit Kindern, ohne Ausnahme.",
        "Ich mache Witze, wenn es gefährlich wird.",
        "Ich schlafe leicht und wache bei jedem Geräusch auf.",
      ],
      ideals: [
        "Fürsorge. Kein Kind soll erleben, was ich erlebt habe. (Gut)",
        "Ausgleich. Die Reichen merken nichts, wenn ich etwas nehme. (Chaotisch)",
        "Aufstieg. Ich komme aus dem Dreck heraus, koste es, was es wolle. (Beliebig)",
        "Gemeinschaft. Wir Straßenkinder halten zusammen, sonst niemand. (Rechtschaffen)",
        "Überleben. Der einzige Grundsatz, den ich mir leisten konnte. (Neutral)",
        "Wandel. Diese Stadt gehört nicht denen, die sie besitzen. (Chaotisch)",
      ],
      bonds: [
        "Die Kinder aus meiner Gasse sind meine Geschwister.",
        "Jemand hat mich einmal durchgefüttert; ich habe ihn nie wiedergesehen.",
        "Ich schicke Geld an ein Waisenhaus, ohne Namen.",
        "Ein Bandenchef hat mich benutzt, als ich acht war.",
        "Meine Stadt wirft mich nicht wieder raus.",
        "Ich suche meine Familie, obwohl ich nicht weiß, ob es sie gibt.",
      ],
      flaws: [
        "Ich hebe alles auf, auch wertlosen Kram.",
        "Ich nehme Hilfe nicht an, weil ich Gegenleistungen fürchte.",
        "Ich stehle aus Gewohnheit, auch bei Freunden.",
        "Ich hasse Reiche pauschal.",
        "Ich renne los, sobald es brenzlig wird.",
        "Ich lüge über meine Herkunft, jedes Mal anders.",
      ],
    },
  };

  // Fuer Hintergruende ohne eigene Tabelle. Bewusst so allgemein gehalten,
  // dass es zu jeder Herkunft passt.
  const ALLGEMEIN = {
    traits: [
      "Ich sage, was ich denke, und denke laut.",
      "Ich brauche eine Weile, bis ich jemandem traue.",
      "Ich mache Witze, wenn es ernst wird.",
      "Ich beobachte lange, bevor ich etwas sage.",
      "Ich helfe zuerst und frage später.",
      "Ich merke mir jede Kleinigkeit, die man mir erzählt.",
      "Ich bin unruhig, wenn nichts zu tun ist.",
      "Ich halte an Gewohnheiten fest, die mir Halt geben.",
    ],
    ideals: [
      "Freiheit. Niemand entscheidet über meinen Weg. (Chaotisch)",
      "Verlässlichkeit. Ein gegebenes Wort wird gehalten. (Rechtschaffen)",
      "Mitgefühl. Wer Hilfe braucht, bekommt sie. (Gut)",
      "Stärke. Am Ende zählt, wer stehen bleibt. (Böse)",
      "Gleichgewicht. Weder Ordnung noch Chaos sollen gewinnen. (Neutral)",
      "Neugier. Ich will wissen, wie es weitergeht. (Beliebig)",
    ],
    bonds: [
      "Zu Hause wartet jemand auf Nachricht von mir.",
      "Ich schulde jemandem etwas, das sich nicht bezahlen lässt.",
      "Ein Gegenstand aus meiner Vergangenheit begleitet mich überallhin.",
      "Ich habe einen Fehler gemacht und arbeite ihn ab.",
      "Meine Gefährten sind das Einzige, was ich noch habe.",
      "Ein Ort, an dem ich aufgewachsen bin, muss beschützt werden.",
    ],
    flaws: [
      "Ich kann eine Herausforderung nicht ausschlagen.",
      "Ich vertraue den falschen Leuten zu schnell.",
      "Ich rede über Dinge, die ich für mich behalten sollte.",
      "Ich gebe Fehler ungern zu.",
      "Ich bin gierig, sobald Gold im Spiel ist.",
      "Ich denke zuerst an mich, wenn es gefährlich wird.",
    ],
  };

  window.DND_PERSONA = {
    ALLGEMEIN,
    // Fuer den gewaehlten Hintergrund die vier Listen liefern - fuer jeden
    // Hintergrund, auch fuer die ohne eigene Tabelle.
    fuer(slug) {
      return TABELLEN[slug] || ALLGEMEIN;
    },
    hatEigene(slug) { return !!TABELLEN[slug]; },
  };

  // Zusaetzlich an den Hintergrund selbst haengen, damit Nachschlagen und
  // Detailansicht sie ohne Umweg finden.
  for (const bg of D.backgrounds) {
    const t = TABELLEN[bg.slug];
    if (!t) continue;
    bg.personalityTraits = t.traits;
    bg.ideals = t.ideals;
    bg.bonds = t.bonds;
    bg.flaws = t.flaws;
  }
})();
