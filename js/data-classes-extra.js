// Erweitert die 12 offiziellen Kernklassen (6 aus data.js, 6 aus
// data-srd-extra.js) um die fehlenden Klassenmerkmale bis Stufe 20 und um
// weitere Unterklassen. Verändert KEINE bestehenden Klassenobjekte oder
// Stufen - ergänzt nur, was heute fehlt (jede Klasse hatte bisher genau eine
// Unterklasse und Merkmale nur bis etwa Stufe 5).
//
// Mechanik ist nicht schutzfähig (nur der genaue Wortlaut eines Regelwerks
// ist es) - die Texte hier sind eigene deutsche Formulierungen der
// offiziellen 5e-Mechanik. Bei SRD-Inhalten (Kernklasse + ihre erste
// Unterklasse) ist das ohnehin unproblematisch, da SRD 5.1 unter CC-BY-4.0
// steht. Bei PHB-Unterklassen (Namen/Stufen/Mechanik sind Fakten, keine
// urheberrechtlich geschützte Ausdrucksform) ist die Prosa hier komplett neu
// geschrieben. Homebrew-Unterklassen sind vollständig eigene Erfindungen.
(function () {
  const D = window.DND_DATA;
  if (!D) return;

  // { name, text } statt blanker Strings, wie lib.js es seit dieser PR liest.
  const f = (name, text) => ({ name, text });

  function findClass(slug) {
    return D.classes.find((c) => c.slug === slug);
  }
  // Ergänzt featuresByLevel um neue Stufen, ohne vorhandene zu überschreiben.
  function addLevels(cls, levels) {
    cls.featuresByLevel = cls.featuresByLevel || {};
    for (const [lvl, feats] of Object.entries(levels)) {
      if (cls.featuresByLevel[lvl]) continue;
      cls.featuresByLevel[lvl] = feats;
    }
  }
  // Ergänzt eine bestehende Unterklasse (per Slug) um weitere Stufen.
  function extendSubclass(cls, slug, levels) {
    const s = (cls.subclasses || []).find((x) => x.slug === slug);
    if (!s) return;
    s.featuresByLevel = s.featuresByLevel || {};
    for (const [lvl, feats] of Object.entries(levels)) {
      if (s.featuresByLevel[lvl]) continue;
      s.featuresByLevel[lvl] = feats;
    }
  }
  // Eine Unterklasse umbenennen bzw. ein Merkmal umbenennen - fuer die
  // Faelle, in denen der erzeugte Bestand in js/data.js einen falschen
  // deutschen Namen traegt.
  function benenneSubclass(cls, slug, name) {
    const s = (cls.subclasses || []).find((x) => x.slug === slug);
    if (s) s.name = name;
  }
  function benenneMerkmal(cls, slug, stufe, alt, neu) {
    const liste = (cls.subclasses || []).find((x) => x.slug === slug)?.featuresByLevel?.[stufe];
    if (!Array.isArray(liste)) return;
    const i = liste.findIndex((x) => (typeof x === "string" ? x : x?.name) === alt);
    if (i < 0) return;
    liste[i] = typeof liste[i] === "string" ? neu : { ...liste[i], name: neu };
  }
  function ergaenzeMerkmal(cls, slug, stufe, merkmal) {
    const s = (cls.subclasses || []).find((x) => x.slug === slug);
    if (!s) return;
    s.featuresByLevel = s.featuresByLevel || {};
    const liste = (s.featuresByLevel[stufe] = s.featuresByLevel[stufe] || []);
    const name = typeof merkmal === "string" ? merkmal : merkmal?.name;
    if (!liste.some((x) => (typeof x === "string" ? x : x?.name) === name)) liste.push(merkmal);
  }
  function addSubclass(cls, o) {
    cls.subclasses = cls.subclasses || [];
    cls.subclasses.push({
      ...o,
      id: o.slug,
      classSlug: cls.slug,
      textSource: "original",
    });
  }
  function official(slug, name, description, featuresByLevel, source) {
    return { slug, name, description, featuresByLevel, source: source || "PHB", isHomebrew: false };
  }
  function homebrew(slug, name, description, featuresByLevel) {
    return { slug, name, description, featuresByLevel, source: "HOMEBREW", isHomebrew: true };
  }

  // ===================================================================
  // Barbar (barbarian)
  // ===================================================================
  {
    const c = findClass("barbarian");
    if (c) {
      addLevels(c, {
        4: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        7: [f("Instinktives Weichen", "Wenn du eine Rettungswurfprobe auf Geschicklichkeit gegen einen Effekt ablegst, den du sehen kannst, kannst du deine Reaktion nutzen, um den Wurf mit Vorteil abzulegen.")],
        8: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        9: [f("Brutaler Kritischer Treffer", "Du kannst bei einem kritischen Treffer mit einem Nahkampfangriff einen zusätzlichen Schadenswürfel würfeln (bei Stufe 13 zwei, bei Stufe 17 drei).")],
        11: [f("Rasende Erneuerung", "Fällst du während des Kampfrauschs auf 0 Trefferpunkte und stirbst nicht sofort, kannst du einen Konstitutionsrettungswurf gegen SG 10 ablegen. Gelingt er, bleibst du stattdessen bei 1 Trefferpunkt. Jede weitere Anwendung erhöht den SG um 5; nach einer kurzen oder langen Rast steht er wieder bei 10.")],
        12: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        13: [f("Brutaler Kritischer Treffer (2 Würfel)", "Ein zweiter zusätzlicher Schadenswürfel bei kritischen Nahkampftreffern.")],
        15: [f("Beharrlicher Zorn", "Dein Kampfrausch endet nicht mehr vorzeitig, außer du wirst bewusstlos oder beendest ihn selbst.")],
        16: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        17: [f("Brutaler Kritischer Treffer (3 Würfel)", "Ein dritter zusätzlicher Schadenswürfel bei kritischen Nahkampftreffern.")],
        18: [f("Unbezähmbare Ausdauer", "Ist das Ergebnis einer Stärkeprobe niedriger als dein Stärkewert, kannst du statt des Ergebnisses den Stärkewert nehmen.")],
        19: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        20: [f("Primaler Champion", "Deine Stärke und Konstitution steigen dauerhaft um 4, bis zu einem Maximum von 24.")],
      });
      extendSubclass(c, "path-of-the-berserker", {
        10: [f("Einschüchterndes Auftreten", "Als Aktion kannst du ein Wesen in Sichtweite mit Furcht erfüllen; es muss eine Weisheitsrettung bestehen oder wird bis zum Ende deines nächsten Zuges verängstigt.")],
        14: [f("Rasende Vergeltung", "Wirst du während des Kampfrauschs verletzt, kannst du als Reaktion einen Nahkampfangriff gegen den Angreifer ausführen, sofern er in Reichweite ist.")],
      });
      addSubclass(c, official(
        "path-of-the-totem-warrior", "Pfad des Totemkriegers",
        "Barbaren, die eine spirituelle Verbindung zu einem Totemtier eingehen und dessen Kraft in Kampf und Ritual anrufen.",
        {
          3: [f("Geisterbeschwörer", "Du erhältst Zugang zu einem einfachen Ritual, das dich mit der Geisterwelt verbindet, und wählst ein Totemtier (Bär, Adler oder Wolf), dessen Merkmal dir sofort einen Vorteil verleiht."),
              f("Totemmerkmal", "Der Bär macht dich widerstandsfähig gegen fast allen Schaden während des Kampfrauschs, der Adler erlaubt dir eine Bonusaktion für den Rückzug, der Wolf gewährt Verbündeten Vorteil gegen Gegner neben dir.")],
          6: [f("Aspekt des Totemtiers", "Du erhältst ein dauerhaftes, an dein Totemtier gebundenes Merkmal, etwa erhöhtes Tragegewicht (Bär), verbesserte Sprungweite (Adler) oder ein untrügliches Gespür für nahe Kreaturen (Wolf).")],
          10: [f("Totemvorzeichen", "Ein weiteres rituelles Merkmal deines Totemtiers, das dir Einblicke oder Schutz jenseits des Kampfes gewährt.")],
          14: [f("Totemwächter", "Das mächtigste Merkmal deines Totemtiers offenbart sich - etwa unermessliche Zähigkeit oder die Fähigkeit, in seiner Gestalt zu erscheinen.")],
        }, "PHB",
      ));
      addSubclass(c, homebrew(
        "path-of-the-ashen-wake", "Pfad der Aschenwoge",
        "Barbaren, die ihren Zorn aus verbranntem Land und Verlust schöpfen; ihr Kampfrausch hüllt sie in Glut und Rauch.",
        {
          3: [f("Glutmantel", "Während deines Kampfrauschs verursachen Nahkampftreffer gegen dich zusätzlichen Feuerschaden bei deinem Angreifer.")],
          6: [f("Aschenspur", "Du kannst dich einmal pro Kampfrausch als Bonusaktion in einer Rauchwolke bis zu 3 Metern versetzen, ohne Gelegenheitsangriffe zu provozieren.")],
          14: [f("Verzehrende Woge", "Einmal pro langer Rast kannst du deinen Kampfrausch in einer Druckwelle entladen, die nahe Gegner zurückstößt und versengt.")],
        },
      ));
      addSubclass(c, homebrew(
        "path-of-the-broken-chain", "Pfad der zerbrochenen Kette",
        "Ehemals Versklavte oder Gefangene, deren Zorn sich gegen Unterdrückung und Fesseln jeder Art richtet.",
        {
          3: [f("Kettensprenger", "Während des Kampfrauschs endest du automatisch Effekte, die dich festhalten oder fesseln, sobald du am Zug bist.")],
          6: [f("Trotziger Wille", "Du hast Vorteil auf Rettungswürfe gegen Bezauberung und Einschüchterung, während du im Kampfrausch bist.")],
          14: [f("Befreiungsschlag", "Wenn du im Kampfrausch einen kritischen Treffer erzielst, kann ein verbündetes Wesen in der Nähe sofort einen Zustand wie Gefesselt oder Gepackt beenden.")],
        },
      ));
    }
  }

  // ===================================================================
  // Barde (bard)
  // ===================================================================
  {
    const c = findClass("bard");
    if (c) {
      addLevels(c, {
        3: [f("Bardenkollegium", "Du schließt dich einem Bardenkollegium an, das dir bei Stufe 3 und erneut bei Stufe 6 und 14 weitere Merkmale verleiht."),
            f("Fachkenntnis", "Du wählst zwei Fertigkeiten, in denen du geübt bist; dein Übungsbonus verdoppelt sich bei Proben mit ihnen.")],
        4: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        5: [f("Bardische Inspiration (W8)", "Dein Inspirationswürfel wird zu einem W8."),
            f("Schriftfont der Inspiration", "Du erhältst deine verbrauchten Bardische-Inspiration-Würfel bei einer kurzen oder langen Rast zurück.")],
        6: [f("Gegenzauber", "Als Reaktion kannst du selbst oder ein Verbündeter in Hörweite einen Rettungswurf gegen Bezauberung oder Furcht mit Vorteil ablegen, indem du beruhigende Musik oder Worte einsetzt.")],
        8: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        9: [f("Liederkunde (W8)", "Der Würfel deiner Liederkunde wird zu einem W8.")],
        10: [f("Bardische Inspiration (W10)", "Dein Inspirationswürfel wird zu einem W10."),
             f("Fachkenntnis (weitere)", "Zwei weitere Fertigkeiten deiner Wahl profitieren von deiner Fachkenntnis."),
             f("Magische Geheimnisse", "Du lernst zwei Zauber beliebiger Klassenlisten, die für dich als Bardenzauber gelten.")],
        12: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        13: [f("Liederkunde (W10)", "Der Würfel deiner Liederkunde wird zu einem W10.")],
        14: [f("Magische Geheimnisse (weitere)", "Zwei weitere Zauber beliebiger Klassenlisten gelten für dich als Bardenzauber.")],
        15: [f("Bardische Inspiration (W12)", "Dein Inspirationswürfel wird zu einem W12.")],
        16: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        17: [f("Liederkunde (W12)", "Der Würfel deiner Liederkunde wird zu einem W12.")],
        18: [f("Magische Geheimnisse (weitere)", "Zwei weitere Zauber beliebiger Klassenlisten gelten für dich als Bardenzauber.")],
        19: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        20: [f("Übernatürliche Inspiration", "Wenn ein Wesen einen deiner Bardische-Inspiration-Würfel verwendet, erhältst du ihn zurück, sobald es keine Aktion mehr sichtbar durchführt oder der Effekt endet.")],
      });
      extendSubclass(c, "lore", {
        6: [f("Zusätzliche magische Geheimnisse", "Du lernst zwei weitere Zauber beliebiger Klassenlisten als Bardenzauber.")],
        14: [f("Verblüffende Vielseitigkeit", "Du kannst deine Bardische Inspiration einsetzen, um dir selbst zu einer sonst nicht möglichen Fertigkeitsprobe zu verhelfen.")],
      });
      addSubclass(c, official(
        "college-of-valor", "Kolleg der Tapferkeit",
        "Barden, die die Taten von Helden in Liedern verewigen und selbst zu Kriegern werden, die Schlachten mit Musik und Klinge gleichermaßen prägen.",
        {
          3: [f("Zusätzliche Übungen", "Du wirst geübt mit mittleren Rüstungen, Schilden und Kriegswaffen."),
              f("Kampflieder", "Eine Kreatur, die einen Inspirationswürfel von dir hat, kann ihn auf den Schadenswurf eines Waffentreffers addieren – oder als Reaktion auf ihre Rüstungsklasse gegen einen Angriff, nachdem sie den Angriffswurf gesehen hat, aber bevor feststeht, ob er trifft.")],
          6: [f("Extra-Angriff", "Du kannst zweimal angreifen, statt einmal, wenn du die Angriffsaktion nutzt.")],
          14: [f("Kämpferische Improvisation", "Wirkst du als Aktion einen Bardenzauber, kannst du als Bonusaktion einen Waffenangriff ausführen.")],
        }, "PHB",
      ));
      addSubclass(c, homebrew(
        "college-of-shadows", "Kolleg der Schatten",
        "Barden, die im Verborgenen wirken - Spione, Erzähler verbotener Geschichten und Meister der Andeutung.",
        {
          3: [f("Flüsterlied", "Deine Bardische Inspiration kann lautlos übertragen werden; nur das Zielwesen bemerkt die Wirkung.")],
          6: [f("Schattenschritt", "Einmal pro kurzer Rast kannst du dich als Bonusaktion aus dem Dunkel heraus bis zu 6 Meter teleportieren, wenn du dich in Dunkelheit oder Schatten befindest.")],
          14: [f("Unsichtbarer Erzähler", "Du kannst einmal pro langer Rast einen Zauber der 3. Stufe oder niedriger wirken, ohne eine Verbalkomponente zu benötigen, ohne dass Beobachter die Quelle erkennen.")],
        },
      ));
      addSubclass(c, homebrew(
        "college-of-stars", "Kolleg der Sterne",
        "Barden, die Sternbilder als lebendige Geschichten begreifen und ihre Magie aus dem Nachthimmel schöpfen.",
        {
          3: [f("Sternbildform", "Als Bonusaktion nimmst du eine schimmernde Sternbild-Gestalt an, die dir kurzzeitig Vorteil auf eine Fertigkeitsprobe deiner Wahl gewährt.")],
          6: [f("Himmelskarte", "Du kannst dich und Verbündete in Sichtweite nie unter freiem Nachthimmel verirren, und ihr erhaltet Vorteil auf Wahrnehmungsproben bei Nacht.")],
          14: [f("Sternenfall", "Einmal pro langer Rast kannst du einen fallenden Stern beschwören, der Gegnern in einem kleinen Bereich Schaden zufügt und sie kurzzeitig blendet.")],
        },
      ));
    }
  }

  // ===================================================================
  // Druide (druid)
  // ===================================================================
  {
    const c = findClass("druid");
    if (c) {
      addLevels(c, {
        4: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent."),
            f("Wilde Gestalt (Verbesserung)", "Du kannst dich nun auch in Tiere mit einer Bewegungsrate für Fliegen oder Schwimmen verwandeln, sofern ihre Herausforderungsgrad niedrig genug ist.")],
        8: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent."),
            f("Wilde Gestalt (weitere Verbesserung)", "Die maximale Herausforderungsgrad der Tiere, in die du dich verwandeln kannst, steigt weiter.")],
        12: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        16: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        18: [f("Zeitloser Körper", "Du alterst langsamer - für jedes Jahrzehnt vergehen für deinen Körper nur zehn Jahre."),
             f("Zaubertricks der Bestien", "Du kannst in Tiergestalt weiterhin Zaubertricks wirken, die keine Materialkomponenten benötigen.")],
        19: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        20: [f("Erzdruide", "Du kannst deine Wilde Gestalt unbegrenzt oft ohne Ausgabe von Zauberplätzen nutzen.")],
      });
      extendSubclass(c, "circle-of-the-land", {
        6: [f("Landgebundene Erholung", "Du kannst als Aktion einen begrenzten Vorrat an Zauberplätzen zurückgewinnen, deren Gesamtstufe nicht höher ist als die Hälfte deiner Druidenstufe (aufgerundet).")],
        10: [f("Naturheiligtum", "Elementare und Feenwesen können dich weder bezaubern noch verängstigen, und du bist immun gegen Gift und Krankheiten.")],
        14: [f("Hüterin des Landes", "Greift dich ein Tier oder eine Pflanzenkreatur an, muss es einen Weisheitsrettungswurf gegen deinen Zauber-SG ablegen. Misslingt er, muss es ein anderes Ziel wählen, sonst verfehlt der Angriff automatisch. Gelingt er, ist es 24 Stunden lang gegen diese Wirkung immun.")],
      });
      addSubclass(c, official(
        "circle-of-the-moon", "Zirkel des Mondes",
        "Druiden, die ihre Wilde Gestalt als primäres Kampfwerkzeug begreifen und im Tierkörper ihre größte Stärke finden.",
        {
          2: [f("Kampfgestalt", "Du kannst deine Wilde Gestalt als Bonusaktion einsetzen und dich in mächtigere Kampftiere verwandeln, deren Herausforderungsgrad über der normalen Grenze liegt.")],
          6: [f("Primaler Schlag", "Deine Angriffe in Tiergestalt gelten als magisch für die Zwecke, Resistenzen und Immunitäten gegen nichtmagische Angriffe zu überwinden.")],
          10: [f("Elementargestalt", "Du kannst einen Zauberplatz ausgeben, um dich in ein Elementarwesen zu verwandeln, statt in ein Tier.")],
          14: [f("Erzgestalt", "Du kannst Gestalt verändern nach Belieben wirken, ohne einen Zauberplatz zu verbrauchen.")],
        }, "PHB",
      ));
      addSubclass(c, homebrew(
        "circle-of-ash", "Zirkel der Asche",
        "Druiden, die den Kreislauf aus Feuer und Wiedergeburt verehren und verbrannte Erde als Ausgangspunkt neuen Lebens begreifen.",
        {
          2: [f("Aschenatem", "Du kannst als Aktion eine kleine Wolke aus heißer Asche erzeugen, die Sicht blockiert und Gegnern darin leichten Feuerschaden zufügt.")],
          6: [f("Wiedergeburt aus der Glut", "Einmal pro langer Rast kannst du einen frisch verbrannten Bereich sofort in fruchtbaren Boden verwandeln, der Verbündeten beim Rasten zusätzliche Heilung gewährt.")],
          14: [f("Phönixfunke", "Wenn du auf 0 Trefferpunkte fällst, kannst du einmal pro langer Rast stattdessen mit der Hälfte deiner Trefferpunkte in einem Aschewirbel wieder aufstehen.")],
        },
      ));
      addSubclass(c, homebrew(
        "circle-of-the-deep-roots", "Zirkel der tiefen Wurzeln",
        "Druiden, die ihre Magie aus unterirdischen Pilznetzwerken und uralten Wurzelgeflechten schöpfen.",
        {
          2: [f("Wurzelgeflecht", "Du kannst dich als Aktion durch den Boden mit einem Baum oder Pilzgeflecht in Sichtweite verbinden und Informationen über die nähere Umgebung erfahren.")],
          6: [f("Sporennebel", "Du kannst eine Wolke leuchtender Sporen freisetzen, die verbündete Wesen darin vor Gift und Krankheit schützt.")],
          14: [f("Wanderende Wurzeln", "Einmal pro kurzer Rast kannst du Wurzeln aus dem Boden schießen lassen, die einen Bereich in schwieriges Gelände verwandeln und Gegner darin festhalten.")],
        },
      ));
    }
  }

  // ===================================================================
  // Hexenmeister (warlock)
  // ===================================================================
  {
    const c = findClass("warlock");
    if (c) {
      addLevels(c, {
        4: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        8: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        11: [f("Mystisches Arkanum (6. Grad)", "Du lernst einen Zauber 6. Grades, den du einmal pro langer Rast ohne Zauberplatz wirken kannst.")],
        12: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        13: [f("Mystisches Arkanum (7. Grad)", "Du lernst einen Zauber 7. Grades, den du einmal pro langer Rast ohne Zauberplatz wirken kannst.")],
        15: [f("Mystisches Arkanum (8. Grad)", "Du lernst einen Zauber 8. Grades, den du einmal pro langer Rast ohne Zauberplatz wirken kannst.")],
        16: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        17: [f("Mystisches Arkanum (9. Grad)", "Du lernst einen Zauber 9. Grades, den du einmal pro langer Rast ohne Zauberplatz wirken kannst.")],
        19: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        20: [f("Erzhexer", "Du erhältst zwei zusätzliche Zauberplätze, die sich bei einer kurzen oder langen Rast erneuern.")],
      });
      extendSubclass(c, "the-fiend", {
        10: [f("Höllische Widerstandskraft", "Du bist resistent gegen einen Schadenstyp deiner Wahl, den du bei jeder langen Rast neu bestimmen kannst.")],
        14: [f("Sturz in die Hölle", "Triffst du eine Kreatur mit einem Angriff, kannst du sie sofort durch die niederen Ebenen schleudern. Am Ende deines nächsten Zuges kehrt sie an ihren Platz zurück; ist sie kein Unhold, nimmt sie dabei 10W10 psychischen Schaden. Danach erst wieder nach einer langen Rast.")],
      });
      addSubclass(c, official(
        "the-archfey", "Der Archfeenpatron",
        "Hexenmeister, deren Pakt sie mit einem mächtigen Wesen des Feenreichs verbindet - launisch, schön und gefährlich zugleich.",
        {
          1: [f("Bezauberndes Erscheinen", "Als Aktion muss jede Kreatur in einem Würfel von 3 Metern Kantenlänge, der von dir ausgeht, einen Weisheitsrettungswurf gegen deinen Zauber-SG bestehen, sonst ist sie nach deiner Wahl bis zum Ende deines nächsten Zuges bezaubert oder verängstigt. Danach erst wieder nach einer kurzen oder langen Rast.")],
          6: [f("Feenflucht", "Nimmst du Schaden, kannst du als Reaktion unsichtbar werden und dich bis zu 18 Meter weit an einen freien Ort teleportieren, den du sehen kannst. Die Unsichtbarkeit hält bis zum Beginn deines nächsten Zuges oder bis du angreifst oder einen Zauber wirkst. Danach erst wieder nach einer kurzen oder langen Rast.")],
          10: [f("Bezaubernder Blick", "Du kannst Wesen in Sichtweite mit Furcht oder Bezauberung erfüllen; wer den Rettungswurf verpatzt, ist bis zum Ende deines nächsten Zuges gebannt.")],
          14: [f("Dunkle Verwandlung", "Als Aktion wählst du eine Kreatur in 18 Metern, die du sehen kannst. Sie muss einen Weisheitsrettungswurf gegen deinen Zauber-SG bestehen oder ist 1 Minute lang – solange du dich konzentrierst – nach deiner Wahl bezaubert oder verängstigt und in einer Trugwelt gefangen. Die Wirkung endet, sobald sie Schaden nimmt. Danach erst wieder nach einer kurzen oder langen Rast.")],
        }, "PHB",
      ));
      addSubclass(c, homebrew(
        "the-drowned-god", "Der ertrunkene Gott",
        "Ein Patron aus vergessenen Tiefen des Ozeans, der seinen Hexenmeistern Macht über Wasser, Druck und Fäulnis leiht.",
        {
          1: [f("Atem der Tiefe", "Du kannst unbegrenzt unter Wasser atmen und erhältst eine Bewegungsrate für Schwimmen gleich deiner normalen Bewegungsrate.")],
          6: [f("Sog der Strömung", "Als Bonusaktion kannst du ein Wesen in Reichweite bis zu 3 Meter zu dir heranziehen.")],
          10: [f("Druckwelle", "Einmal pro kurzer Rast kannst du einen Stoß aus Wasserdruck erzeugen, der Gegner in einem Bereich zurückstößt und betäubt.")],
          14: [f("Umarmung der Tiefe", "Du kannst dich einmal pro langer Rast an einen beliebigen Ort verwandeln, den du zuvor mit Wasser berührt hast, sofern er dir bekannt ist.")],
        },
      ));
      addSubclass(c, homebrew(
        "the-clockwork-choir", "Der Uhrwerkchor",
        "Ein Patron aus rätselhaften, mechanischen Wesenheiten jenseits der Zeit, deren Pakt Präzision und Vorhersehbarkeit verlangt.",
        {
          1: [f("Getakteter Segen", "Einmal pro kurzer Rast kannst du eine Probe wiederholen, nachdem du das Ergebnis gesehen hast - du musst das zweite Ergebnis behalten.")],
          6: [f("Uhrwerkschritt", "Deine Initiative gilt stets als mindestens 10, sofern nicht ohnehin höher gewürfelt.")],
          10: [f("Zeitliche Verzerrung", "Einmal pro langer Rast kannst du die Initiative eines Wesens in Sichtweite um bis zu 5 verändern.")],
          14: [f("Vorhersehung", "Du kannst einmal pro langer Rast einen Angriff, eine Rettungswurfprobe oder eine Fertigkeitsprobe (eigene oder fremde) mit Vorteil ausführen lassen, nachdem sie angesagt, aber bevor gewürfelt wurde.")],
        },
      ));
    }
  }

  // ===================================================================
  // Kämpfer (fighter)
  // ===================================================================
  {
    const c = findClass("fighter");
    if (c) {
      addLevels(c, {
        3: [f("Kriegerarchetyp", "Du wählst einen Archetyp, der dich bei den Stufen 3, 7, 10, 15 und 18 prägt.")],
        4: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        6: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        8: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        9: [f("Unbeugsam", "Du kannst einen misslungenen Rettungswurf einmal pro langer Rast erneut würfeln.")],
        11: [f("Zusätzlicher Angriff (2)", "Du kannst dreimal angreifen, statt zweimal, wenn du die Angriffsaktion nutzt.")],
        12: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        13: [f("Unbeugsam (2 Anwendungen)", "Du kannst Unbeugsam zweimal zwischen langen Rasten einsetzen.")],
        14: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        16: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        17: [f("Angriffsschub (2 Anwendungen)", "Du kannst Angriffsschub zweimal zwischen langen Rasten einsetzen."),
             f("Unbeugsam (3 Anwendungen)", "Du kannst Unbeugsam dreimal zwischen langen Rasten einsetzen.")],
        19: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        20: [f("Zusätzlicher Angriff (3)", "Du kannst viermal angreifen, statt dreimal, wenn du die Angriffsaktion nutzt.")],
      });
      extendSubclass(c, "champion", {
        7: [f("Bemerkenswerter Athlet", "Du addierst die Hälfte deines Übungsbonus (aufgerundet) auf Stärke-, Geschicklichkeits- oder Konstitutionsproben, bei denen du nicht bereits geübt bist. Zudem erhöht sich deine Sprungweite.")],
        10: [f("Zusätzlicher Kampfstil", "Du wählst einen zweiten Kampfstil aus der verfügbaren Liste.")],
        15: [f("Überlegener Kritischer Treffer", "Deine Nahkampfangriffe erzielen bereits bei einem Würfelergebnis von 18-20 einen kritischen Treffer.")],
        18: [f("Überlebender", "Hast du höchstens noch die Hälfte deiner Trefferpunkte, erhältst du zu Beginn jedes deiner Züge 5 + deinen Konstitutionsmodifikator an Trefferpunkten zurück. Bei 0 Trefferpunkten wirkt das nicht.")],
      });
      addSubclass(c, official(
        "battle-master", "Kampfmeister",
        "Kämpfer, die den Krieg als Handwerk studieren und ihre Klingen mit einem Repertoire präziser Manöver führen.",
        {
          3: [f("Kombinationsmanöver", "Du erlernst mehrere Manöver, die du mit speziellen Würfeln (Überlegenheitswürfel) verstärken kannst - etwa um Gegner niederzuwerfen, abzulenken oder zusätzlichen Schaden anzurichten."),
              f("Wissen der Kriegskunst", "Du erhältst Übung mit einem Handwerkszeug oder einer Fertigkeit deiner Wahl.")],
          7: [f("Wissender Krieger", "Ein weiteres Manöver und ein zusätzlicher Überlegenheitswürfel stehen dir zur Verfügung.")],
          10: [f("Verbesserte Kombinationsmanöver", "Du erlernst weitere Manöver aus der vollen Liste.")],
          15: [f("Meisterhafte Manöver", "Setzt du ein Manöver ein und dein Überlegenheitswürfel wird nicht verbraucht, kannst du ihn ein weiteres Mal einsetzen.")],
        }, "PHB",
      ));
      addSubclass(c, homebrew(
        "spellbreaker", "Zauberbrecher",
        "Kämpfer, die sich auf die Jagd nach Zauberwirkern spezialisiert haben und Magie mit Stahl und Willenskraft kontern.",
        {
          3: [f("Magieresistente Klinge", "Deine Waffe kann als Reaktion einen Zauber der 3. Stufe oder niedriger unterbrechen, wenn du den Wirker in Reichweite triffst - der Zauberwirker muss eine Konzentrationsprobe bestehen.")],
          7: [f("Widerständiger Wille", "Du hast Vorteil bei Rettungswürfen gegen Zaubersprüche.")],
          15: [f("Bannklinge", "Einmal pro kurzer Rast kannst du bei einem Treffer einen aktiven Zauber-Effekt am Ziel beenden, sofern seine Stufe deinen Übungsbonus nicht übersteigt.")],
        },
      ));
      addSubclass(c, homebrew(
        "iron-bulwark", "Eisener Bollwerker",
        "Kämpfer, die sich zwischen ihre Verbündeten und jede Gefahr stellen - lebende Mauern aus Stahl und Entschlossenheit.",
        {
          3: [f("Schildwall", "Solange du einen Schild trägst, erhalten Verbündete neben dir +1 auf ihre Rüstungsklasse.")],
          7: [f("Herausforderung", "Als Bonusaktion kannst du einen Gegner in Reichweite zwingen, dich anzugreifen; er hat Nachteil auf Angriffe gegen andere Ziele als dich, solange er in Reichweite bleibt.")],
          15: [f("Unerschütterlich", "Du bist immun gegen den Zustand Verängstigt und wirst nicht mehr als 3 Meter aus deiner Position verschoben, solange du stehst.")],
        },
      ));
    }
  }

  // ===================================================================
  // Kleriker (cleric)
  // ===================================================================
  {
    const c = findClass("cleric");
    if (c) {
      addLevels(c, {
        4: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        5: [f("Untote vertreiben (verbessert)", "Untote mit einer Herausforderungsgrad bis 1/2, die deinen Kanalisiere-Göttlichkeit-Effekt zum Vertreiben nicht bestehen, werden zerstört statt nur vertrieben.")],
        6: [f("Kanalisiere Göttlichkeit (2 Anwendungen)", "Du kannst Kanalisiere Göttlichkeit zweimal zwischen Rasten einsetzen.")],
        8: [f("Untote vertreiben (verbessert)", "Die Zerstörungsgrenze steigt auf Herausforderungsgrad 1.")],
        10: [f("Göttliche Intervention", "Du kannst um Eingreifen deiner Gottheit bitten; die Spielleitung entscheidet, mit welchem Effekt sie reagiert.")],
        11: [f("Untote vertreiben (verbessert)", "Die Zerstörungsgrenze steigt auf Herausforderungsgrad 2.")],
        12: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        14: [f("Untote vertreiben (verbessert)", "Die Zerstörungsgrenze steigt auf Herausforderungsgrad 3.")],
        16: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        17: [f("Untote vertreiben (verbessert)", "Die Zerstörungsgrenze steigt auf Herausforderungsgrad 4.")],
        18: [f("Kanalisiere Göttlichkeit (3 Anwendungen)", "Du kannst Kanalisiere Göttlichkeit dreimal zwischen Rasten einsetzen.")],
        19: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        20: [f("Göttliche Intervention (verbessert)", "Deine Bitte um göttliches Eingreifen gelingt automatisch, außer du hast die Fähigkeit bereits genutzt.")],
      });
      extendSubclass(c, "life-domain", {
        2: [f("Kanalisiere Göttlichkeit: Leben bewahren", "Als Aktion rufst du heilende Kraft herbei und verteilst Trefferpunkte in Höhe des Fünffachen deiner Klerikerstufe auf beliebige Kreaturen in 9 Metern. Keine Kreatur kommt dadurch über die Hälfte ihres Trefferpunktemaximums; Untote und Konstrukte sind ausgenommen.")],
        6: [f("Gesegnete Heilerin", "Wenn du ein anderes Wesen mit einem Klerikerzauber heilst, heilst du auch dich selbst um einen kleinen Betrag.")],
        8: [f("Göttlicher Schlag", "Einmal in jedem deiner Züge, wenn du eine Kreatur mit einem Waffenangriff triffst, verursacht der Angriff zusätzlich 1W8 gleißenden Schaden, ab Stufe 14 2W8.")],
        17: [f("Überlegene Heilung", "Würfel, die du bei deinen Heilzaubern wirfst, gelten als Höchstwert statt gewürfelt zu werden.")],
      });
      addSubclass(c, official(
        "light-domain", "Domäne des Lichts",
        "Kleriker, die Licht als Waffe gegen Dunkelheit und Täuschung führen - Wächter der Wahrheit und Feinde der Schatten.",
        {
          1: [f("Bonuszauber", "Zauber wie Feuerpfeile und Fluch entfernen stehen dir immer zur Vorbereitung bereit, zusätzlich zu deiner regulären Auswahl."),
              f("Warmes Willkommen", "Du erhältst einen Lichtzaubertrick deiner Wahl.")],
          2: [f("Kanalisiere Göttlichkeit: Lichtblitz", "Du kannst einen grellen Lichtblitz erzeugen, der Gegner in einem Bereich blendet.")],
          6: [f("Verbesserte Lichtstrahlen", "Greift eine Kreatur in 9 Metern, die du sehen kannst, eine andere Kreatur als dich an, kannst du sie als Reaktion mit einem Lichtblitz blenden: Sie hat Nachteil auf den Angriffswurf. Kreaturen, die nicht geblendet werden können, sind davon nicht betroffen.")],
          17: [f("Corona des Lichts", "Du kannst als Aktion helles Licht in großem Radius um dich ausstrahlen, das Feinden darin Nachteil auf Rettungswürfe gegen deine Feuer- und Lichtzauber verleiht.")],
        }, "PHB",
      ));
      addSubclass(c, homebrew(
        "domain-of-thresholds", "Domäne der Schwellen",
        "Kleriker einer Gottheit der Übergänge - Geburt, Tod, Türen und Grenzen zwischen Welten.",
        {
          1: [f("Schwellensegen", "Du kannst als Aktion eine Tür, ein Portal oder einen markierten Übergang weihen; Verbündete, die ihn durchschreiten, erhalten kurzzeitig temporäre Trefferpunkte.")],
          2: [f("Kanalisiere Göttlichkeit: Pforte schließen", "Du kannst magisch geöffnete Portale oder Teleportationseffekte in deiner Nähe kurzzeitig blockieren.")],
          6: [f("Wächterin der Grenze", "Du hast Vorteil bei Initiativewürfen, wenn du dich an einem Übergang (Tür, Brücke, Grenzlinie) befindest.")],
          17: [f("Letzte Schwelle", "Einmal pro langer Rast kannst du ein sterbendes Wesen stabilisieren, ohne dafür eine Aktion zu benötigen, sofern du in Berührungsreichweite bist.")],
        },
      ));
      addSubclass(c, homebrew(
        "tempest-domain-folk", "Domäne des Wanderwinds",
        "Kleriker einer reisenden Gottheit der Straßen, Karawanen und des Glücks unterwegs.",
        {
          1: [f("Reisesegen", "Du und bis zu fünf Verbündete ermüden auf langen Fußmärschen langsamer und benötigen weniger Rationen.")],
          2: [f("Kanalisiere Göttlichkeit: Rückenwind", "Du kannst die Bewegungsrate deiner Gruppe für kurze Zeit deutlich erhöhen.")],
          6: [f("Glück der Straße", "Einmal pro kurzer Rast kannst du eine misslungene Probe eines Verbündeten in Reichweite wiederholen lassen.")],
          17: [f("Ruf der offenen Straße", "Du kannst dich und deine Gruppe einmal pro langer Rast ein Stück des zuvor zurückgelegten Weges zurückversetzen, um einer Gefahr zu entgehen.")],
        },
      ));
    }
  }

  // ===================================================================
  // Magier (wizard)
  // ===================================================================
  {
    const c = findClass("wizard");
    if (c) {
      addLevels(c, {
        4: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        8: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        12: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        16: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        18: [f("Zaubermeisterschaft", "Du wählst einen Zaubertrick und einen Zauber 1. Grades aus deinem Zauberbuch, die du jederzeit ohne Zauberplatz wirken kannst.")],
        19: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        20: [f("Signaturzauber", "Du wählst zwei Zauber 3. Grades, die du je einmal pro kurzer Rast ohne Verbrauch eines Zauberplatzes wirken kannst.")],
      });
      // "evocation" ist die Schule der HERVORRUFUNG - js/data.js fuehrt sie
      // unter "Bannmagie-Schule", und die Merkmale auf Stufe 2 und 10 tragen
      // dieselbe Verwechslung ("Bannzauber-Sparsamkeit", "Verstärkte
      // Bannzauber"). Bannmagie ist die Schule daneben (abjuration), die es
      // hier ebenfalls gibt - es standen also zwei Bannmagie-Schulen zur
      // Wahl, und keine Hervorrufung. Name und Merkmalsnamen werden hier
      // richtiggestellt; "Zauber formen" fehlte ganz.
      benenneSubclass(c, "evocation", "Schule der Hervorrufung");
      benenneMerkmal(c, "evocation", 2, "Bannzauber-Sparsamkeit", "Hervorrufungs-Kenner");
      extendSubclass(c, "evocation", {
        6: [f("Mächtiger Zaubertrick", "Fügt einer deiner Zaubertricks normalerweise keinen Schaden bei einem misslungenen Rettungswurf zu, verursacht er trotzdem den halben Schaden.")],
        10: [f("Verstärkte Hervorrufung", "Du addierst deinen Zauberwirkungsmodifikator einmal auf den Schaden, den einer deiner Hervorrufungszauber verursacht.")],
        14: [f("Übersteuerung", "Du kannst bei einem Hervorrufungszauber der 1. bis 5. Stufe die maximale Schadenswürfelzahl erzwingen - auf Kosten von zunehmendem Schaden an dir selbst bei wiederholter Nutzung.")],
      });
      ergaenzeMerkmal(c, "evocation", 2, f("Zauber formen",
        "Wirkst du einen Hervorrufungszauber, der auch Verbündete trifft, wählst du 1 + Zaubergrad Kreaturen aus. Sie gelten bei diesem Zauber automatisch als erfolgreich im Rettungswurf und nehmen keinen Schaden, wenn er bei Erfolg halben Schaden verursacht hätte."));
      addSubclass(c, official(
        "abjuration", "Bannmagie",
        "Magier, die Schutzbarrieren und Widerstandszauber zur Meisterschaft erhoben haben - lebende Bollwerke gegen Magie und Gefahr.",
        {
          2: [f("Bannmagie-Kenner", "Ein Zauberbuch-Eintrag der Bannmagieschule kostet dich nur die Hälfte der üblichen Zeit und des Goldes."),
              f("Arkane Abwehr", "Wenn du einen Bannmagie-Zauber wirkst, kannst du eine schützende Abwehr um dich errichten, die zusätzlichen Schaden absorbiert.")],
          6: [f("Zauber projizieren", "Du kannst deine Arkane Abwehr auf ein anderes Wesen übertragen, statt sie selbst zu behalten.")],
          10: [f("Verbesserte Abwehr", "Verlangt ein Bannzauber, den du wirkst, eine Attributsprobe – etwa Gegenzauber oder Magie bannen –, addierst du deinen Übungsbonus zu dieser Probe.")],
          14: [f("Zauber ins Leere reißen", "Als Reaktion kannst du versuchen, einen gegen dich oder einen Verbündeten in der Nähe gewirkten Zauber zu bannen, während deine Arkane Abwehr aktiv ist.")],
        }, "PHB",
      ));
      // Klingensang (Tasha / Wildemount): Mechanik uebernommen, Prosa eigen.
      // 10 Fuss = 3 m. Die Boni des Klingengesangs sind reiner Text - die
      // Rüstungsklasse rechnet der Spieler selbst dazu, wie bei anderen
      // zeitweiligen Merkmalen auch.
      addSubclass(c, official(
        "bladesinging", "Klingensang",
        "Magier, die Schwertkunst und Zauberei zu einem Tanz verweben - elfische Klingentänzer, die im Nahkampf so leichtfüßig sind wie am Zauberbuch.",
        {
          2: [f("Ausbildung in Krieg und Gesang", "Du erhältst Übung mit leichten Rüstungen, mit einer Einhandnahkampfwaffe deiner Wahl und in der Fertigkeit Auftreten."),
              f("Klingengesang", "Als Bonusaktion beginnst du für 1 Minute den Klingengesang. Er endet vorzeitig, wenn du kampfunfähig wirst, eine mittelschwere oder schwere Rüstung oder einen Schild anlegst oder eine zweihändige Waffe zum Angriff benutzt; du kannst ihn jederzeit ohne Aktion beenden. Solange er läuft, gilt: Deine Rüstungsklasse steigt um deinen Intelligenzmodifikator (mindestens +1), deine Bewegungsrate um 3 Meter, du hast Vorteil auf Geschicklichkeit (Akrobatik), und du addierst deinen Intelligenzmodifikator (mindestens +1) auf Konzentrationswürfe. Du kannst ihn so oft nutzen wie dein Übungsbonus beträgt und erhältst alle Anwendungen nach einer langen Rast zurück.")],
          6: [f("Zusätzlicher Angriff", "Wenn du in deinem Zug die Aktion Angreifen ausführst, kannst du einen der Angriffe durch das Wirken eines Zaubertricks ersetzen.")],
          10: [f("Lied der Abwehr", "Erleidest du Schaden, während dein Klingengesang läuft, kannst du als Reaktion einen Zauberplatz verbrauchen und den Schaden um das Fünffache des Platzgrads senken.")],
          14: [f("Lied des Sieges", "Solange dein Klingengesang läuft, addierst du deinen Intelligenzmodifikator (mindestens +1) auf den Schaden deiner Nahkampfwaffenangriffe.")],
        }, "Tasha's Cauldron of Everything",
      ));
      addSubclass(c, homebrew(
        "school-of-mirrors", "Schule der Spiegel",
        "Magier, die sich auf Illusionen echter Substanz spezialisiert haben - Trugbilder, die kurzzeitig zu Wirklichkeit werden.",
        {
          2: [f("Spiegelbild-Kenner", "Ein Zauberbuch-Eintrag der Illusionsschule kostet dich nur die Hälfte der üblichen Zeit und des Goldes."),
              f("Trügerischer Doppelgänger", "Du kannst als Bonusaktion ein Trugbild deiner selbst erschaffen, das kurzzeitig Angriffe auf sich zieht.")],
          6: [f("Substanzillusion", "Einmal pro kurzer Rast kannst du ein Trugbild kurzzeitig fest und berührbar machen.")],
          10: [f("Verwirrende Spiegelung", "Gegner, die von deinem Trugbild getäuscht wurden, haben Nachteil auf ihren nächsten Angriffswurf gegen dich.")],
          14: [f("Spiegelflucht", "Wenn dein Trugbild zerstört wird, kannst du dich an seine Position teleportieren, statt an deiner ursprünglichen Position zu bleiben.")],
        },
      ));
      addSubclass(c, homebrew(
        "school-of-clockwork-magic", "Schule der Uhrwerkmagie",
        "Magier, die Zauberwirken als exakte Mechanik begreifen und Zauber wie Räderwerke aufeinander abstimmen.",
        {
          2: [f("Präzise Berechnung", "Ein Zauberbuch-Eintrag der Verwandlungs- oder Bannmagieschule kostet dich nur die Hälfte der üblichen Zeit und des Goldes."),
              f("Aufgezogener Zauber", "Du kannst einen Zauber der 1. Stufe 'aufziehen' und ihn später in derselben Rundenzahl automatisch auslösen, ohne erneut eine Aktion zu benötigen.")],
          6: [f("Getaktete Konzentration", "Du hast Vorteil bei Konzentrationsproben, wenn du in derselben Runde bereits gewirkt hast.")],
          10: [f("Doppeltes Räderwerk", "Einmal pro langer Rast kannst du zwei Zaubertricks in einer Aktion wirken.")],
          14: [f("Perfekter Mechanismus", "Deine aufgezogenen Zauber können nun bis zur 3. Stufe reichen und lösen sich exakt zum gewählten Zeitpunkt aus, auch außerhalb deines Zuges.")],
        },
      ));
    }
  }

  // ===================================================================
  // Mönch (monk)
  // ===================================================================
  {
    const c = findClass("monk");
    if (c) {
      addLevels(c, {
        4: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent."),
            f("Sanfte Landung", "Fällst du, verringert sich der erlittene Sturzschaden um das Fünffache deiner Mönchsstufe.")],
        6: [f("Ki-verstärkte Angriffe", "Deine waffenlosen Angriffe gelten als magisch für die Zwecke, Resistenzen und Immunitäten gegen nichtmagische Angriffe zu überwinden.")],
        7: [f("Ausweichen", "Bist du dem Effekt eines Zaubers oder einer Wirkung ausgesetzt, die einen Geschicklichkeitsrettungswurf für halben Schaden erlaubt, nimmst du bei Erfolg keinen und bei Misserfolg nur halben Schaden."),
            f("Standhaftigkeit der Stille", "Du kannst mit deiner Aktion jeden Zustand der Bezauberung oder Furcht an dir selbst beenden.")],
        8: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        9: [f("Ungepanzerte Bewegung (verbessert)", "Du kannst kurzzeitig über Flüssigkeiten laufen, ohne einzusinken.")],
        10: [f("Reinheit des Körpers", "Du bist immun gegen Krankheiten und Gift.")],
        11: [f("Klosterttradition (weiteres Merkmal)", "Deine gewählte Tradition verleiht dir ein weiteres Merkmal.")],
        12: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        13: [f("Zunge von Sonne und Mond", "Du kannst jede gesprochene Sprache verstehen, und jedes Wesen, das eine Sprache versteht, kann dich verstehen.")],
        14: [f("Diamantene Seele", "Du bist geübt in allen Rettungswürfen, und wenn du eine Rettungswurfprobe nicht bestehst, kannst du einen Ki-Punkt ausgeben, um sie zu wiederholen.")],
        15: [f("Zeitloser Körper", "Du benötigst keine Nahrung oder Wasser mehr und alterst nicht mehr durch magische Effekte.")],
        16: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        17: [f("Klosterttradition (weiteres Merkmal)", "Deine gewählte Tradition verleiht dir ihr mächtigstes Merkmal.")],
        18: [f("Leerer Körper", "Als Aktion gibst du 4 Ki-Punkte aus und bist 1 Minute lang unsichtbar; solange bist du resistent gegen jeden Schaden außer Energieschaden. Für 8 Ki-Punkte kannst du außerdem Astrale Projektion ohne Materialkomponenten wirken, nimmst dabei aber keine anderen Kreaturen mit.")],
        19: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        20: [f("Perfektion des Selbst", "Würfelst du für Initiative und hast keine Ki-Punkte mehr, erhältst du automatisch 4 zurück.")],
      });
      extendSubclass(c, "way-of-the-open-hand", {
        11: [f("Gelassenheit", "Zu Beginn deines Zuges kannst du einen Ki-Punkt ausgeben, um bis zu deinem nächsten Zug Immunität gegen Bezauberung und Furcht zu erlangen.")],
        17: [f("Zitternde Handfläche", "Triffst du eine Kreatur mit einem waffenlosen Angriff, kannst du 3 Ki-Punkte ausgeben und tödliche Schwingungen in ihr auslösen, die so viele Tage anhalten, wie deine Mönchsstufe beträgt. Beendest du sie mit einer Aktion, muss die Kreatur einen Konstitutionsrettungswurf ablegen: Misslingt er, fällt sie auf 0 Trefferpunkte, gelingt er, nimmt sie 10W10 nekrotischen Schaden. Es kann immer nur eine Kreatur zugleich betroffen sein.")],
      });
      addSubclass(c, official(
        "way-of-shadow", "Weg des Schattens",
        "Mönche, die Ki nutzen, um in Dunkelheit zu verschmelzen und lautlos zuzuschlagen - Meister der Täuschung und des Rückzugs.",
        {
          3: [f("Schattenkünste", "Du kannst mit einem Ki-Punkt Zauber wie Dunkelheit oder Lautlosigkeit wirken, ohne Materialkomponenten zu benötigen."),
              f("Dämmerungssicht", "Du kannst in völliger Dunkelheit sehen, als wäre es Dämmerlicht, bis zu einer bestimmten Reichweite.")],
          6: [f("Schattenschritt", "Wenn du dich in düsterem Licht oder Dunkelheit befindest, kannst du als Bonusaktion zu einem anderen Bereich mit Dunkelheit in Reichweite teleportieren.")],
          11: [f("Klingen der Dunkelheit", "Deine waffenlosen Angriffe verursachen zusätzlichen Kälteschaden, wenn du dich in Dunkelheit befindest.")],
          17: [f("Meister des Schattens", "Du kannst dich als Aktion selbst unsichtbar machen, solange du dich in dunklem oder schwachem Licht befindest.")],
        }, "PHB",
      ));
      addSubclass(c, homebrew(
        "way-of-the-forge", "Weg der Schmiede",
        "Mönche, die Körper und Geist wie Metall in der Esse formen - jeder Treffer, den sie einstecken, härtet sie weiter ab.",
        {
          3: [f("Gehärtete Haut", "Solange du keine Rüstung trägst, erhältst du zusätzlich zu deiner normalen Rüstungsklasse einen kleinen Bonus, wenn du mindestens die Hälfte deiner Trefferpunkte hast.")],
          6: [f("Glühender Schlag", "Einmal pro kurzer Rast kannst du einen waffenlosen Angriff mit zusätzlichem Feuerschaden aufladen.")],
          11: [f("Amboss-Stand", "Du kannst als Reaktion, wenn du getroffen wirst, deine Rüstungsklasse für den restlichen Zug leicht erhöhen, auf Kosten deiner Bewegungsrate.")],
          17: [f("Unzerbrechlicher Wille", "Einmal pro langer Rast ignorierst du die Auswirkungen einer Wunde, die dich sonst handlungsunfähig machen würde, für eine Runde.")],
        },
      ));
      addSubclass(c, homebrew(
        "way-of-the-wandering-river", "Weg des wandernden Flusses",
        "Mönche, die Fließen und Nachgeben als höchste Kampfkunst begreifen - niemals starr, immer in Bewegung.",
        {
          3: [f("Strömungstritt", "Nach einem waffenlosen Treffer kannst du dich als Teil desselben Zuges bis zu 1,5 Meter bewegen, ohne Gelegenheitsangriffe zu provozieren.")],
          6: [f("Wasserfallabwehr", "Einmal pro kurzer Rast kannst du einen Nahkampfangriff gegen dich mit einer Reaktion vollständig zu Fall bringen, indem du ausweichst statt blockst.")],
          11: [f("Gezeitenwechsel", "Du kannst als Bonusaktion die Plätze mit einem willigen Verbündeten in Reichweite tauschen, ohne Gelegenheitsangriffe zu provozieren.")],
          17: [f("Unaufhaltsamer Strom", "Deine Bewegung wird durch schwieriges Gelände nicht mehr behindert, und du kannst einmal pro Zug einen Gelegenheitsangriff gegen dich automatisch ins Leere laufen lassen.")],
        },
      ));
    }
  }

  // ===================================================================
  // Paladin (paladin)
  // ===================================================================
  {
    const c = findClass("paladin");
    if (c) {
      addLevels(c, {
        4: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        6: [f("Aura des Schutzes", "Du und Verbündete in deiner Nähe erhalten einen Bonus auf Rettungswürfe in Höhe deines Charisma-Modifikators (mindestens +1).")],
        8: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        10: [f("Aura des Mutes", "Du und Verbündete in deiner Nähe können nicht verängstigt werden, solange du bei Bewusstsein bist.")],
        11: [f("Verbessertes Göttliches Zuschlagen", "Jeder Treffer mit einer Nahkampfwaffe verursacht zusätzlich 1W8 gleißenden Schaden. Setzt du beim selben Angriff Göttliches Zuschlagen ein, kommt dieser Schaden noch hinzu.")],
        12: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        14: [f("Reinigende Berührung", "Du kannst als Aktion einen Zauber, der dich oder ein berührtes Wesen betrifft, beenden.")],
        16: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        18: [f("Aurenreichweite", "Die Reichweite deiner Auren erhöht sich deutlich.")],
        19: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
      });
      extendSubclass(c, "oath-of-devotion", {
        15: [f("Reinheit des Geistes", "Du giltst stets als unter der Wirkung von Gedanken schützen, solange du bei Bewusstsein bist.")],
        20: [f("Heiliger Nimbus", "Als Aktion strahlst du 1 Minute lang Sonnenlicht aus: helles Licht im Umkreis von 9 Metern, dämmriges Licht weitere 9 Meter. Jede feindliche Kreatur, die ihren Zug im hellen Licht beginnt, nimmt 10 gleißenden Schaden, und du hast Vorteil bei Rettungswürfen gegen Zauber von Unholden und Untoten. Danach erst wieder nach einer langen Rast.")],
      });
      addSubclass(c, official(
        "oath-of-vengeance", "Eid der Rache",
        "Paladine, die einen persönlichen Feldzug gegen ein großes Unrecht geschworen haben - unnachgiebig, zielstrebig, gnadenlos gegen ihre Feinde.",
        {
          3: [f("Kanalisierte Göttlichkeit: Bann des Rächers", "Du kannst ein Wesen als dein Ziel markieren; du hast Vorteil bei Angriffswürfen gegen es, und es hat Nachteil bei Rettungswürfen gegen deine Paladinzauber."),
              f("Kanalisierte Göttlichkeit: Furchteinflößendes Auftreten", "Du kannst Wesen in einem Bereich um dich mit Furcht erfüllen.")],
          7: [f("Verbannungsschritt", "Du kannst dich einmal pro kurzer Rast als Bonusaktion zu deinem markierten Ziel teleportieren.")],
          15: [f("Seelenfänger", "Greift die Kreatur, gegen die dein Racheschwur gerichtet ist, an, kannst du als Reaktion einen Nahkampfwaffenangriff gegen sie ausführen, sofern sie in Reichweite ist.")],
          20: [f("Erzengel der Rache", "Als Aktion verwandelst du dich für 1 Stunde: Dir wachsen Flügel, und du erhältst eine Flugbewegungsrate von 18 Metern. Zugleich geht von dir eine Aura der Bedrohung im Umkreis von 9 Metern aus: Eine feindliche Kreatur, die sie zum ersten Mal in einem Kampf betritt oder ihren Zug darin beginnt, muss einen Weisheitsrettungswurf gegen deinen Zauber-SG bestehen oder ist 1 Minute lang verängstigt, bis sie Schaden nimmt. Angriffswürfe gegen sie haben solange Vorteil. Danach erst wieder nach einer langen Rast.")],
        }, "PHB",
      ));
      addSubclass(c, homebrew(
        "oath-of-the-lantern", "Eid der Laterne",
        "Paladine, die geschworen haben, Reisende durch Dunkelheit zu führen und Verlorene sicher heimzubringen.",
        {
          3: [f("Kanalisierte Göttlichkeit: Ewiges Licht", "Du kannst eine Lichtquelle beschwören, die niemals erlischt, solange du sie trägst, und Untote in ihrem Licht Nachteil auf Angriffe gegen dich haben."),
              f("Kanalisierte Göttlichkeit: Wegweiser", "Du kannst als Aktion den kürzesten sicheren Weg aus deiner Umgebung erkennen, inklusive Fallen und Gefahren.")],
          7: [f("Sicherer Hafen", "Du kannst einmal pro kurzer Rast einen kleinen Bereich weihen, in dem Verbündete beim Rasten schneller erschöpfte Ressourcen zurückgewinnen.")],
          15: [f("Führerin durch die Nacht", "Du und deine Gruppe sind resistent gegen den Zustand Verängstigt und gegen psychischen Schaden, solange deine Laterne brennt.")],
          20: [f("Letztes Licht", "Sinkst du auf 0 Trefferpunkte, kannst du einmal pro langer Rast deine Laterne aufflammen lassen und dich stattdessen bei 1 Trefferpunkt stabilisieren, während alle Verbündeten in der Nähe geheilt werden.")],
        },
      ));
      addSubclass(c, homebrew(
        "oath-of-the-open-road", "Eid der offenen Straße",
        "Paladine, die keinem Thron dienen, sondern dem Versprechen, niemanden auf dem Weg zurückzulassen.",
        {
          3: [f("Kanalisierte Göttlichkeit: Zweite Wind für alle", "Du kannst Verbündete in deiner Nähe kurzzeitig mit deiner eigenen Entschlossenheit stärken und ihnen temporäre Trefferpunkte verleihen."),
              f("Kanalisierte Göttlichkeit: Freies Geleit", "Du kannst kurzzeitig Fesseln oder Gefangenschaftseffekte an dir oder einem berührten Verbündeten lösen.")],
          7: [f("Wegkundig", "Deine Gruppe wird auf Reisen nie durch normales Gelände verlangsamt, solange du sie anführst.")],
          15: [f("Unermüdlich", "Du und deine nahen Verbündeten benötigen nur die Hälfte der üblichen Rastzeit für eine lange Rast.")],
          20: [f("Karawanenwächter", "Du kannst als Reaktion einen Angriff, der einen Verbündeten in deiner Nähe treffen würde, stattdessen auf dich lenken.")],
        },
      ));
    }
  }

  // ===================================================================
  // Schurke (rogue)
  // ===================================================================
  {
    const c = findClass("rogue");
    if (c) {
      addLevels(c, {
        3: [f("Schurkenarchetyp", "Du wählst einen Archetyp, der dich bei den Stufen 3, 9, 13 und 17 prägt.")],
        4: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        5: [f("Unheimliches Ausweichen", "Trifft dich ein Angreifer, den du sehen kannst, mit einem Angriff, kannst du als Reaktion den Schaden dieses Angriffs halbieren.")],
        6: [f("Fachkenntnis (weitere)", "Zwei weitere Fertigkeiten deiner Wahl, in denen du geübt bist, profitieren von deiner Fachkenntnis.")],
        7: [f("Ausweichen", "Bist du dem Effekt eines Zaubers oder einer Wirkung ausgesetzt, die einen Geschicklichkeitsrettungswurf für halben Schaden erlaubt, nimmst du bei Erfolg keinen und bei Misserfolg nur halben Schaden.")],
        8: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        10: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        11: [f("Zuverlässiges Talent", "Bei Fertigkeitsproben, in denen du geübt bist, gilt ein Würfelergebnis unter 10 als 10.")],
        12: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        14: [f("Verschwommene Wahrnehmung", "Du kannst unsichtbare, verborgene oder in Dunkelheit befindliche Wesen in deiner Nähe anhand von Geräuschen wahrnehmen.")],
        15: [f("Schlüpfriger Geist", "Du erhältst Immunität gegen Bezauberung, und man kann deine Gedanken nicht magisch lesen, wenn du es nicht willst.")],
        16: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        18: [f("Ausweichkunst", "Angriffe gegen dich haben Nachteil, solange du dich bewegen kannst und nicht bewegungsunfähig bist.")],
        19: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        20: [f("Glücksgriff", "Einmal pro kurzer Rast kannst du einen Fehlschlag bei einem Angriffswurf, einer Fertigkeitsprobe oder einem Rettungswurf in einen Erfolg verwandeln.")],
      });
      extendSubclass(c, "thief", {
        9: [f("Meisterhafte Heimlichkeit", "Du kannst dich verstecken, während du nur leicht verdeckt bist, solange du dich nicht bewegst oder Lärm machst.")],
        13: [f("Umgang mit Magiegegenständen", "Du kannst versuchen, Zauberstäbe, Ruten und ähnliche magische Gegenstände zu benutzen, auch wenn sie eigentlich nur für andere Klassen bestimmt sind.")],
        17: [f("Reflexe des Diebes", "Zu Beginn des Kampfes darfst du zweimal handeln - einmal bei deiner regulären Initiative und einmal bei Initiative minus 10.")],
      });
      addSubclass(c, official(
        "assassin", "Assassine",
        "Schurken, die das Töten zur Kunstform erhoben haben - Meister des perfekten, tödlichen ersten Treffers.",
        {
          3: [f("Bonusübungen", "Du wirst geübt mit dem Werkzeug des Giftmischers und der Verkleidungskiste."),
              f("Meucheln", "Du hast Vorteil bei Angriffswürfen gegen jedes Wesen, das noch nicht an der Reihe war. Trifft ein solcher Angriff, gilt er automatisch als kritischer Treffer.")],
          9: [f("Infiltratorin", "Du kannst dir eine zweite Identität erschaffen, inklusive Dokumenten, Auftreten und Sprachmustern, die einer eingehenden Prüfung standhält.")],
          13: [f("Unentdeckbare Auftraggeberin", "Magie oder göttliche Kräfte können nicht feststellen, ob du gelogen hast, solange du dich innerhalb der letzten Minute in normalem Ton geäußert hast.")],
          17: [f("Todesschlag", "Greifst du zu Beginn des Kampfes ein überraschtes Wesen an, muss es einen Konstitutionsrettungswurf bestehen oder erleidet den doppelten Schaden deines Treffers.")],
        }, "PHB",
      ));
      addSubclass(c, homebrew(
        "roguish-cartographer", "Kartografin",
        "Schurken, die sich auf das Erkunden verbotener Orte spezialisiert haben - Fallenfinderinnen und Meisterinnen des Rückwegs.",
        {
          3: [f("Sicherer Pfad", "Du erkennst Fallen und verborgene Mechanismen in deiner Nähe automatisch mit einem passiven Bonus, ohne danach suchen zu müssen."),
              f("Gedächtniskarte", "Du kannst jeden Ort, den du einmal betreten hast, aus dem Gedächtnis exakt zeichnen.")],
          9: [f("Fluchtroute", "Du kennst zu jedem Zeitpunkt den kürzesten Weg zurück zu einem sicheren Ort, den du zuvor markiert hast.")],
          13: [f("Fallenmeisterin", "Du kannst gefundene Fallen selbst umbauen und gegen Gegner einsetzen, statt sie nur zu entschärfen.")],
          17: [f("Niemandsland-Wanderin", "Du bewegst dich durch gefährliches, unbekanntes Gelände, als wäre es dir vertraut, und bist resistent gegen umgebungsbedingten Schaden wie Fallgruben oder Stacheln.")],
        },
      ));
      addSubclass(c, homebrew(
        "roguish-gambler", "Falschspielerin",
        "Schurken, die Risiko und Zufall selbst zu ihrem Werkzeug gemacht haben - Glücksspielerinnen, deren Würfel nie ganz ehrlich fallen.",
        {
          3: [f("Gezinkte Würfel", "Einmal pro kurzer Rast kannst du das Ergebnis eines eigenen Würfelwurfs um bis zu 3 Punkte in beide Richtungen verschieben."),
              f("Einsatz erhöhen", "Du kannst vor einem Angriffswurf ansagen, dass du 'all-in' gehst: gelingt der Angriff, verursachst du zusätzlichen Schaden; misslingt er, erhalten Gegner gegen dich bis zu deinem nächsten Zug Vorteil.")],
          9: [f("Kartentrick", "Du kannst als Bonusaktion die Aufmerksamkeit eines Wesens in Reichweite ablenken, wodurch es bis zum Ende deines nächsten Zuges Nachteil auf Wahrnehmungsproben hat.")],
          13: [f("Falsches Blatt", "Du kannst einmal pro langer Rast ein misslungenes Ergebnis - dein eigenes oder das eines Gegners - nachträglich um bis zu 5 Punkte verändern.")],
          17: [f("Bank gewinnt immer", "Wenn du einen kritischen Treffer erzielst, kannst du sofort eine zusätzliche Bonusaktion ausführen.")],
        },
      ));
    }
  }

  // ===================================================================
  // Waldläufer (ranger)
  // ===================================================================
  {
    const c = findClass("ranger");
    if (c) {
      addLevels(c, {
        3: [f("Waldläuferarchetyp", "Du wählst einen Archetyp, der dich bei den Stufen 3, 7, 11 und 15 prägt."),
            f("Uranfängliches Gespür", "Du kannst durch eine kurze Konzentration erspüren, ob Fabelwesen oder Ausgeburten in der Nähe sind.")],
        4: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        5: [f("Zusätzlicher Angriff", "Du kannst zweimal angreifen, statt einmal, wenn du die Angriffsaktion nutzt.")],
        6: [f("Verbesserter Favorisierter Feind", "Du kannst einen weiteren Feindtyp wählen und lernst dazu eine Sprache.")],
        8: [f("Landgängigkeit", "Bewegst du dich durch schwieriges Gelände, wird deine Bewegungsrate nicht verringert, solange du nicht schwer beladen bist.")],
        10: [f("Verborgen im Gelände", "Du kannst dich sogar in leichter Deckung im Freien vollständig verstecken, wenn du dich nicht bewegst."),
             f("Verbesserter Naturkundiger", "Du wählst ein weiteres bevorzugtes Terrain.")],
        12: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        14: [f("Verschwinden", "Du kannst dich als Bonusaktion verstecken, wenn du dich in der Runde bereits bewegt hast.")],
        16: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        18: [f("Feine Sinne", "Du hast Vorteil auf Wahrnehmungsproben, die auf Geruch oder Gehör beruhen.")],
        19: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        20: [f("Feindbezwinger", "Einmal in jedem deiner Züge kannst du deinen Weisheitsmodifikator zum Angriffs- oder Schadenswurf eines Angriffs gegen einen deiner bevorzugten Feinde addieren – vor oder nach dem Wurf, aber bevor seine Wirkung feststeht.")],
      });
      extendSubclass(c, "hunter", {
        7: [f("Verteidigungstaktik", "Du wählst eine dauerhafte defensive Fähigkeit gegen Ungeheuer, Gruppenangriffe oder große Kreaturen.")],
        11: [f("Mehrfachangriff", "Du wählst eine erweiterte Angriffsoption, um mehrere schwache Feinde gleichzeitig zu bekämpfen.")],
        15: [f("Überlegene Verteidigung des Jägers", "Du wählst eine mächtige defensive Reaktion gegen tödliche Treffer oder Umzingelung.")],
      });
      addSubclass(c, official(
        "beast-master", "Meister der Tiere",
        "Waldläufer, die einen treuen tierischen Gefährten an ihrer Seite kämpfen lassen - eine untrennbare Bindung zwischen Mensch und Tier.",
        {
          3: [f("Ranger-Begleiter", "Du zähmst einen treuen Tierbegleiter, der an deiner Seite kämpft, deine Befehle befolgt und von deinen Erfahrungspunkten mitwächst.")],
          7: [f("Trainierter Ausfall", "Wenn du die Angriffsaktion nutzt, kann dein Begleiter als Reaktion selbst angreifen.")],
          11: [f("Gemeinsamer Ansturm", "Dein Begleiter kann zweimal angreifen, wenn du die Angriffsaktion nutzt.")],
          15: [f("Verbesserte Bindung", "Wirkst du einen Zauber, der nur dich zum Ziel hat, kannst du ihn zugleich auf deinen Tierbegleiter wirken lassen, wenn er höchstens 9 Meter entfernt ist.")],
        }, "PHB",
      ));
      addSubclass(c, homebrew(
        "windrider", "Windreiterin",
        "Waldläufer, die mit den Lüften selbst verbunden sind - Kundschafterinnen weiter Himmel und offener Horizonte.",
        {
          3: [f("Windgespür", "Du erkennst automatisch bevorstehende Wetterumschwünge und hast Vorteil auf Wahrnehmungsproben in offenem Gelände.")],
          7: [f("Aufwind", "Einmal pro kurzer Rast kannst du einen Sturz sicher abfangen und stattdessen sanft landen, sofern du bei Bewusstsein bist.")],
          11: [f("Sturmschritt", "Du erhältst eine kurze Bewegungsrate für Fliegen, solange du dich im Freien befindest und nicht schwer beladen bist.")],
          15: [f("Auge des Sturms", "Du und Verbündete in deiner Nähe sind resistent gegen Blitzschaden und werden von starkem Wind nicht behindert.")],
        },
      ));
      addSubclass(c, homebrew(
        "gravewarden", "Grabwächterin",
        "Waldläufer, die sich der Bewachung heiliger oder verfluchter Stätten verschrieben haben - Feinde der Untoten und Hüterinnen der Ruhe.",
        {
          3: [f("Untotensinn", "Du spürst untote Wesen in einem größeren Radius um dich, auch wenn sie verborgen sind.")],
          7: [f("Bannende Pfeile", "Deine Fernkampfangriffe gegen Untote gelten als magisch und verursachen zusätzlichen strahlenden Schaden.")],
          11: [f("Ruhe erzwingen", "Einmal pro kurzer Rast kannst du ein untotes Wesen in Reichweite zwingen, einen Weisheitsrettungswurf abzulegen oder für eine Runde handlungsunfähig zu werden.")],
          15: [f("Wächterin der letzten Ruhe", "Du und Verbündete in deiner Nähe sind resistent gegen nekrotischen Schaden, solange ihr euch auf geweihtem Boden befindet.")],
        },
      ));
    }
  }

  // ===================================================================
  // Zauberer (sorcerer)
  // ===================================================================
  {
    const c = findClass("sorcerer");
    if (c) {
      addLevels(c, {
        4: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        6: [f("Ursprungsmerkmal", "Dein Ursprung der Zauberkraft verleiht dir ein weiteres, prägendes Merkmal.")],
        8: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        10: [f("Metamagie (weitere Option)", "Du lernst eine weitere Metamagie-Option hinzu.")],
        12: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        14: [f("Ursprungsmerkmal", "Dein Ursprung der Zauberkraft verleiht dir ein weiteres Merkmal.")],
        16: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        17: [f("Metamagie (weitere Option)", "Du lernst eine weitere Metamagie-Option hinzu.")],
        18: [f("Ursprungsmerkmal", "Dein Ursprung der Zauberkraft verleiht dir sein mächtigstes Merkmal.")],
        19: [f("Attributssteigerung", "Du erhöhst einen oder zwei Attributswerte, oder erwirbst einen Talent.")],
        20: [f("Wiederherstellung der Zauberkraft", "Du erhältst bei einer kurzen Rast 4 Zauberkraftpunkte zurück, einmal pro langer Rast.")],
      });
      extendSubclass(c, "draconic-bloodline", {
        14: [f("Drachenflügel", "Du kannst dir als Bonusaktion Flügel wachsen lassen, die dir eine Bewegungsrate für Fliegen gleich deiner Bewegungsrate verleihen.")],
        18: [f("Drachenpräsenz", "Du kannst als Aktion Ehrfurcht oder Furcht in einem Bereich um dich verbreiten, dem Wesen nur mit einem erfolgreichen Weisheitsrettungswurf widerstehen.")],
      });
      addSubclass(c, official(
        "wild-magic", "Wilde Magie",
        "Zauberer, deren Kraft aus dem Chaos selbst stammt - unberechenbar, mächtig und niemals ganz zu zähmen.",
        {
          1: [f("Wilde Magiewoge", "Nach dem Wirken eines Zauberers-Zaubers der 1. Stufe oder höher kann die Spielleitung dich einen W20 würfeln lassen; bei einer 1 tritt ein zufälliger magischer Nebeneffekt ein."),
              f("Chaos zähmen", "Wenn du einen W20 für einen Angriffswurf, eine Fertigkeitsprobe oder einen Rettungswurf würfelst, kannst du eine Wilde Magiewoge auslösen, um den Wurf in einen garantierten Erfolg (20) zu verwandeln.")],
          6: [f("Bogen des Chaos", "Verursacht dein Zauber Schaden, kannst du stattdessen einen zufälligen alternativen Schadenstyp würfeln.")],
          14: [f("Von Wundern umgeben", "Du kannst als Aktion einen kleinen Bereich mit harmlosen, zufälligen magischen Effekten (Musik, Farben, Wohlgeruch) erfüllen.")],
          18: [f("Chaotische Kontrolle", "Wenn du eine Wilde Magiewoge auslöst, kannst du zwischen zwei möglichen Effekten wählen, statt nur einen zufällig zu erhalten.")],
        }, "PHB",
      ));
      addSubclass(c, homebrew(
        "sorcerous-origin-of-the-deep", "Ursprung der Tiefsee",
        "Zauberer, deren Kraft aus einer Begegnung mit uralten Wesen der Meerestiefe erwachte - kühl, druckvoll, unergründlich.",
        {
          1: [f("Druckaura", "Du kannst als Bonusaktion eine kurze Druckwelle erzeugen, die einen Gegner in Reichweite leicht zurückstößt."),
              f("Tiefenatem", "Du kannst unbegrenzt unter Wasser atmen und siehst im trüben Wasser klar.")],
          6: [f("Verzerrtes Wasser", "Deine Zauber, die einen Kegel oder eine Linie betreffen, können stattdessen um Ecken 'fließen', solange der Gesamtweg nicht länger ist.")],
          14: [f("Abgrundform", "Einmal pro langer Rast kannst du dich kurzzeitig teilweise durchscheinend und formlos machen, wodurch physische Angriffe gegen dich Nachteil haben.")],
          18: [f("Ruf der Tiefe", "Du kannst als Aktion einen Bereich um dich mit lähmendem Druck erfüllen, der Gegner verlangsamt und leicht schädigt.")],
        },
      ));
      addSubclass(c, homebrew(
        "sorcerous-origin-of-echoes", "Ursprung des Echos",
        "Zauberer, deren Magie aus einem Riss zwischen ihnen und einer Parallelversion ihrer selbst entspringt.",
        {
          1: [f("Echoschritt", "Einmal pro kurzer Rast kannst du dich als Bonusaktion zu einem Punkt teleportieren, den du in den letzten 6 Sekunden verlassen hast."),
              f("Doppelte Wahrnehmung", "Du hast Vorteil auf einen Rettungswurf pro Runde, indem du kurz die Perspektive deines Echos nutzt.")],
          6: [f("Nachhall", "Wenn du einen Zaubertrick wirkst, kannst du sein Ziel einmal wiederholen, sofern es sich noch am selben Ort befindet - mit halbem Effekt.")],
          14: [f("Gespaltene Gestalt", "Du kannst einmal pro langer Rast ein Trugbild-Echo deiner selbst erschaffen, das einige Sekunden lang unabhängig handelt und einfache Zaubertricks wirkt.")],
          18: [f("Zwei werden eins", "Wenn du auf 0 Trefferpunkte fallen würdest, kann dein Echo den Schlag stattdessen abfangen - einmal pro langer Rast bleibst du bei 1 Trefferpunkt.")],
        },
      ));
    }
  }
})();
