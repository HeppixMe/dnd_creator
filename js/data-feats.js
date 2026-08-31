// Talente (Feats) - die Alternative zur Attributssteigerung.
//
// Auf jeder Stufe, die eine Attributssteigerung gewaehrt, darf man
// stattdessen ein Talent nehmen. Genau das fehlte bisher; die Klassentexte
// in js/data-classes-extra.js sagten es sogar ("... oder erwirbst einen
// Talent"), waehlen liess es sich aber nirgends.
//
// Zu den Texten: Talentnamen und ihre Spielmechanik sind nicht schutzfaehig,
// die Prosa der Regelwerke schon. Die Beschreibungen hier sind deshalb
// durchweg selbst geschrieben - dieselbe Linie wie bei den Unterklassen in
// js/data-classes-extra.js.
//
// Schema je Talent:
//   slug, name        Kennung und deutscher Name
//   text              eigene Beschreibung der Wirkung
//   ability           null, oder { choices: [Attributsschluessel...] } fuer
//                     ein "Halbtalent": +1 auf eines der genannten Attribute.
//                     Ein einzelner Eintrag heisst: keine Wahl, das ist es.
//   prereq            null, oder { abilities:{key:min}, armor:"light|medium|heavy",
//                     caster:true, text:"…" } - `text` ist die Anzeige,
//                     die uebrigen Felder pruefen wir.
//   hpPerLevel        Extra-Trefferpunkte je Charakterstufe (nur "Robust")
(function () {
  const D = window.DND_DATA;
  if (!D) return;

  const ALL = ["strength", "dexterity", "constitution", "intelligence", "wisdom", "charisma"];

  D.feats = [
    { slug: "alert", name: "Wachsam", ability: null, prereq: null,
      text: "Du bist schwer zu überrumpeln. Du erhältst +5 auf Initiative, wirst nicht überrascht, solange du bei Bewusstsein bist, und unsichtbare oder verborgene Angreifer haben dir gegenüber keinen Vorteil auf ihre Angriffswürfe." },

    { slug: "actor", name: "Schauspieler", ability: { choices: ["charisma"] }, prereq: null,
      text: "Du gehst in fremden Rollen auf. Charisma +1. Du hast Vorteil auf Täuschen und Auftreten, wenn du dich als jemand anderes ausgibst, und kannst Stimme und Sprechweise eines Menschen nachahmen, den du mindestens eine Minute gehört hast." },

    { slug: "athlete", name: "Athlet", ability: { choices: ["strength", "dexterity"] }, prereq: null,
      text: "Stärke oder Geschicklichkeit +1. Aufstehen kostet dich nur 1,5 Meter Bewegung, Klettern verbraucht keine zusätzliche Bewegung, und für einen Anlaufsprung genügen dir 1,5 Meter Anlauf." },

    { slug: "charger", name: "Stürmer", ability: null, prereq: null,
      text: "Wenn du die Aktion Spurt nimmst und anschließend als Bonusaktion angreifst oder stößt, richtest du bei einem Treffer 5 zusätzlichen Schaden an oder schiebst das Ziel 3 Meter zurück – vorausgesetzt, du hast dich vorher mindestens 3 Meter geradeaus bewegt." },

    { slug: "crossbow-expert", name: "Armbrustexperte", ability: null, prereq: null,
      text: "Die Eigenschaft „Laden“ hindert dich nicht mehr. Nahkämpfer in deiner Nähe geben dir keinen Nachteil auf Fernangriffe. Greifst du mit einer einhändigen Waffe an, darfst du als Bonusaktion mit einer leichten Armbrust nachsetzen." },

    { slug: "defensive-duelist", name: "Verteidigungsduellant", ability: null,
      prereq: { abilities: { dexterity: 13 }, text: "Geschicklichkeit 13" },
      text: "Trifft dich ein Nahkampfangriff, während du eine Finesse-Waffe führst, darfst du als Reaktion deinen Übungsbonus auf deine Rüstungsklasse rechnen – womöglich genug, um den Treffer doch noch abzuwenden." },

    { slug: "dual-wielder", name: "Beidhändiger Kämpfer", ability: null, prereq: null,
      text: "Führst du in jeder Hand eine Waffe, steigt deine Rüstungsklasse um 1. Du darfst dabei auch Waffen ohne die Eigenschaft „Leicht“ nutzen und zwei Einhandwaffen gleichzeitig ziehen oder wegstecken." },

    { slug: "dungeon-delver", name: "Verliesgänger", ability: null, prereq: null,
      text: "Du hast Vorteil darauf, verborgene Türen und Fallen zu entdecken, Vorteil auf Rettungswürfe gegen Fallen und Widerstand gegen ihren Schaden. Nach Geheimnissen zu suchen bremst dich auch im Reisetempo nicht." },

    { slug: "durable", name: "Zäh", ability: { choices: ["constitution"] }, prereq: null,
      text: "Konstitution +1. Verbrauchst du in einer Rast einen Trefferwürfel, heilst du mindestens das Doppelte deines Konstitutionsmodifikators (mindestens 1)." },

    { slug: "elemental-adept", name: "Elementaradept", ability: null,
      prereq: { caster: true, text: "die Fähigkeit, mindestens einen Zauber zu wirken" },
      text: "Wähle Säure, Blitz, Feuer, Kälte oder Donner. Deine Zauber dieses Schadenstyps ignorieren Resistenzen, und jede 1 auf ihren Schadenswürfeln zählt als 2. Du darfst das Talent mehrfach nehmen – jedes Mal für einen anderen Typ." },

    { slug: "grappler", name: "Ringer", ability: null,
      prereq: { abilities: { strength: 13 }, text: "Stärke 13" },
      text: "Du hast Vorteil auf Angriffe gegen Kreaturen, die du gepackt hältst. Zusätzlich kannst du eine gepackte Kreatur mit einem Attributswettstreit festhalten – dann sind ihr und du gefesselt." },

    { slug: "great-weapon-master", name: "Meister großer Waffen", ability: null, prereq: null,
      text: "Bei einem kritischen Treffer oder wenn du eine Kreatur auf 0 Trefferpunkte bringst, darfst du als Bonusaktion noch einmal im Nahkampf angreifen. Führst du eine schwere Waffe, mit der du geübt bist, darfst du vor dem Wurf −5 auf den Angriff nehmen, um +10 Schaden zu erzielen." },

    { slug: "healer", name: "Heiler", ability: null, prereq: null,
      text: "Stabilisierst du jemanden mit einem Heilerset, steht die Kreatur mit 1 Trefferpunkt wieder auf. Außerdem kannst du als Aktion eine Anwendung des Sets verbrauchen, um 1W6+4 Trefferpunkte plus so viele Punkte zu heilen, wie das Ziel Trefferwürfel besitzt." },

    { slug: "heavily-armored", name: "Schwer gerüstet", ability: { choices: ["strength"] },
      prereq: { armor: "medium", text: "Übung mit mittlerer Rüstung" },
      text: "Stärke +1. Du wirst mit schwerer Rüstung geübt." },

    { slug: "heavy-armor-master", name: "Meister schwerer Rüstung", ability: { choices: ["strength"] },
      prereq: { armor: "heavy", text: "Übung mit schwerer Rüstung" },
      text: "Stärke +1. Trägst du schwere Rüstung, verringert sich Wucht-, Hieb- und Stichschaden aus nichtmagischen Waffen um 3." },

    { slug: "inspiring-leader", name: "Inspirierender Anführer", ability: null,
      prereq: { abilities: { charisma: 13 }, text: "Charisma 13" },
      text: "Nimmst du dir zehn Minuten Zeit für eine Ansprache, erhalten bis zu sechs Gefährten in Sichtweite (du eingeschlossen) temporäre Trefferpunkte in Höhe deiner Stufe plus Charismamodifikator." },

    { slug: "keen-mind", name: "Wacher Verstand", ability: { choices: ["intelligence"] }, prereq: null,
      text: "Intelligenz +1. Du weißt jederzeit, wo Norden liegt und wie lange es bis zum nächsten Sonnenauf- oder -untergang dauert, und erinnerst dich an alles, was du in den letzten 30 Tagen gesehen oder gehört hast." },

    { slug: "lightly-armored", name: "Leicht gerüstet", ability: { choices: ["strength", "dexterity"] }, prereq: null,
      text: "Stärke oder Geschicklichkeit +1. Du wirst mit leichter Rüstung geübt." },

    { slug: "linguist", name: "Sprachkundig", ability: { choices: ["intelligence"] }, prereq: null,
      text: "Intelligenz +1. Du lernst drei weitere Sprachen und kannst Geheimschriften entwerfen, die nur jemand mit deinem Schlüssel oder einer bestandenen Intelligenzprobe gegen SG 20 entziffert." },

    { slug: "lucky", name: "Glückspilz", ability: null, prereq: null,
      text: "Du hast drei Glückspunkte, die nach einer langen Rast zurückkehren. Für einen Punkt würfelst du einen eigenen Angriffs-, Attributs- oder Rettungswurf ein zweites Mal und wählst das Ergebnis – oder du lässt einen Angriff gegen dich neu würfeln." },

    { slug: "mage-slayer", name: "Magiertöter", ability: null, prereq: null,
      text: "Wirkt jemand in deiner Reichweite einen Zauber, darfst du als Reaktion angreifen. Beschädigst du eine konzentrierende Kreatur, hat sie Nachteil auf den Konzentrationswurf. Gegen Zauber aus höchstens 1,5 Metern Entfernung hast du Vorteil auf Rettungswürfe." },

    { slug: "magic-initiate", name: "Magiebegabt", ability: null, prereq: null,
      text: "Wähle Barde, Kleriker, Druide, Hexenmeister, Magier oder Zauberer. Du lernst zwei Zaubertricks dieser Klasse und einen Zauber des 1. Grades, den du einmal je langer Rast ohne Zauberplatz wirken kannst." },

    { slug: "martial-adept", name: "Kampfkünstler", ability: null, prereq: null,
      text: "Du lernst zwei Manöver des Kampfherrn und erhältst einen Überlegenheitswürfel (W6), der nach einer kurzen oder langen Rast zurückkehrt." },

    { slug: "medium-armor-master", name: "Meister mittlerer Rüstung", ability: null,
      prereq: { armor: "medium", text: "Übung mit mittlerer Rüstung" },
      text: "Mittlere Rüstung gibt dir keinen Nachteil mehr auf Heimlichkeit, und du darfst bis zu +3 Geschicklichkeitsmodifikator auf deine Rüstungsklasse rechnen statt nur +2." },

    { slug: "mobile", name: "Beweglich", ability: null, prereq: null,
      text: "Deine Bewegungsrate steigt um 3 Meter. Beim Spurten bremst dich schwieriges Gelände nicht. Und wer von dir im Nahkampf angegriffen wurde, bekommt für den Rest des Zuges keinen Gelegenheitsangriff gegen dich." },

    { slug: "moderately-armored", name: "Mittel gerüstet", ability: { choices: ["strength", "dexterity"] },
      prereq: { armor: "light", text: "Übung mit leichter Rüstung" },
      text: "Stärke oder Geschicklichkeit +1. Du wirst mit mittlerer Rüstung und Schilden geübt." },

    { slug: "mounted-combatant", name: "Berittener Kämpfer", ability: null, prereq: null,
      text: "Im Sattel hast du Vorteil auf Nahkampfangriffe gegen unberittene Kreaturen, die kleiner sind als dein Reittier. Angriffe auf dein Reittier darfst du auf dich umlenken, und ihm gelingen Geschicklichkeitsrettungswürfe gegen halben Schaden vollständig." },

    { slug: "observant", name: "Aufmerksam", ability: { choices: ["intelligence", "wisdom"] }, prereq: null,
      text: "Intelligenz oder Weisheit +1. Du kannst von den Lippen lesen, wenn du die Sprache verstehst, und erhältst +5 auf passive Wahrnehmung und passives Nachforschen." },

    { slug: "polearm-master", name: "Stangenwaffenmeister", ability: null, prereq: null,
      text: "Greifst du mit Glefe, Hellebarde, Speer oder Kampfstab an, darfst du als Bonusaktion mit dem Schaftende nachsetzen (1W4 Wuchtschaden). Außerdem provoziert schon das Betreten deiner Reichweite einen Gelegenheitsangriff." },

    { slug: "resilient", name: "Widerstandsfähig", ability: { choices: ALL }, prereq: null,
      text: "Wähle ein Attribut: Es steigt um 1, und du wirst mit seinen Rettungswürfen geübt." },

    { slug: "ritual-caster", name: "Ritualwirker", ability: null,
      prereq: { abilities: { intelligence: 13 }, orAbilities: { wisdom: 13 }, text: "Intelligenz oder Weisheit 13" },
      text: "Du erhältst ein Ritualbuch mit zwei Zaubern des 1. Grades, die das Ritual-Schlagwort tragen. Du kannst sie als Ritual wirken und weitere passende Zauber ins Buch übertragen." },

    { slug: "savage-attacker", name: "Wilder Angreifer", ability: null, prereq: null,
      text: "Einmal je Zug darfst du die Schadenswürfel eines Nahkampfangriffs neu würfeln und das bessere Ergebnis nehmen." },

    { slug: "sentinel", name: "Wächter", ability: null, prereq: null,
      text: "Triffst du mit einem Gelegenheitsangriff, endet die Bewegung des Ziels sofort. Wer sich aus deiner Reichweite löst, provoziert einen Gelegenheitsangriff, selbst wenn er ausweicht. Und greift jemand in deiner Nähe einen anderen an, darfst du als Reaktion zuschlagen." },

    { slug: "sharpshooter", name: "Scharfschütze", ability: null, prereq: null,
      text: "Die große Reichweite gibt dir keinen Nachteil, halbe und dreiviertel Deckung schützen nicht vor dir, und du darfst vor dem Wurf −5 auf einen Fernangriff nehmen, um +10 Schaden zu erzielen." },

    { slug: "shield-master", name: "Schildmeister", ability: null, prereq: null,
      text: "Mit Schild darfst du nach einem Angriff als Bonusaktion stoßen, erhältst +2 auf Geschicklichkeitsrettungswürfe gegen Effekte, die nur dich treffen, und nimmst bei einem gelungenen solchen Wurf gar keinen Schaden statt der Hälfte." },

    { slug: "skilled", name: "Vielseitig", ability: null, prereq: null,
      text: "Du wirst mit drei Fertigkeiten oder Werkzeugen deiner Wahl geübt – in beliebiger Mischung." },

    { slug: "skulker", name: "Schleicher", ability: null,
      prereq: { abilities: { dexterity: 13 }, text: "Geschicklichkeit 13" },
      text: "Du kannst dich verstecken, wenn dich nur leichte Deckung verbirgt. Ein Fernangriff, der danebengeht, verrät deine Position nicht. Und schwaches Licht behindert deine Wahrnehmung nicht." },

    { slug: "spell-sniper", name: "Zauberschütze", ability: null,
      prereq: { caster: true, text: "die Fähigkeit, mindestens einen Zauber zu wirken" },
      text: "Zauber mit Angriffswurf haben die doppelte Reichweite und ignorieren halbe und dreiviertel Deckung. Zusätzlich lernst du einen Angriffszaubertrick einer Zauberliste deiner Wahl." },

    { slug: "tavern-brawler", name: "Kneipenschläger", ability: { choices: ["strength", "constitution"] }, prereq: null,
      text: "Stärke oder Konstitution +1. Du bist mit Improvisationswaffen geübt, dein unbewaffneter Schlag richtet 1W4 Schaden an, und nach einem Treffer darfst du als Bonusaktion packen." },

    { slug: "tough", name: "Robust", ability: null, prereq: null, hpPerLevel: 2,
      text: "Dein Trefferpunktemaximum steigt um 2 je Charakterstufe – und um weitere 2 mit jeder Stufe, die du danach aufsteigst." },

    { slug: "war-caster", name: "Kriegsmagier", ability: null,
      prereq: { caster: true, text: "die Fähigkeit, mindestens einen Zauber zu wirken" },
      text: "Du hast Vorteil auf Konzentrationswürfe, kannst mit vollen Händen zaubern und darfst als Gelegenheitsangriff einen Zauber wirken, der eine Aktion kostet und ein einzelnes Ziel hat." },

    { slug: "weapon-master", name: "Waffenmeister", ability: { choices: ["strength", "dexterity"] }, prereq: null,
      text: "Stärke oder Geschicklichkeit +1. Du wirst mit vier Waffen deiner Wahl geübt." },
  ];

  // `description` ist das Feld, an dem sich die gemeinsame Suche und der
  // gemeinsame Detail-Renderer orientieren (js/lib.js, js/detail-render.js).
  // Statt beiden ein Sonderfeld beizubringen, tragen die Talente den Text
  // unter beiden Namen.
  for (const f of D.feats) f.description = f.text;

  // Nachschlagen per Kennung - Bogen, Zeitleiste und Assistent brauchen es.
  D.featBySlug = (slug) => D.feats.find((f) => f.slug === slug) || null;
})();
