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
    "Sumpftarnung": "In Sumpf- und Moorgelände kannst du dich auch dann verstecken, wenn du nur leicht verdeckt bist.",
    "Unbeugsam (Vorteil gegen Erschöpfung)": "Du hast Vorteil auf Rettungswürfe gegen Erschöpfung.",
    "Zwei Attribute nach Wahl +1": "Zwei Attributswerte deiner Wahl steigen um je 1.",
    "Zwei Fertigkeiten nach Wahl": "Du bist in zwei Fertigkeiten deiner Wahl geübt.",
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
  };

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
    for (const [muster, bau] of MUSTER) {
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
