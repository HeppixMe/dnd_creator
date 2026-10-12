// Statblock-Felder der Monster: englische Reste und schiefes Deutsch.
//
// Der Datenbestand ist deutsch, in zwei Feldern aber nur halb: 41 Monster
// trugen bei `alignment` oder `languages` englische Fragmente oder einen
// Mischsatz aus beidem - "versteht the languages of its creator, kann aber
// nicht sprechen", "any six languages", "Thieves' cant plus any two
// languages". Dazu kam ein Grammatikfehler, der 14 Monster betraf ("eine
// beliebige Sprachen"), und ein Tippfehler bei der Rieseneule.
//
// Vereinheitlicht wird auch die Benennung: "Druidic" heißt im Projekt
// Druidisch, die Gemeinsprache "Gemeinsprache" und nicht "Common". Die
// Elementarsprachen (Aquan, Auran, Ignan, Terran) bleiben, wie sie sind -
// das sind Eigennamen.
(function () {
  const D = window.DND_DATA;
  if (!D || !Array.isArray(D.monsters)) return;

  // Eine beliebige Sprache - 14 Monster, alle mit demselben Grammatikfehler.
  const EINE = "eine beliebige Sprache";
  // Golems und Konstrukte verstehen ihren Erschaffer, sprechen aber nicht.
  const ERSCHAFFER = "versteht die Sprachen seines Erschaffers, kann aber nicht sprechen";
  // Untote, die im Leben sprachen.
  const ZU_LEBZEITEN = "versteht alle Sprachen, die es zu Lebzeiten sprach, kann aber nicht sprechen";

  const GESINNUNG = {
    "srd-monster-bandit": "beliebige nicht-rechtschaffene Gesinnung",
    "srd-monster-bandit-captain": "beliebige nicht-rechtschaffene Gesinnung",
    "srd-monster-cloud-giant": "neutral gut (50 %) oder neutral böse (50 %)",
  };

  const SPRACHEN = {
    "srd-monster-acolyte": EINE,
    "srd-monster-bandit": EINE,
    "srd-monster-berserker": EINE,
    "srd-monster-commoner": EINE,
    "srd-monster-cult-fanatic": EINE,
    "srd-monster-cultist": EINE,
    "srd-monster-gladiator": EINE,
    "srd-monster-guard": EINE,
    "srd-monster-knight": EINE,
    "srd-monster-scout": EINE,
    "srd-monster-thug": EINE,
    "srd-monster-tribal-warrior": EINE,
    "srd-monster-veteran": EINE,
    "srd-monster-clay-golem": ERSCHAFFER,
    "srd-monster-flesh-golem": ERSCHAFFER,
    "srd-monster-homunculus": ERSCHAFFER,
    "srd-monster-iron-golem": ERSCHAFFER,
    "srd-monster-stone-golem": ERSCHAFFER,
    "srd-monster-skeleton": ZU_LEBZEITEN,
    "srd-monster-zombie": ZU_LEBZEITEN,
    "srd-monster-archmage": "sechs beliebige Sprachen",
    "srd-monster-assassin": "Diebesjargon und zwei beliebige Sprachen",
    "srd-monster-blink-dog": "Blinzelhund-Sprache, versteht Sylvanisch, spricht es aber nicht",
    "srd-monster-couatl": "alle, Telepathie 36 m",
    "srd-monster-deva": "alle, Telepathie 36 m",
    "srd-monster-planetar": "alle, Telepathie 36 m",
    "srd-monster-solar": "alle, Telepathie 36 m",
    "srd-monster-dretch": "Abyssisch, Telepathie 18 m (nur mit Kreaturen, die Abyssisch verstehen)",
    "srd-monster-druid": "Druidisch und zwei beliebige Sprachen",
    "srd-monster-ghost": "alle Sprachen, die es zu Lebzeiten kannte",
    "srd-monster-giant-eagle": "Riesenadler-Sprache, versteht Gemeinsprache und Auran, spricht sie aber nicht",
    "srd-monster-giant-elk": "Riesenelch-Sprache, versteht Gemeinsprache, Elfisch und Sylvanisch, spricht sie aber nicht",
    // "Riesenulen-Sprache" war ein Tippfehler.
    "srd-monster-giant-owl": "Rieseneulen-Sprache, versteht Gemeinsprache, Elfisch und Sylvanisch, spricht sie aber nicht",
    "srd-monster-invisible-stalker": "Auran, versteht Gemeinsprache, spricht sie aber nicht",
    "srd-monster-lemure": "versteht Infernalisch, kann aber nicht sprechen",
    "srd-monster-lich": "Gemeinsprache und bis zu fünf weitere Sprachen",
    "srd-monster-shield-guardian": "versteht Befehle in jeder Sprache, kann aber nicht sprechen",
    "srd-monster-treant": "Gemeinsprache, Druidisch, Elfisch, Sylvanisch",
    "srd-monster-wereboar-human-form": "Gemeinsprache (in Eberform nicht sprechbar)",
  };

  let geaendert = 0;
  for (const m of D.monsters) {
    const g = GESINNUNG[m.slug];
    if (g && m.alignment !== g) { m.alignment = g; geaendert++; }
    const s = SPRACHEN[m.slug];
    if (s && m.languages !== s) { m.languages = s; geaendert++; }
  }
  D.monsterStatblockKorrigiert = geaendert;
})();
