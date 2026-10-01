// Reichert das Kompendium um ausführliche Beschreibungen (inkl. Werten, wer
// etwas nutzen/wirken kann) und eine kurze Geschichte pro Eintrag an. Die
// Fakten (Attributsboni, Rüstungsübungen, Zauberklassen, Monsterwerte ...)
// stammen ausschließlich aus den echten Datenfeldern - nur die erzählerische
// Umrahmung (Textbausteine, "story") ist Vorlagentext. Damit jeder der ca.
// 1250 Einträge eine eigene, aber deterministisch stabile (kein Neuwürfeln
// bei jedem Laden) Variante bekommt, wird die Auswahl der Textbausteine aus
// dem Slug des Eintrags abgeleitet.
//
// Zweisprachig: dieselben Fakten, zwei Satzgerueste. Die englische Fassung
// steht als eigene Funktion daneben statt als Wortliste - die Saetze lassen
// sich nicht Wort fuer Wort uebersetzen, ohne schief zu werden. Gebaut wird
// aus `_basis`, dem ursprünglichen Beschreibungstext des Eintrags; js/i18n.js
// legt dort die englische Fassung ab und ruft `anwenden()` erneut auf.
(function () {
  const D = window.DND_DATA;
  const R = window.DND_RULES;
  if (!D || !R) return;

  const istEn = () => !!(window.DND_I18N && window.DND_I18N.istEnglisch());
  // Begriffe, die als deutsche Zeichenkette in den Daten stehen (Groessen,
  // Kategorien, Schulen, Schadensarten ...) - das Oberflaechenwoerterbuch
  // kennt sie, also hier derselbe Weg.
  const UI = (x) => (window.DND_I18N && x ? window.DND_I18N.T(String(x)) : x);
  const UIListe = (arr) => (arr || []).map(UI);
  // Der ursprüngliche Beschreibungstext des Eintrags. Gebaut wird immer
  // daraus, nie aus dem fertigen Text - sonst wüchse die Beschreibung bei
  // jedem Sprachwechsel um ein weiteres Satzgerüst.
  const basis = (x) => (Object.prototype.hasOwnProperty.call(x, "_basis") ? x._basis : x.description);

  function joinListEn(arr, empty) {
    if (!arr || !arr.length) return empty;
    if (arr.length === 1) return arr[0];
    return arr.slice(0, -1).join(", ") + " and " + arr[arr.length - 1];
  }

  function hash(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  function pick(seed, slot, arr) {
    return arr[(seed + slot * 97) % arr.length];
  }
  function abilityDe(key) { return (R.ABILITIES.find((a) => a.key === key) || {}).de || key; }
  function classDe(slug) { return (D.classes.find((c) => c.slug === slug) || {}).name || slug; }
  function joinList(arr, empty) {
    if (!arr || !arr.length) return empty;
    if (arr.length === 1) return arr[0];
    return arr.slice(0, -1).join(", ") + " und " + arr[arr.length - 1];
  }

  // ===================================================================
  // Völker
  // ===================================================================
  const RACE_HOMELAND = [
    "den Weiten des Nordens", "verborgenen Talsiedlungen", "den Handelsstädten der Küste",
    "uralten Wäldern", "den Höhlenreichen unter den Bergen", "nomadischen Karawanenzügen",
    "abgelegenen Inselgemeinschaften", "den Grenzlanden zwischen den Reichen",
  ];
  const RACE_VALUE = [
    "der Zusammenhalt der Sippe", "persönliche Freiheit", "Wissen und Überlieferung",
    "Ehre im Kampf", "Handwerkskunst", "das Überleben der Gemeinschaft",
    "Neugier auf die weite Welt", "Treue zu den eigenen Traditionen",
  ];
  const RACE_QUIRK = [
    "erzählt man sich abends lange Geschichten am Feuer", "misstraut man Fremden zunächst, ehe man sie als Freunde annimmt",
    "trägt man Erinnerungsstücke der Ahnen bei sich", "misst man große Taten eher an Weisheit als an Reichtum",
    "feiert man jede Jahreszeitenwende mit eigenen Riten", "gibt man geschickten Händen früh Verantwortung",
  ];
  function raceDescription(r) {
    const bonusEntries = Object.entries(r.abilityBonuses || {});
    const bonusText = bonusEntries.length
      ? bonusEntries.map(([k, v]) => `${abilityDe(k)} ${v >= 0 ? "+" : ""}${v}`).join(", ")
      : "keine festen Attributsboni";
    const traits = joinList(r.traits || [], "keine besonderen Merkmale verzeichnet");
    const base = basis(r) ? basis(r).trim() + " " : "";
    return `${base}Angehörige dieses Volkes sind von ${r.size || "durchschnittlicher"} Statur und bewegen sich mit einer Grundgeschwindigkeit von ${window.DND_RULES.speedText(r.speed)} pro Runde. Ihre angeborenen Stärken zeigen sich in ${bonusText}. Prägende Volksmerkmale: ${traits}.`;
  }
  function raceStory(r, seed) {
    return `Wer als ${r.name} aufwächst, stammt oft aus ${pick(seed, 1, RACE_HOMELAND)}. Über allem steht bei ihnen ${pick(seed, 2, RACE_VALUE)} – im Alltag ${pick(seed, 3, RACE_QUIRK)}. So manches Abenteurerleben beginnt mit dem Wunsch, das Vertraute hinter sich zu lassen und zu beweisen, dass die eigene Herkunft auch in der Fremde trägt.`;
  }

  // ===================================================================
  // Klassen
  // ===================================================================
  const CLASS_MOTIVE = [
    "dem Ruf des Abenteuers zu folgen", "eine alte Schuld zu begleichen", "verlorenes Wissen wiederzuerlangen",
    "die eigene Sippe zu schützen", "einem Lehrmeister nachzueifern", "einer Vision nachzugehen, die niemand sonst teilt",
    "ihren Platz in der Welt erst noch zu finden", "einem Schwur treu zu bleiben, den sie einst leisteten",
  ];
  const CLASS_DEMEANOR = [
    "diszipliniert und methodisch", "impulsiv, aber verlässlich im entscheidenden Moment", "zurückhaltend, bis Vertrauen wächst",
    "von trockenem Humor begleitet", "getrieben von unbändiger Neugier", "ruhig bis zu dem Punkt, an dem Ruhe nicht mehr reicht",
  ];
  function classDescription(c) {
    const rules = R.rulesFor(c.slug) || {};
    const saves = joinList((rules.savingThrows || c.savingThrowProficiencies || []).map(abilityDe), "keine besonderen");
    const castInfo = c.spellcasting
      ? `Sie wirken Zauber über ${abilityDe(c.spellcastingAbility || rules.caster?.ability || "charisma")}${rules.caster?.prepares ? " und bereiten ihre Zauber täglich neu vor" : ""}.`
      : "Sie verlassen sich nicht auf Zauberwirken, sondern auf Übung und Ausrüstung.";
    const subLevel = rules.subclassLevel ? ` Ab Stufe ${rules.subclassLevel} spezialisieren sie sich in einer Unterklasse.` : "";
    const base = basis(c) ? basis(c).trim() + " " : "";
    return `${base}Diese Klasse verfügt über einen Trefferwürfel von d${c.hitDie ?? 8} und ist in Rettungswürfen auf ${saves} geübt. ${castInfo}${subLevel}`;
  }
  function classStory(c, seed) {
    return `Was ${c.name} eint, ist selten die Herkunft, sondern der Antrieb: ${pick(seed, 1, CLASS_MOTIVE)}. Im Umgang mit anderen zeigen sie sich meist ${pick(seed, 2, CLASS_DEMEANOR)}. In einer Gruppe füllen sie genau die Lücke, die ihre Fähigkeiten vorgeben – und wachsen oft über sich hinaus, wenn genau das gebraucht wird.`;
  }
  function subclassDescription(s, parentClass) {
    const feats = Object.entries(s.featuresByLevel || {}).sort((a, b) => Number(a[0]) - Number(b[0]));
    const featText = feats.length
      ? feats.map(([lvl, f]) => `Stufe ${lvl}: ${f.map(window.DND_LIB.featureName).join(", ")}`).join("; ")
      : "keine gesonderten Merkmale hinterlegt";
    const base = basis(s) ? basis(s).trim() + " " : "";
    return `${base}Eine Spezialisierung für ${parentClass ? parentClass.name : "diese Klasse"}. Merkmale im Überblick – ${featText}.`;
  }

  // ===================================================================
  // Hintergründe
  // ===================================================================
  const BG_MOMENT = [
    "ein einschneidendes Ereignis, das alles veränderte", "eine Begegnung, die den weiteren Weg bestimmte",
    "ein Versprechen, das bis heute nachwirkt", "ein Verlust, der neue Prioritäten setzte",
    "eine Gelegenheit, die sich nie wieder bot", "ein Streit, der eine alte Bindung zerbrach",
  ];
  function backgroundDescription(b) {
    const skills = joinList(b.skillProficiencies || [], "keine gesondert vermerkt");
    const equip = joinList((b.equipment || []).map((e) => R.resolveItem(e.itemSlug)?.name || e.itemSlug), "keine gesondert vermerkt");
    const base = basis(b) ? basis(b).trim() + " " : "";
    return `${base}Wer diesen Hintergrund wählt, ist typischerweise geübt in ${skills}. Zur mitgebrachten Ausrüstung zählen unter anderem ${equip}. ${b.feature ? "Besonderes Merkmal: " + b.feature : ""}`;
  }
  function backgroundStory(b, seed) {
    return `Bevor das Abenteurerleben begann, gab es ${pick(seed, 1, BG_MOMENT)}. Das prägt bis heute: Die Fertigkeiten aus dieser Zeit sitzen tief und zeigen sich noch heute in Gewohnheiten, die andere manchmal befremden – und im entscheidenden Moment oft den Unterschied machen.`;
  }

  // ===================================================================
  // Zaubersprüche
  // ===================================================================
  const SPELL_SCHOOL_FLAVOR = {
    "Hervorrufung": ["reißt rohe Energie aus dem Nichts", "entfesselt Kräfte, die sich kaum zähmen lassen", "lässt die Luft knistern, bevor sie losbricht"],
    "Beschwörung": ["holt etwas herbei, das eigentlich anderswo sein sollte", "reißt kurz einen Spalt zu fernen Orten auf", "ruft Verbündete oder Werkzeuge aus dem Nichts"],
    "Bannmagie": ["biegt bestehende Magie oder Wirklichkeit nach dem Willen der Wirkenden", "hebt auf oder verstärkt, was bereits da ist", "wirkt unscheinbar, ist aber im richtigen Moment entscheidend"],
    "Verwandlung": ["formt Materie, Körper oder Umgebung um", "verändert, was eigentlich als fest galt", "hinterlässt nach dem Wirken oft eine sichtbare Spur der Veränderung"],
    "Verzauberung": ["schleicht sich in Gedanken und Willen", "wirkt leise, aber verändert Entscheidungen von innen", "verlangt Fingerspitzengefühl, sonst schlägt sie fehl"],
    "Nekromantie": ["berührt die Grenze zwischen Leben und Tod", "zehrt an Lebenskraft oder erweckt, was ruhen sollte", "wird von vielen Traditionen misstrauisch beäugt"],
    "Anzeigemagie": ["öffnet die Sinne für Dinge, die sonst verborgen bleiben", "liefert Wissen, das auf normalem Weg unerreichbar wäre", "zeigt, was hinter Fassaden und Nebel liegt"],
    "Illusion": ["täuscht Sinne, nicht Substanz", "lässt Trugbilder so echt wirken, dass selbst die Wirkenden zögern", "lebt davon, dass niemand genau hinschaut"],
  };
  const SPELL_MOMENT = [
    "Auf dem Schlachtfeld entscheidet sie oft über Sekunden.", "In ruhigeren Momenten offenbart sie ihre eigentliche Tiefe.",
    "Erfahrene Wirkende setzen sie mit chirurgischer Präzision ein.", "Unerfahrene unterschätzen sie leicht – bis sie sie selbst zu spüren bekommen.",
    "Sie gehört zu den Zaubern, über die man in Zunftkreisen ganze Abende diskutiert.", "Wer sie beherrscht, gilt schnell als unverzichtbar in der Gruppe.",
  ];
  function spellDescription(s) {
    const classes = joinList((s.classes || []).map(classDe), "keiner der bekannten Zauberklassen");
    const base = basis(s) ? basis(s).trim() + " " : "";
    return `${base}${s.level === 0 ? "Zaubertrick" : `Zauber ${s.level}. Grades`} der Schule ${s.school || "unbekannt"}. Wirkzeit ${s.castingTime || "-"}, Reichweite ${s.range || "-"}, Komponenten ${s.components || "-"}, Wirkungsdauer ${s.duration || "-"}. Wirkbar von: ${classes}.`;
  }
  function spellStory(s, seed) {
    const flavorBank = SPELL_SCHOOL_FLAVOR[s.school] || ["wirkt auf den ersten Blick unscheinbar, entfaltet ihre Wirkung aber zuverlässig"];
    return `${s.name} ${pick(seed, 1, flavorBank)}. ${pick(seed, 2, SPELL_MOMENT)}`;
  }

  // ===================================================================
  // Gegenstände
  // ===================================================================
  const ARMOR_TYPE_MAP = { "leicht": "light", "mittel": "medium", "schwer": "heavy", "schild": "shield" };
  function classesWithArmorProf(typeGerman) {
    const key = ARMOR_TYPE_MAP[(typeGerman || "").toLowerCase()];
    if (!key) return [];
    return Object.keys(R.CLASS_RULES)
      .filter((slug) => (R.CLASS_RULES[slug].armor || []).includes(key))
      .map(classDe);
  }
  const RARITY_LEVEL_HINT = {
    common: "meist schon auf Stufe 1–4 zu finden", uncommon: "typischerweise ab Stufe 5–10 im Umlauf",
    rare: "üblicherweise erst ab Stufe 11–16 verfügbar", "very rare": "eine Seltenheit ab Stufe 17–20",
    legendary: "eines der mächtigsten Artefakte des Spiels", varies: "in Macht und Verfügbarkeit sehr unterschiedlich",
  };
  const ITEM_CATEGORY_FLAVOR = {
    "Waffe": ["wechselte schon oft den Besitzer", "trägt die Kerben vergangener Gefechte", "wurde nach altem Vorbild geschmiedet"],
    "Rüstung": ["hat schon manchen tödlichen Treffer abgehalten", "riecht noch nach Schmiede und Öl", "wurde für den Ernstfall gefertigt, nicht für die Parade"],
    "Werkzeug": ["ist unscheinbar, aber in geübten Händen unverzichtbar", "wird von Fachleuten wie ein Familienerbstück gepflegt", "sieht man selten, wenn man nicht weiß, wonach man Ausschau halten muss"],
    "Ausrüstung": ["gehört zur Grundausstattung jeder ernsthaften Reise", "wechselt oft mehr Besitzer, als sich zurückverfolgen lässt", "ist unscheinbar, bis der Moment kommt, in dem sie fehlt"],
    "Tränke": ["schimmert verdächtig im Licht", "riecht nach mehr, als die Zutatenliste verrät", "wird am besten kühl und dunkel gelagert"],
    "Ringe": ["fühlt sich seltsam warm an, sobald man ihn überstreift", "trägt eingravierte Zeichen einer vergangenen Zeit", "wechselt selten freiwillig den Finger"],
    "Zauberstab": ["knistert leise, wenn Magie in der Nähe ist", "wurde für einen bestimmten Zweck geschnitzt", "verlangt Übung, ehe man ihm wirklich vertrauen kann"],
    "Stab": ["ist schwerer, als er aussieht", "trägt die Handschrift seines einstigen Erschaffers", "dient ebenso als Waffe wie als Fokus"],
    "Zepter": ["strahlt eine leise Autorität aus", "wurde einst von jemandem mit großem Einfluss getragen", "zieht in Gesellschaft immer wieder Blicke auf sich"],
    "Schriftrolle": ["ist brüchig und will vorsichtig behandelt werden", "trägt Tinte, die im Dunkeln schwach schimmert", "war zu ihrer Entstehungszeit vermutlich sehr viel wert"],
    "Munition": ["ist schnell verbraucht, aber ebenso schnell nachgefertigt", "wird von erfahrenen Kämpfern in Reserve gehalten", "unterscheidet sich in der Wirkung oft mehr, als man denkt"],
    "Wundersame Gegenstände": ["hat eine Geschichte, die länger ist als jede Bedienungsanleitung", "wurde vermutlich nie für den Verkauf gefertigt", "birgt mehr, als der erste Blick verrät"],
  };
  function itemDescription(i) {
    const base = basis(i) ? basis(i).trim() + " " : "";
    const statLines = [];
    const st = i.stats || {};
    if (i.category === "Waffe") {
      statLines.push(`Schaden ${st.damage || "-"}${st.twoHandedDamage ? ` (zweihändig ${st.twoHandedDamage})` : ""} ${st.damageType || ""}.`.trim());
      if (st.properties?.length) statLines.push(`Eigenschaften: ${st.properties.join(", ")}.`);
      statLines.push("Der Umgang erfordert Waffenübung; die meisten Kampfklassen (Kämpfer, Paladin, Waldläufer, Barbar u. a.) bringen diese von Haus aus mit.");
    } else if (i.category === "Rüstung") {
      if (st.type === "schild") {
        statLines.push(`Rüstungsklasse +${st.armorClass ?? 2}.`);
      } else {
        statLines.push(`Rüstungsklasse ${st.armorClass ?? "-"}${st.dexBonus ? ` + Geschicklichkeitsmodifikator${st.dexBonusMax != null ? ` (max. ${st.dexBonusMax})` : ""}` : ""}.`);
        if (st.strengthRequirement) statLines.push(`Erfordert Stärke ${st.strengthRequirement}.`);
        if (st.stealthDisadvantage) statLines.push("Verursacht Nachteil bei Heimlichkeitsproben.");
      }
      const wearers = classesWithArmorProf(st.type);
      statLines.push(wearers.length ? `Übung damit besitzen unter anderem: ${joinList(wearers, "-")}.` : "Übung damit ist selten und meist an eine bestimmte Klasse oder ein Talent gebunden.");
    } else {
      statLines.push(`Seltenheit: ${window.DND_LIB.rarityLabel(i.rarity || "common")} – ${RARITY_LEVEL_HINT[i.rarity] || "Verfügbarkeit variiert"}.`);
      if (/Einstimmung/i.test(basis(i) || "")) statLines.push("Erfordert Einstimmung, bevor die volle Wirkung genutzt werden kann.");
    }
    return `${base}${i.category || "Gegenstand"}, Preis ${i.cost || "-"}, Gewicht ${i.weight || "-"}. ${statLines.join(" ")}`;
  }
  function itemStory(i, seed) {
    const flavorBank = ITEM_CATEGORY_FLAVOR[i.category] || ITEM_CATEGORY_FLAVOR["Ausrüstung"];
    return `Dieses Exemplar ${pick(seed, 1, flavorBank)}. Wer es bei sich trägt, verlässt sich im entscheidenden Moment auf mehr als nur sein Aussehen.`;
  }

  // ===================================================================
  // Monster
  // ===================================================================
  const MONSTER_TYPE_FLAVOR = {
    "Drache": ["hortet, was es findet, und vergisst nie eine Kränkung", "gilt in der Region als Naturgewalt, nicht als bloßes Tier", "spricht selten mit Sterblichen - und wenn, dann mit Bedacht"],
    "Untot": ["folgt einem Zweck, den es im Leben nicht vollenden konnte", "meidet Licht und Weihe, sucht aber Nähe zu altem Groll", "erinnert sich bruchstückhaft an das, was es einst war"],
    "Fabelwesen": ["gehört zu den Wesen, die selten in Städten gesichtet werden", "lebt nach eigenen, für Sterbliche kaum nachvollziehbaren Regeln", "wird in Legenden oft anders beschrieben, als es wirklich ist"],
    "Bestie": ["jagt nach den Regeln der Wildnis, nicht nach denen der Zivilisation", "verteidigt sein Revier ohne Rücksicht auf Verluste", "meidet Sterbliche, solange es nicht bedrängt wird"],
    "Humanoid": ["organisiert sich in Gruppen mit eigener Hierarchie", "handelt aus nachvollziehbaren, oft sehr menschlichen Motiven", "ist gefährlicher in der Gruppe als allein"],
    "Unhold": ["dient meist einer Macht, die größer ist als es selbst", "verhandelt eher, als dass es unüberlegt angreift", "hält sich an Abmachungen - im eigenen Interesse"],
    "Teufel": ["verführt lieber, als dass es erobert", "kennt den Wert eines Vertrags besser als die meisten Sterblichen", "lauert dort, wo Verzweiflung wächst"],
    "Dämon": ["kennt keine andere Sprache als Zerstörung", "dient keiner Ordnung außer der eigenen Gier", "wird von den eigenen Verbündeten kaum mehr respektiert als von Feinden"],
    "Elementarwesen": ["ist im eigenen Element fast unaufhaltsam", "denkt in Kategorien, die Sterblichen fremd sind", "wurde vielleicht gerufen, statt von selbst zu erscheinen"],
    "Pflanzenwesen": ["wächst dort, wo Magie den Boden durchdrungen hat", "reagiert auf Erschütterung eher als auf Worte", "verteidigt sein Wachstumsgebiet mit erstaunlicher Kraft"],
    "Schlamm": ["hinterlässt eine Spur, die man besser nicht berührt", "ist träge, bis es eine Beute wittert", "zersetzt fast alles, dem es zu nahe kommt"],
    "Schwarm winziger Kreaturen": ["wirkt einzeln harmlos, im Verbund aber tödlich", "reagiert auf Bewegung und Wärme", "zerstreut sich bei Feuer oder starkem Wind"],
    "Riese": ["misst Stärke höher als List", "lebt oft abseits der kleineren Völker", "erinnert sich an alte Rangordnungen unter den eigenen Sippen"],
    "Konstrukt": ["folgt seiner ursprünglichen Anweisung, komme was wolle", "kennt weder Furcht noch Ermüdung", "wurde von jemandem erschaffen, der längst nicht mehr da ist"],
    "Aberration": ["folgt einer Logik, die Sterblichen fremd bleibt", "stammt aus Weiten, die kaum jemand freiwillig bereist", "hinterlässt bei jedem, der es sieht, ein flaues Gefühl"],
  };
  function parseCr(cr) {
    const s = String(cr ?? "").trim();
    if (s.includes("/")) {
      const [num, den] = s.split("/").map(Number);
      return den ? num / den : NaN;
    }
    return parseFloat(s);
  }
  function suggestedTierText(cr) {
    const n = parseCr(cr);
    if (Number.isNaN(n)) return "";
    if (n <= 4) return "Eine Herausforderung für Gruppen niedriger Stufe.";
    if (n <= 10) return "Eine Herausforderung für Gruppen mittlerer Stufe.";
    if (n <= 16) return "Eine Herausforderung für erfahrene Gruppen hoher Stufe.";
    return "Eine der gefährlichsten Kreaturen überhaupt - nur für die mächtigsten Gruppen.";
  }
  function monsterDescription(m) {
    const resist = [];
    if (m.damageResistances?.length) resist.push(`Resistenzen: ${m.damageResistances.join(", ")}.`);
    if (m.damageImmunities?.length) resist.push(`Immunitäten: ${m.damageImmunities.join(", ")}.`);
    if (m.conditionImmunities?.length) resist.push(`Zustandsimmunitäten: ${m.conditionImmunities.join(", ")}.`);
    const ability = m.specialAbilities?.[0] ? `Bekannt für: ${m.specialAbilities[0].name}.` : "";
    return `Größe ${m.size || "-"}, Typ ${m.type || "Kreatur"}, Gesinnung ${m.alignment || "unbekannt"}. Rüstungsklasse ${m.armorClass ?? "-"}${m.armorClassDetail ? ` (${m.armorClassDetail})` : ""}, ${m.hitPoints ?? "-"} Trefferpunkte (${m.hitDice || "-"}), Bewegungsrate ${m.speed || "-"}. Sinne: ${m.senses || "-"}. Sprachen: ${m.languages || "-"}. Herausforderungsgrad ${m.challengeRating ?? "-"} (${m.xp ?? "-"} EP). ${resist.join(" ")} ${ability} ${suggestedTierText(m.challengeRating)}`.replace(/\s+/g, " ").trim();
  }
  function monsterStory(m, seed) {
    const flavorBank = MONSTER_TYPE_FLAVOR[m.type] || ["ist Abenteurern in dieser Gegend nur aus Berichten aus zweiter Hand bekannt"];
    return `Wer diesem Wesen begegnet, merkt schnell: Es ${pick(seed, 1, flavorBank)}. Erfahrene Reisende raten, sich vorher über Stärken und Schwächen kundig zu machen, ehe man ihm auf offenem Feld gegenübertritt.`;
  }


  // ===================================================================
  // Englische Fassung
  // ===================================================================
  const EN = {
    heimat: [
      "the wide lands of the north", "hidden valley settlements", "the trading towns of the coast",
      "ancient forests", "the cave realms beneath the mountains", "nomadic caravan trains",
      "remote island communities", "the borderlands between realms",
    ],
    wert: [
      "the bonds of kin", "personal freedom", "knowledge and lore",
      "honour in battle", "craftsmanship", "the survival of the community",
      "curiosity about the wider world", "loyalty to their own traditions",
    ],
    eigenart: [
      "long stories are told by the fire in the evening", "strangers are mistrusted before they are taken in as friends",
      "keepsakes of the ancestors are carried everywhere", "great deeds are measured in wisdom rather than wealth",
      "every turn of the season is marked with rites of its own", "skilled hands are given responsibility early",
    ],
    antrieb: [
      "to follow the call of adventure", "to settle an old debt", "to recover lost knowledge",
      "to protect their own kin", "to live up to a teacher", "to chase a vision nobody else shares",
      "to find their place in the world at all", "to keep faith with an oath once sworn",
    ],
    auftreten: [
      "disciplined and methodical", "impulsive, but dependable when it counts", "reserved until trust has grown",
      "accompanied by a dry sense of humour", "driven by boundless curiosity", "calm up to the point where calm is no longer enough",
    ],
    moment: [
      "a turning point that changed everything", "a meeting that set the road ahead",
      "a promise that still echoes today", "a loss that set new priorities",
      "an opportunity that never came again", "a quarrel that broke an old bond",
    ],
    schule: {
      "Hervorrufung": ["tears raw energy out of nothing", "unleashes forces that can barely be reined in", "makes the air crackle before it breaks loose"],
      "Beschwörung": ["fetches something that ought to be elsewhere", "briefly tears open a gap to distant places", "calls allies or tools out of nowhere"],
      "Bannmagie": ["bends existing magic or reality to the caster's will", "undoes or reinforces what is already there", "looks unremarkable, yet decides the moment that matters"],
      "Verwandlung": ["reshapes matter, body or surroundings", "changes what was thought to be fixed", "often leaves a visible trace of change behind"],
      "Verzauberung": ["slips into thought and will", "works quietly, yet changes decisions from within", "demands a delicate touch, or it fails"],
      "Nekromantie": ["touches the border between life and death", "drains vitality or raises what should rest", "is eyed with suspicion by many traditions"],
      "Anzeigemagie": ["opens the senses to things that stay hidden otherwise", "yields knowledge that is out of reach by ordinary means", "shows what lies behind façades and fog"],
      "Illusion": ["deceives the senses, not substance", "makes phantasms so convincing that even the caster hesitates", "lives on nobody looking too closely"],
    },
    zauberMoment: [
      "On the battlefield it often decides a matter of seconds.", "In quieter moments it reveals its real depth.",
      "Experienced casters use it with surgical precision.", "The inexperienced underestimate it easily – until they feel it themselves.",
      "It is one of those spells that guild circles argue about all evening.", "Master it and you are quickly thought indispensable in a party.",
    ],
    seltenheit: {
      common: "usually found as early as levels 1–4", uncommon: "typically in circulation from levels 5–10",
      rare: "normally available only from levels 11–16", "very rare": "a rarity from levels 17–20",
      legendary: "one of the most powerful artefacts in the game", varies: "very uneven in power and availability",
    },
    kategorie: {
      "Waffe": ["has changed hands many times", "carries the notches of past battles", "was forged after an old pattern"],
      "Rüstung": ["has turned aside many a killing blow", "still smells of the forge and of oil", "was made for the real thing, not for parade"],
      "Werkzeug": ["is unremarkable, yet indispensable in practised hands", "is kept by professionals like a family heirloom", "you rarely see it unless you know what to look for"],
      "Ausrüstung": ["belongs to the basic kit of any serious journey", "changes owners more often than can be traced", "is unremarkable until the moment it is missing"],
      "Tränke": ["glints suspiciously in the light", "smells of more than the list of ingredients admits", "keeps best cool and in the dark"],
      "Ringe": ["feels oddly warm the moment you slip it on", "carries engraved signs of a bygone age", "rarely leaves a finger willingly"],
      "Zauberstab": ["crackles faintly when magic is near", "was carved for one particular purpose", "takes practice before you can really trust it"],
      "Stab": ["is heavier than it looks", "bears the hand of the one who made it", "serves as a weapon as readily as a focus"],
      "Zepter": ["radiates a quiet authority", "was once carried by someone of great influence", "keeps drawing glances in company"],
      "Schriftrolle": ["is brittle and wants careful handling", "carries ink that glimmers faintly in the dark", "was probably worth a great deal when it was made"],
      "Munition": ["is spent quickly, but made again as quickly", "is kept in reserve by experienced fighters", "differs in effect more than one would think"],
      "Wundersame Gegenstände": ["has a history longer than any set of instructions", "was probably never made to be sold", "holds more than a first glance reveals"],
    },
    monster: {
      "Drache": ["hoards what it finds and never forgets a slight", "counts in the region as a force of nature, not a mere animal", "rarely speaks with mortals – and when it does, it speaks deliberately"],
      "Untot": ["follows a purpose it could not finish in life", "shuns light and consecration, but seeks out old grudges", "remembers in fragments what it once was"],
      "Fabelwesen": ["is one of those beings rarely sighted in cities", "lives by rules of its own that mortals can barely follow", "is often described in legend as something other than it is"],
      "Bestie": ["hunts by the rules of the wild, not those of civilization", "defends its territory whatever the cost", "avoids mortals as long as it is not pressed"],
      "Humanoid": ["organizes itself in groups with a hierarchy of their own", "acts from understandable, often very human motives", "is more dangerous in a group than alone"],
      "Unhold": ["usually serves a power greater than itself", "would rather bargain than attack without thinking", "keeps its agreements – in its own interest"],
      "Teufel": ["would rather tempt than conquer", "knows the worth of a contract better than most mortals", "lies in wait where despair grows"],
      "Dämon": ["speaks no language but destruction", "serves no order but its own greed", "is respected by its own allies hardly more than by its enemies"],
      "Elementarwesen": ["is nearly unstoppable in its own element", "thinks in categories alien to mortals", "may have been called rather than come of its own accord"],
      "Pflanzenwesen": ["grows where magic has soaked the ground", "responds to tremors sooner than to words", "defends its patch with astonishing strength"],
      "Schlamm": ["leaves a trail better left untouched", "is sluggish until it scents prey", "dissolves almost anything that comes too close"],
      "Schwarm winziger Kreaturen": ["seems harmless alone, but is deadly together", "responds to movement and warmth", "scatters in fire or strong wind"],
      "Riese": ["rates strength above cunning", "often lives apart from the smaller peoples", "remembers the old rankings among its own kin"],
      "Konstrukt": ["follows its original instruction, come what may", "knows neither fear nor fatigue", "was made by someone long since gone"],
      "Aberration": ["follows a logic that stays alien to mortals", "comes from expanses few would travel willingly", "leaves everyone who sees it uneasy"],
    },
    stufe: {
      niedrig: "A challenge for parties of low level.",
      mittel: "A challenge for parties of middling level.",
      hoch: "A challenge for seasoned parties of high level.",
      hoechste: "One of the most dangerous creatures there is – for the mightiest parties only.",
    },
  };

  const abilityEn = (key) => UI(abilityDe(key));

  function raceDescriptionEn(r) {
    const bonusEntries = Object.entries(r.abilityBonuses || {});
    const bonusText = bonusEntries.length
      ? bonusEntries.map(([k, v]) => `${abilityEn(k)} ${v >= 0 ? "+" : ""}${v}`).join(", ")
      : "no fixed ability bonuses";
    const traits = joinListEn(UIListe(r.traits), "no special traits recorded");
    const base = basis(r) ? basis(r).trim() + " " : "";
    return `${base}Members of this race are of ${String(UI(r.size) || "average").toLowerCase()} build and move at a base speed of ${window.DND_I18N.fuss(String(window.DND_RULES.speedText(r.speed)).replace(" m", ""))} per round. Their innate strengths show in ${bonusText}. Defining racial traits: ${traits}.`;
  }
  function raceStoryEn(r, seed) {
    return `Growing up as a ${r.name} often means coming from ${pick(seed, 1, EN.heimat)}. Above all else they hold ${pick(seed, 2, EN.wert)} – in daily life ${pick(seed, 3, EN.eigenart)}. Many an adventuring life begins with the wish to leave the familiar behind and prove that one's origin carries weight abroad as well.`;
  }
  function classDescriptionEn(c) {
    const rules = R.rulesFor(c.slug) || {};
    const saves = joinListEn((rules.savingThrows || c.savingThrowProficiencies || []).map(abilityEn), "none in particular");
    const castInfo = c.spellcasting
      ? `They cast spells through ${abilityEn(c.spellcastingAbility || rules.caster?.ability || "charisma")}${rules.caster?.prepares ? " and prepare their spells anew each day" : ""}.`
      : "They rely on training and equipment rather than on spellcasting.";
    const subLevel = rules.subclassLevel ? ` From level ${rules.subclassLevel} they specialize in a subclass.` : "";
    const base = basis(c) ? basis(c).trim() + " " : "";
    return `${base}This class has a hit die of d${c.hitDie ?? 8} and is proficient in ${saves} saving throws. ${castInfo}${subLevel}`;
  }
  function classStoryEn(c, seed) {
    return `What unites ${c.name} is seldom their origin but their drive: ${pick(seed, 1, EN.antrieb)}. With others they usually come across as ${pick(seed, 2, EN.auftreten)}. In a party they fill exactly the gap their abilities mark out – and often grow beyond themselves when that is what is needed.`;
  }
  function subclassDescriptionEn(s, parentClass) {
    const feats = Object.entries(s.featuresByLevel || {}).sort((a, b) => Number(a[0]) - Number(b[0]));
    const featText = feats.length
      ? feats.map(([lvl, f]) => `Level ${lvl}: ${f.map((x) => UI(window.DND_LIB.featureName(x))).join(", ")}`).join("; ")
      : "no separate features recorded";
    const base = basis(s) ? basis(s).trim() + " " : "";
    return `${base}A specialization for the ${parentClass ? parentClass.name : "class"}. Features at a glance – ${featText}.`;
  }
  function backgroundDescriptionEn(b) {
    const skills = joinListEn(UIListe(b.skillProficiencies), "none recorded separately");
    const equip = joinListEn((b.equipment || []).map((e) => R.resolveItem(e.itemSlug)?.name || e.itemSlug), "none recorded separately");
    const base = basis(b) ? basis(b).trim() + " " : "";
    return `${base}Whoever takes this background is typically proficient in ${skills}. The equipment brought along includes ${equip}. ${b.feature ? "Special feature: " + UI(b.feature) : ""}`;
  }
  function backgroundStoryEn(b, seed) {
    return `Before the adventuring life began there was ${pick(seed, 1, EN.moment)}. It still shows: the skills of that time sit deep and surface in habits that others sometimes find odd – and that often make the difference when it counts.`;
  }
  function spellDescriptionEn(s) {
    const classes = joinListEn((s.classes || []).map(classDe), "none of the known spellcasting classes");
    const base = basis(s) ? basis(s).trim() + " " : "";
    return `${base}${s.level === 0 ? "Cantrip" : `Level ${s.level} spell`} of the ${UI(s.school) || "unknown"} school. Casting time ${UI(s.castingTime) || "-"}, range ${s.range ? window.DND_I18N.T(s.range) : "-"}, components ${s.components || "-"}, duration ${UI(s.duration) || "-"}. Castable by: ${classes}.`;
  }
  function spellStoryEn(s, seed) {
    const bank = EN.schule[s.school] || ["looks unremarkable at first glance, but works reliably"];
    return `${s.name} ${pick(seed, 1, bank)}. ${pick(seed, 2, EN.zauberMoment)}`;
  }
  function itemDescriptionEn(i) {
    const base = basis(i) ? basis(i).trim() + " " : "";
    const statLines = [];
    const st = i.stats || {};
    if (i.category === "Waffe") {
      statLines.push(`Damage ${st.damage ? UI(st.damage) : "-"}${st.twoHandedDamage ? ` (two-handed ${UI(st.twoHandedDamage)})` : ""} ${UI(st.damageType) || ""}.`.trim());
      if (st.properties?.length) statLines.push(`Properties: ${UIListe(st.properties).join(", ")}.`);
      statLines.push("Using it requires weapon proficiency; most martial classes (fighter, paladin, ranger, barbarian and others) bring that along by default.");
    } else if (i.category === "Rüstung") {
      if (st.type === "schild") {
        statLines.push(`Armor Class +${st.armorClass ?? 2}.`);
      } else {
        statLines.push(`Armor Class ${st.armorClass ?? "-"}${st.dexBonus ? ` + Dexterity modifier${st.dexBonusMax != null ? ` (max. ${st.dexBonusMax})` : ""}` : ""}.`);
        if (st.strengthRequirement) statLines.push(`Requires Strength ${st.strengthRequirement}.`);
        if (st.stealthDisadvantage) statLines.push("Imposes disadvantage on Stealth checks.");
      }
      const wearers = classesWithArmorProf(st.type);
      statLines.push(wearers.length ? `Classes proficient with it include: ${joinListEn(wearers, "-")}.` : "Proficiency with it is rare and usually tied to a particular class or feat.");
    } else {
      statLines.push(`Rarity: ${UI(window.DND_LIB.rarityLabel(i.rarity || "common"))} – ${EN.seltenheit[i.rarity] || "availability varies"}.`);
      if (/Einstimmung|attunement/i.test(basis(i) || "")) statLines.push("Requires attunement before its full effect can be used.");
    }
    return `${base}${UI(i.category) || "Item"}, price ${i.cost ? window.DND_I18N.geld(i.cost) : "-"}, weight ${i.weight && i.weight !== "-" ? window.DND_I18N.pfund(String(i.weight).replace(" kg", "")) : "-"}. ${statLines.join(" ")}`;
  }
  function itemStoryEn(i, seed) {
    const bank = EN.kategorie[i.category] || EN.kategorie["Ausrüstung"];
    return `This one ${pick(seed, 1, bank)}. Whoever carries it relies on more than its looks when the moment comes.`;
  }
  function stufenTextEn(cr) {
    const n = parseCr(cr);
    if (Number.isNaN(n)) return "";
    if (n <= 4) return EN.stufe.niedrig;
    if (n <= 10) return EN.stufe.mittel;
    if (n <= 16) return EN.stufe.hoch;
    return EN.stufe.hoechste;
  }
  function monsterDescriptionEn(m) {
    const resist = [];
    if (m.damageResistances?.length) resist.push(`Resistances: ${UIListe(m.damageResistances).join(", ")}.`);
    if (m.damageImmunities?.length) resist.push(`Immunities: ${UIListe(m.damageImmunities).join(", ")}.`);
    if (m.conditionImmunities?.length) resist.push(`Condition immunities: ${UIListe(m.conditionImmunities).join(", ")}.`);
    const ability = m.specialAbilities?.[0] ? `Known for: ${UI(m.specialAbilities[0].name)}.` : "";
    return `Size ${UI(m.size) || "-"}, type ${UI(m.type) || "creature"}, alignment ${UI(m.alignment) || "unknown"}. Armor Class ${m.armorClass ?? "-"}${m.armorClassDetail ? ` (${UI(m.armorClassDetail)})` : ""}, ${m.hitPoints ?? "-"} hit points (${m.hitDice || "-"}), speed ${m.speed ? UI(m.speed) : "-"}. Senses: ${m.senses ? UI(m.senses) : "-"}. Languages: ${m.languages ? UI(m.languages) : "-"}. Challenge rating ${m.challengeRating ?? "-"} (${m.xp ?? "-"} XP). ${resist.join(" ")} ${ability} ${stufenTextEn(m.challengeRating)}`.replace(/\s+/g, " ").trim();
  }
  function monsterStoryEn(m, seed) {
    const bank = EN.monster[m.type] || ["is known to adventurers in these parts only from second-hand reports"];
    return `Meet this creature and you notice quickly: it ${pick(seed, 1, bank)}. Experienced travellers advise learning its strengths and weaknesses before facing it in the open.`;
  }

  // ===================================================================
  // Anwenden
  // ===================================================================
  // Beim ersten Durchgang wird der ursprüngliche Text als `_basis` beiseite
  // gelegt; danach ist `anwenden()` beliebig oft aufrufbar - genau das
  // braucht der Sprachwechsel.
  function merkeBasis(x) {
    if (!Object.prototype.hasOwnProperty.call(x, "_basis")) x._basis = x.description;
  }

  function anwenden() {
    const en = istEn();
    for (const r of D.races) {
      merkeBasis(r);
      const seed = hash("race:" + r.slug);
      r.description = en ? raceDescriptionEn(r) : raceDescription(r);
      r.story = en ? raceStoryEn(r, seed) : raceStory(r, seed);
    }
    for (const c of D.classes) {
      const seed = hash("class:" + c.slug);
      merkeBasis(c);
      // `textSource` markiert Klassen/Unterklassen mit selbst geschriebenem
      // Text (SRD-wörtlich oder eigene Homebrew-Prosa aus data-classes-extra.js)
      // - die generische Umrahmung würde sie sonst beim Laden überschreiben.
      if (!c.textSource) {
        c.description = en ? classDescriptionEn(c) : classDescription(c);
        c.story = en ? classStoryEn(c, seed) : classStory(c, seed);
      } else {
        // Selbst geschriebener Text: nur den Grundtext durchreichen, damit
        // ein Sprachwechsel auch hier ankommt.
        c.description = basis(c);
      }
      for (const s of c.subclasses || []) {
        merkeBasis(s);
        if (s.textSource) { s.description = basis(s); continue; }
        const subSeed = hash("subclass:" + s.slug);
        s.description = en ? subclassDescriptionEn(s, c) : subclassDescription(s, c);
        s.story = en ? classStoryEn({ name: s.name }, subSeed) : classStory({ name: s.name }, subSeed);
      }
    }
    for (const b of D.backgrounds) {
      merkeBasis(b);
      const seed = hash("bg:" + b.slug);
      b.description = en ? backgroundDescriptionEn(b) : backgroundDescription(b);
      b.story = en ? backgroundStoryEn(b, seed) : backgroundStory(b, seed);
    }
    for (const s of D.spells) {
      merkeBasis(s);
      const seed = hash("spell:" + s.slug);
      s.description = en ? spellDescriptionEn(s) : spellDescription(s);
      s.story = en ? spellStoryEn(s, seed) : spellStory(s, seed);
    }
    for (const i of D.items) {
      merkeBasis(i);
      const seed = hash("item:" + i.slug);
      i.description = en ? itemDescriptionEn(i) : itemDescription(i);
      i.story = en ? itemStoryEn(i, seed) : itemStory(i, seed);
    }
    for (const m of D.monsters) {
      merkeBasis(m);
      const seed = hash("monster:" + m.slug);
      m.description = en ? monsterDescriptionEn(m) : monsterDescription(m);
      m.story = en ? monsterStoryEn(m, seed) : monsterStory(m, seed);
    }
  }

  window.DND_ENRICH = { anwenden };
  anwenden();
})();
