// Reichert das Kompendium um ausführliche Beschreibungen (inkl. Werten, wer
// etwas nutzen/wirken kann) und eine kurze Geschichte pro Eintrag an. Die
// Fakten (Attributsboni, Rüstungsübungen, Zauberklassen, Monsterwerte ...)
// stammen ausschließlich aus den echten Datenfeldern - nur die erzählerische
// Umrahmung (Textbausteine, "story") ist Vorlagentext. Damit jeder der ca.
// 1250 Einträge eine eigene, aber deterministisch stabile (kein Neuwürfeln
// bei jedem Laden) Variante bekommt, wird die Auswahl der Textbausteine aus
// dem Slug des Eintrags abgeleitet.
(function () {
  const D = window.DND_DATA;
  const R = window.DND_RULES;
  if (!D || !R) return;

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
    const base = r.description ? r.description.trim() + " " : "";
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
    const base = c.description ? c.description.trim() + " " : "";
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
    const base = s.description ? s.description.trim() + " " : "";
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
    const base = b.description ? b.description.trim() + " " : "";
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
    const base = s.description ? s.description.trim() + " " : "";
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
    const base = i.description ? i.description.trim() + " " : "";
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
      if (/Einstimmung/i.test(i.description || "")) statLines.push("Erfordert Einstimmung, bevor die volle Wirkung genutzt werden kann.");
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
  // Anwenden
  // ===================================================================
  for (const r of D.races) { const seed = hash("race:" + r.slug); r.description = raceDescription(r); r.story = raceStory(r, seed); }
  for (const c of D.classes) {
    const seed = hash("class:" + c.slug);
    // `textSource` markiert Klassen/Unterklassen mit selbst geschriebenem
    // Text (SRD-wörtlich oder eigene Homebrew-Prosa aus data-classes-extra.js)
    // - die generische Umrahmung würde sie sonst beim Laden überschreiben.
    if (!c.textSource) {
      c.description = classDescription(c);
      c.story = classStory(c, seed);
    }
    for (const s of c.subclasses || []) {
      if (s.textSource) continue;
      const subSeed = hash("subclass:" + s.slug);
      s.description = subclassDescription(s, c);
      s.story = classStory({ name: s.name }, subSeed);
    }
  }
  for (const b of D.backgrounds) { const seed = hash("bg:" + b.slug); b.description = backgroundDescription(b); b.story = backgroundStory(b, seed); }
  for (const s of D.spells) { const seed = hash("spell:" + s.slug); s.description = spellDescription(s); s.story = spellStory(s, seed); }
  for (const i of D.items) { const seed = hash("item:" + i.slug); i.description = itemDescription(i); i.story = itemStory(i, seed); }
  for (const m of D.monsters) { const seed = hash("monster:" + m.slug); m.description = monsterDescription(m); m.story = monsterStory(m, seed); }
})();
