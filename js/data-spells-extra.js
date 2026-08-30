// Zauber, die nicht im SRD stehen.
//
// Der SRD-Bestand ist vollstaendig (319 Zauber, nachgezaehlt). Was gefehlt
// hat, sind Zauber aus dem Spielerhandbuch und spaeteren Baenden - Paladin-
// Hiebe, die Pfeil- und Geschosszauber des Waldlaeufers, die bekannten
// Hexenmeisterzauber und ein paar Klassiker der hoeheren Grade.
//
// Zu den Texten: Zaubername und Spielmechanik sind nicht schutzfaehig, die
// Prosa der Regelwerke schon. Die Beschreibungen hier sind deshalb durchweg
// selbst geschrieben - dieselbe Linie wie bei den Unterklassen in
// js/data-classes-extra.js und den Talenten in js/data-feats.js.
//
// Einheiten sind wie ueberall metrisch (siehe js/data-units.js).
(function () {
  const D = window.DND_DATA;
  if (!D) return;

  // Kurzform: alles, was jeder Eintrag ohnehin braucht.
  const s = (slug, name, level, school, castingTime, range, components, duration, classes, description, source) => ({
    slug, name, level, school, castingTime, range, components, duration,
    classes, description,
    id: slug, isHomebrew: false, source: source || "PHB",
  });

  const NEU = [
    // --- Zaubertricks ----------------------------------------------------
    s("phb-blade-ward", "Klingenschutz", 0, "Bannmagie", "1 Aktion", "Selbst", "V, S", "1 Runde",
      ["bard", "sorcerer", "warlock", "wizard"],
      "Du ziehst eine schützende Barriere um dich: Bis zum Ende deines nächsten Zuges bist du gegen Wucht-, Hieb- und Stichschaden aus Waffenangriffen resistent."),
    s("phb-friends", "Freundschaft", 0, "Verzauberung", "1 Aktion", "Selbst", "S, M", "Konzentration, bis zu 1 Minute",
      ["bard", "sorcerer", "warlock", "wizard"],
      "Für die Dauer hast du Vorteil auf Charismawürfe gegenüber einer Kreatur, die dir nicht feindlich gesinnt ist. Läuft der Zauber ab, merkt sie, dass du sie beeinflusst hast – und ist entsprechend verstimmt."),
    s("xge-toll-the-dead", "Totenglocke", 0, "Nekromantie", "1 Aktion", "18 m", "V, S", "Sofort",
      ["cleric", "warlock", "wizard"],
      "Ein dumpfer Glockenton hallt um dein Ziel. Es muss einen Rettungswurf auf Weisheit bestehen oder erleidet 1W8 psychischen Schaden – 1W12, wenn ihm bereits Trefferpunkte fehlen.", "XGE"),
    s("xge-green-flame-blade", "Grünflammenklinge", 0, "Hervorrufung", "1 Aktion", "Selbst (1,5 m)", "V, M", "Sofort",
      ["sorcerer", "warlock", "wizard"],
      "Du greifst mit einer Waffe an; bei einem Treffer springt grünes Feuer auf eine zweite Kreatur in 1,5 Metern über und versengt sie.", "XGE"),
    s("xge-booming-blade", "Dröhnende Klinge", 0, "Hervorrufung", "1 Aktion", "Selbst (1,5 m)", "V, M", "1 Runde",
      ["sorcerer", "warlock", "wizard"],
      "Deine Waffe wird von dröhnender Energie umhüllt. Bewegt sich das getroffene Ziel vor Ende deines nächsten Zuges freiwillig, entlädt sie sich als Donnerschaden.", "XGE"),
    s("xge-frostbite", "Frostbiss", 0, "Hervorrufung", "1 Aktion", "18 m", "V, S", "Sofort",
      ["druid", "sorcerer", "warlock", "wizard"],
      "Beißende Kälte umfasst eine Kreatur. Bei misslungenem Konstitutionsrettungswurf erleidet sie 1W6 Kälteschaden und hat Nachteil auf ihren nächsten Waffenangriff.", "XGE"),
    s("xge-lightning-lure", "Blitzfessel", 0, "Hervorrufung", "1 Aktion", "Selbst (4,5 m)", "V", "Sofort",
      ["sorcerer", "warlock", "wizard"],
      "Eine Blitzranke greift nach einer Kreatur und zieht sie bis zu 3 Meter zu dir heran; endet sie in 1,5 Metern Entfernung, erleidet sie Blitzschaden.", "XGE"),

    // --- Grad 1 ----------------------------------------------------------
    s("phb-armor-of-agathys", "Agathys' Rüstung", 1, "Bannmagie", "1 Aktion", "Selbst", "V, S, M", "1 Stunde",
      ["warlock"],
      "Frostiges Eis überzieht dich: Du erhältst 5 temporäre Trefferpunkte, und wer dich im Nahkampf trifft, solange sie halten, erleidet 5 Kälteschaden."),
    s("phb-arms-of-hadar", "Arme Hadars", 1, "Beschwörung", "1 Aktion", "Selbst (3 m)", "V, S", "Sofort",
      ["warlock"],
      "Dunkle Ranken brechen aus dir hervor und schlagen nach allem im Umkreis von 3 Metern: 2W6 nekrotischer Schaden, bei misslungenem Stärkerettungswurf zusätzlich keine Reaktionen bis zum nächsten Zug."),
    s("phb-chromatic-orb", "Chromatische Kugel", 1, "Hervorrufung", "1 Aktion", "27 m", "V, S, M", "Sofort",
      ["sorcerer", "wizard"],
      "Du schleuderst eine handgroße Energiekugel. Beim Wirken wählst du Säure, Blitz, Feuer, Gift, Kälte oder Donner – bei einem Treffer richtet sie 3W8 Schaden dieser Art an."),
    s("phb-dissonant-whispers", "Dissonantes Flüstern", 1, "Verzauberung", "1 Aktion", "18 m", "V", "Sofort",
      ["bard"],
      "Nur das Ziel hört eine Melodie voller Schmerz: 3W6 psychischer Schaden, und bei misslungenem Weisheitsrettungswurf muss es sich von dir wegbewegen."),
    s("phb-ensnaring-strike", "Fangender Schlag", 1, "Beschwörung", "1 Bonusaktion", "Selbst", "V", "Konzentration, bis zu 1 Minute",
      ["ranger"],
      "Dein nächster Waffentreffer lässt Dornenranken sprießen. Bei misslungenem Stärkerettungswurf ist das Ziel gefesselt und nimmt zu Beginn jedes seiner Züge Stichschaden."),
    s("phb-hail-of-thorns", "Dornenhagel", 1, "Beschwörung", "1 Bonusaktion", "Selbst", "V", "Konzentration, bis zu 1 Minute",
      ["ranger"],
      "Dein nächster Fernkampftreffer lässt einen Hagel aus Dornen niedergehen: 1W10 Stichschaden für alles im Umkreis von 1,5 Metern um das Ziel, halb so viel bei bestandenem Geschicklichkeitsrettungswurf."),
    s("phb-ray-of-sickness", "Strahl der Übelkeit", 1, "Nekromantie", "1 Aktion", "18 m", "V, S", "Sofort",
      ["sorcerer", "wizard"],
      "Ein grünlicher Strahl fährt in dein Ziel: 2W8 Giftschaden, und bei misslungenem Konstitutionsrettungswurf ist es bis zum Ende deines nächsten Zuges vergiftet."),
    s("phb-searing-smite", "Sengender Hieb", 1, "Hervorrufung", "1 Bonusaktion", "Selbst", "V", "Konzentration, bis zu 1 Minute",
      ["paladin"],
      "Deine Waffe glüht auf. Der nächste Treffer richtet 1W6 zusätzlichen Feuerschaden an und setzt das Ziel in Brand, bis es den Rettungswurf schafft."),
    s("phb-thunderous-smite", "Donnernder Hieb", 1, "Hervorrufung", "1 Bonusaktion", "Selbst", "V", "Konzentration, bis zu 1 Minute",
      ["paladin"],
      "Der nächste Treffer entlädt sich mit einem Donnerschlag: 2W6 zusätzlicher Donnerschaden, und bei misslungenem Stärkerettungswurf wird das Ziel 3 Meter zurückgestoßen und fällt hin."),
    s("phb-wrathful-smite", "Zorniger Hieb", 1, "Hervorrufung", "1 Bonusaktion", "Selbst", "V", "Konzentration, bis zu 1 Minute",
      ["paladin"],
      "Zorn fährt in deine Waffe. Der nächste Treffer richtet 1W6 zusätzlichen psychischen Schaden an; bei misslungenem Weisheitsrettungswurf ist das Ziel vor dir verängstigt."),
    s("phb-witch-bolt", "Hexenbolzen", 1, "Hervorrufung", "1 Aktion", "9 m", "V, S, M", "Konzentration, bis zu 1 Minute",
      ["sorcerer", "warlock", "wizard"],
      "Ein Blitzbogen verbindet dich mit deinem Ziel: 1W12 Blitzschaden sofort, und solange du die Verbindung hältst, kannst du in jedem Zug als Aktion erneut 1W12 hindurchjagen."),
    s("xge-absorb-elements", "Elemente absorbieren", 1, "Bannmagie", "1 Reaktion", "Selbst", "S", "1 Runde",
      ["druid", "ranger", "sorcerer", "wizard"],
      "Als Reaktion auf Säure-, Blitz-, Feuer-, Gift- oder Kälteschaden erhältst du Resistenz dagegen, und dein nächster Nahkampftreffer gibt einen Teil der Energie zurück.", "XGE"),
    s("xge-zephyr-strike", "Zephirschlag", 1, "Verwandlung", "1 Bonusaktion", "Selbst", "V", "Konzentration, bis zu 1 Minute",
      ["ranger"],
      "Du bewegst dich wie ein Windstoß: keine Gelegenheitsangriffe in diesem Zug, und einmal während der Dauer Vorteil auf einen Angriff plus zusätzlichen Schaden und Tempo.", "XGE"),

    // --- Grad 2 ----------------------------------------------------------
    s("phb-phantasmal-force", "Trugbildkraft", 2, "Illusion", "1 Aktion", "18 m", "V, S, M", "Konzentration, bis zu 1 Minute",
      ["bard", "sorcerer", "wizard"],
      "Du pflanzt einer Kreatur ein Trugbild in den Sinn, das für sie wirklich ist. Solange sie daran glaubt, erleidet sie in jedem ihrer Züge 1W6 psychischen Schaden."),
    s("phb-cloud-of-daggers", "Dolchwolke", 2, "Beschwörung", "1 Aktion", "18 m", "V, S, M", "Konzentration, bis zu 1 Minute",
      ["bard", "sorcerer", "warlock", "wizard"],
      "Wirbelnde Klingen füllen einen Würfel von 1,5 Metern Kantenlänge. Wer den Bereich betritt oder darin seinen Zug beginnt, erleidet 4W4 Hiebschaden."),
    s("phb-crown-of-madness", "Krone des Wahnsinns", 2, "Verzauberung", "1 Aktion", "36 m", "V, S", "Konzentration, bis zu 1 Minute",
      ["bard", "sorcerer", "warlock", "wizard"],
      "Ein Reif aus verdrehtem Eisen erscheint über dem Kopf des Ziels. Bei misslungenem Weisheitsrettungswurf bestimmst du in jedem seiner Züge, welche Kreatur es angreift."),
    s("xge-shadow-blade", "Schattenklinge", 2, "Illusion", "1 Bonusaktion", "Selbst", "V, S", "Konzentration, bis zu 1 Minute",
      ["sorcerer", "warlock", "wizard"],
      "Du webst ein Schwert aus verdichteter Finsternis: 2W8 psychischer Schaden, Finesse und Leicht, und im Dunkeln greifst du damit mit Vorteil an.", "XGE"),
    s("phb-cordon-of-arrows", "Pfeilkordon", 2, "Verwandlung", "1 Aktion", "1,5 m", "V, S, M", "8 Stunden",
      ["ranger"],
      "Du steckst vier Pfeile in den Boden. Nähert sich eine Kreatur, die du nicht ausgenommen hast, bis auf 9 Meter, schießt ein Pfeil von selbst auf sie zu."),
    s("xge-dragons-breath", "Drachenodem", 2, "Verwandlung", "1 Bonusaktion", "Berührung", "V, S, M", "Konzentration, bis zu 1 Minute",
      ["sorcerer", "wizard"],
      "Eine berührte Kreatur kann als Aktion einen Kegel von 4,5 Metern ausatmen – Säure, Blitz, Feuer, Gift oder Kälte, 3W6 Schaden bei misslungenem Rettungswurf.", "XGE"),

    // --- Grad 3 ----------------------------------------------------------
    s("phb-conjure-barrage", "Geschosssalve", 3, "Beschwörung", "1 Aktion", "Selbst (18-m-Kegel)", "V, S, M", "Sofort",
      ["ranger"],
      "Du wirfst eine Waffe oder ein Geschoss in die Luft, und ein ganzer Schwarm davon prasselt in einem Kegel von 18 Metern herab: 3W8 Schaden der Waffenart, halb so viel bei bestandenem Geschicklichkeitsrettungswurf."),
    s("phb-lightning-arrow", "Blitzpfeil", 3, "Verwandlung", "1 Bonusaktion", "Selbst", "V, S", "Konzentration, bis zu 1 Minute",
      ["ranger"],
      "Dein nächstes Geschoss wird zum Blitz: 4W8 Blitzschaden statt des normalen Schadens, und Funken springen auf alles im Umkreis von 3 Metern über."),
    s("phb-elemental-weapon", "Elementarwaffe", 3, "Verwandlung", "1 Aktion", "Berührung", "V, S", "Konzentration, bis zu 1 Stunde",
      ["druid", "paladin", "ranger"],
      "Eine nichtmagische Waffe erhält +1 auf Angriffs- und Schadenswürfe sowie 1W4 zusätzlichen Schaden einer Art deiner Wahl: Säure, Blitz, Feuer, Kälte oder Donner."),
    s("phb-feign-death", "Scheintod", 3, "Nekromantie", "1 Aktion", "Berührung", "V, S, M", "1 Stunde",
      ["bard", "cleric", "druid", "wizard"],
      "Eine berührte Freiwillige verfällt in einen todesähnlichen Zustand: für jede Prüfung tot, blind und handlungsunfähig, dafür resistent gegen alles außer psychischem Schaden."),
    s("phb-hunger-of-hadar", "Hunger von Hadar", 3, "Beschwörung", "1 Aktion", "45 m", "V, S, M", "Konzentration, bis zu 1 Minute",
      ["warlock"],
      "Du öffnest ein Loch ins Leere: eine lichtlose Sphäre von 6 Metern Durchmesser. Wer darin beginnt, erleidet Kälteschaden; wer darin endet, wird von unsichtbaren Mäulern angeknabbert."),
    s("phb-blinding-smite", "Blendender Hieb", 3, "Hervorrufung", "1 Bonusaktion", "Selbst", "V", "Konzentration, bis zu 1 Minute",
      ["paladin"],
      "Der nächste Treffer flammt gleißend auf: 3W8 zusätzlicher gleißender Schaden, und bei misslungenem Konstitutionsrettungswurf ist das Ziel geblendet."),
    s("phb-crusaders-mantle", "Mantel des Kreuzfahrers", 3, "Hervorrufung", "1 Aktion", "Selbst (9 m)", "V", "Konzentration, bis zu 1 Minute",
      ["paladin"],
      "Heilige Kraft strahlt von dir aus. Jede verbündete Kreatur im Umkreis von 9 Metern richtet mit Waffenangriffen 1W4 zusätzlichen gleißenden Schaden an."),
    s("xge-thunder-step", "Donnerschritt", 3, "Beschwörung", "1 Aktion", "27 m", "V", "Sofort",
      ["sorcerer", "warlock", "wizard"],
      "Du verschwindest mit einem Donnerschlag und erscheinst an einem sichtbaren Ort wieder. Alles um deinen Ausgangspunkt erleidet 3W10 Donnerschaden.", "XGE"),

    // --- Grad 4 ----------------------------------------------------------
    s("phb-staggering-smite", "Taumelnder Hieb", 4, "Hervorrufung", "1 Bonusaktion", "Selbst", "V", "Konzentration, bis zu 1 Minute",
      ["paladin"],
      "Der nächste Treffer erschüttert Geist und Körper: 4W6 zusätzlicher psychischer Schaden, und bei misslungenem Weisheitsrettungswurf hat das Ziel Nachteil auf Angriffe und Attributswürfe und verliert seine Reaktion."),
    s("phb-aura-of-life", "Aura des Lebens", 4, "Bannmagie", "1 Aktion", "Selbst (9 m)", "V", "Konzentration, bis zu 10 Minuten",
      ["paladin"],
      "Lebensschützende Energie umgibt dich im Umkreis von 9 Metern: Verbündete sind resistent gegen nekrotischen Schaden, ihr Trefferpunktemaximum kann nicht gesenkt werden, und wer bei 0 Trefferpunkten liegt, erholt sich zu Beginn seines Zuges auf 1."),
    s("phb-aura-of-purity", "Aura der Reinheit", 4, "Bannmagie", "1 Aktion", "Selbst (9 m)", "V", "Konzentration, bis zu 10 Minuten",
      ["paladin"],
      "Im Umkreis von 9 Metern sind Verbündete gegen Krankheiten gefeit, resistent gegen Giftschaden und haben Vorteil auf Rettungswürfe gegen eine ganze Reihe von Zuständen."),
    s("xge-sickening-radiance", "Zehrendes Leuchten", 4, "Hervorrufung", "1 Aktion", "36 m", "V, S", "Konzentration, bis zu 10 Minuten",
      ["sorcerer", "warlock", "wizard"],
      "Fahles grünes Licht füllt eine Sphäre von 9 Metern Durchmesser. Wer darin seinen Zug beginnt oder sie betritt, erleidet 4W10 gleißenden Schaden und sammelt Erschöpfung.", "XGE"),

    // --- Grad 5 ----------------------------------------------------------
    s("phb-conjure-volley", "Geschosshagel", 5, "Beschwörung", "1 Aktion", "45 m", "V, S, M", "Sofort",
      ["ranger"],
      "Ein wahrer Regen aus Pfeilen oder Geschossen geht über einem Zylinder von 12 Metern Radius nieder: 8W8 Schaden der Waffenart, halb so viel bei bestandenem Geschicklichkeitsrettungswurf."),
    s("phb-swift-quiver", "Flinker Köcher", 5, "Verwandlung", "1 Bonusaktion", "Berührung", "V, S, M", "Konzentration, bis zu 1 Minute",
      ["ranger"],
      "Dein Köcher füllt sich unablässig von selbst nach. In jedem Zug kannst du als Bonusaktion zwei zusätzliche Fernkampfangriffe machen."),
    s("phb-banishing-smite", "Verbannender Hieb", 5, "Bannmagie", "1 Bonusaktion", "Selbst", "V", "Konzentration, bis zu 1 Minute",
      ["paladin"],
      "Der nächste Treffer richtet 5W10 zusätzlichen Wuchtschaden an. Fällt das Ziel dadurch unter 50 Trefferpunkte, verbannst du es für die Dauer auf seine Heimatebene."),
    s("phb-destructive-wave", "Zerstörungswelle", 5, "Hervorrufung", "1 Aktion", "Selbst (9 m)", "V", "Sofort",
      ["paladin"],
      "Du schlägst auf den Boden, und eine Woge geweihter Kraft rollt hinaus: 5W6 Donnerschaden plus 5W6 gleißender oder nekrotischer Schaden, und wer den Rettungswurf verpatzt, fällt hin."),
    s("phb-circle-of-power", "Kreis der Macht", 5, "Bannmagie", "1 Aktion", "Selbst (9 m)", "V", "Konzentration, bis zu 10 Minuten",
      ["paladin"],
      "Göttliche Energie umgibt dich. Verbündete im Umkreis von 9 Metern haben Vorteil auf Rettungswürfe gegen Zauber, und bei einem gelungenen Wurf für halben Schaden nehmen sie gar keinen."),
    s("xge-steel-wind-strike", "Stahlwindschlag", 5, "Beschwörung", "1 Aktion", "9 m", "S, M", "Sofort",
      ["ranger", "wizard"],
      "Du wirst für einen Wimpernschlag zum Wind: Bis zu fünf Kreaturen in Reichweite erleiden je 6W10 Kraftschaden, und danach stehst du an einem Ort deiner Wahl neben einem der Ziele.", "XGE"),
    s("xge-synaptic-static", "Synaptisches Rauschen", 5, "Verzauberung", "1 Aktion", "36 m", "V, S", "Sofort",
      ["bard", "sorcerer", "warlock", "wizard"],
      "Denkende Wesen in einer Sphäre von 6 Metern Durchmesser erleiden 8W6 psychischen Schaden; wer den Rettungswurf verpatzt, würfelt eine Weile lang mit einem Abzug auf Angriffe und Attributswürfe.", "XGE"),
    s("xge-holy-weapon", "Heilige Waffe", 5, "Hervorrufung", "1 Bonusaktion", "Berührung", "V, S", "Konzentration, bis zu 1 Stunde",
      ["cleric", "paladin"],
      "Eine Waffe wird von Licht durchdrungen: 2W8 zusätzlicher gleißender Schaden, und du kannst sie als Aktion in einem Blitz zerbersten lassen, der Umstehende blendet.", "XGE"),

    // --- Grad 6 bis 8 ----------------------------------------------------
    s("xge-soul-cage", "Seelenkäfig", 6, "Nekromantie", "1 Reaktion", "18 m", "V, S, M", "8 Stunden",
      ["warlock", "wizard"],
      "Du fängst die Seele einer soeben gestorbenen Kreatur in einem Käfig. Aus ihr kannst du Heilung, Antworten, Vorteil oder Glück ziehen – sechsmal, dann ist sie verbraucht.", "XGE"),
    s("xge-tensers-transformation", "Tensers Verwandlung", 6, "Verwandlung", "1 Aktion", "Selbst", "V, S, M", "Konzentration, bis zu 10 Minuten",
      ["wizard"],
      "Magie verwandelt dich in eine Kriegerin: temporäre Trefferpunkte, Übung mit Rüstung und Waffen, ein zusätzlicher Angriff und Vorteil auf Angriffswürfe – zaubern kannst du dabei nicht.", "XGE"),
    s("xge-crown-of-stars", "Krone der Sterne", 7, "Hervorrufung", "1 Aktion", "Selbst", "V, S", "1 Stunde",
      ["sorcerer", "warlock", "wizard"],
      "Sieben Lichtfunken kreisen um deinen Kopf. Als Bonusaktion schleuderst du einen davon: 4W12 gleißender Schaden bei einem Treffer.", "XGE"),
    s("xge-power-word-pain", "Machtwort: Schmerz", 7, "Verzauberung", "1 Aktion", "18 m", "V", "Sofort",
      ["sorcerer", "warlock", "wizard"],
      "Ein Wort wirft eine Kreatur mit höchstens 100 Trefferpunkten in lähmenden Schmerz: halbierte Bewegungsrate, Nachteil auf fast alles, und Zaubern gelingt nur mit einer Probe.", "XGE"),
    s("xge-abi-dalzims-horrid-wilting", "Abi-Dalzims schreckliches Verdorren", 8, "Nekromantie", "1 Aktion", "45 m", "V, S, M", "Sofort",
      ["sorcerer", "wizard"],
      "Du entziehst allem in einem Würfel von 9 Metern Kantenlänge die Feuchtigkeit: 12W8 nekrotischer Schaden, Pflanzen und Wasserelementare trifft es besonders hart.", "XGE"),
    s("xge-maddening-darkness", "Wahnsinnige Finsternis", 8, "Hervorrufung", "1 Aktion", "45 m", "V, M", "Konzentration, bis zu 10 Minuten",
      ["warlock", "wizard"],
      "Magische Finsternis füllt eine Sphäre von 18 Metern Durchmesser, und aus ihr dringt ein Stimmengewirr, das 8W8 psychischen Schaden anrichtet.", "XGE"),

    // --- Grad 9 ----------------------------------------------------------
    s("tce-blade-of-disaster", "Klinge des Verderbens", 9, "Beschwörung", "1 Bonusaktion", "18 m", "V, S", "Konzentration, bis zu 1 Minute",
      ["sorcerer", "warlock", "wizard"],
      "Du rufst einen Riss in Gestalt einer Klinge herbei. Sie führt zwei Angriffe zu je 4W12 Kraftschaden, gilt schon bei einer 18 als kritischer Treffer und verdreifacht dabei ihre Würfel. In jedem Zug kannst du sie als Bonusaktion bis zu 9 Meter weit versetzen – auch durch feste Materie hindurch.", "TCE"),
    s("xge-psychic-scream", "Psychischer Schrei", 9, "Verzauberung", "1 Aktion", "27 m", "S", "Sofort",
      ["bard", "sorcerer", "warlock", "wizard"],
      "Bis zu zehn Kreaturen zerspringt der Verstand: 14W6 psychischer Schaden und Betäubung, bei bestandenem Intelligenzrettungswurf halber Schaden und keine Betäubung.", "XGE"),
    s("xge-invulnerability", "Unverwundbarkeit", 9, "Bannmagie", "1 Aktion", "Selbst", "V, S, M", "Konzentration, bis zu 10 Minuten",
      ["wizard"],
      "Für die Dauer bist du gegen jeden Schaden immun – gleich welcher Art und Quelle.", "XGE"),
    s("xge-mass-polymorph", "Massenverwandlung", 9, "Verwandlung", "1 Aktion", "36 m", "V, S, M", "Konzentration, bis zu 1 Stunde",
      ["bard", "sorcerer", "wizard"],
      "Du verwandelst bis zu zehn Kreaturen in Bestien deiner Wahl. Jede erhält die Werte ihrer neuen Gestalt und kehrt zurück, wenn deren Trefferpunkte aufgebraucht sind.", "XGE"),
    s("xge-time-ravage", "Zeitraffung", 9, "Nekromantie", "1 Aktion", "27 m", "V, S, M", "Sofort",
      ["sorcerer", "wizard"],
      "Die Zeit stürzt über eine Kreatur herein: 10W12 nekrotischer Schaden, und bei misslungenem Konstitutionsrettungswurf altert sie zusehends und stirbt in wenigen Stunden, wenn niemand sie heilt.", "XGE"),
  ];

  // --- Namensdubletten aufloesen ---------------------------------------
  // Zwei Paare unterschiedlicher Zauber tragen im Datensatz denselben
  // deutschen Namen. In der nach Graden gegliederten Auswahlliste stehen dann
  // zweimal "Weissagung", ohne dass sich sagen liesse, welche welche ist.
  // Die deutsche Ausgabe unterscheidet sie, also tun wir das auch.
  const UMBENANNT = {
    "srd-divination": "Wahrsagung",          // war "Weissagung" wie srd-augury
    "srd-mass-cure-wounds": "Massenwundenheilung", // war "Massenheilung" wie srd-mass-heal
  };
  for (const spell of D.spells) {
    const neu = UMBENANNT[spell.slug];
    if (neu) spell.name = neu;
  }

  // Nur einhaengen, was es noch nicht gibt - so bleibt die Datei auch dann
  // harmlos, wenn einer der Zauber spaeter in js/data.js auftaucht.
  const vorhanden = new Set(D.spells.map((x) => x.slug));
  const namen = new Set(D.spells.map((x) => x.name));
  for (const spell of NEU) {
    if (vorhanden.has(spell.slug) || namen.has(spell.name)) continue;
    D.spells.push(spell);
  }
})();
