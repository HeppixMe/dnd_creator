// Bewegungsraten der Monster: falsch gerundete Werte richtigstellen.
//
// Der Datenbestand ist metrisch, die Quelle (SRD 5.1) imperial. Umgerechnet
// wird in diesem Projekt mit 5 Fuß = 1,5 Meter - jede Bewegungsrate ist
// deshalb ein Vielfaches von 1,5 m.
//
// 19 Monster hielten sich nicht daran: bei ihnen waren die Werte, die auf
// eine halbe Meterzahl fallen, auf ganze Meter gerundet - und zwar mal auf,
// mal ab. 5 Fuß standen als "2 m" statt 1,5 m, 15 Fuß als "4 m" statt 4,5 m,
// 25 Fuß als "8 m" statt 7,5 m. Beim Zählen auf dem Spielraster ist das ein
// Feld zu viel oder zu wenig; die englische Oberfläche rechnete die Zahl
// zurück und zeigte dann "6.7 ft" für eine Fledermaus.
//
// Nachgeprüft wurde gegen die offene SRD-Schnittstelle: 316 SRD-Monster,
// 18 Abweichungen - alle in dieser Datei. Die neunzehnte ist die
// Fledermausform des Vampirs, die die Schnittstelle nicht als eigenes
// Monster führt; ihr Wert steht im Eintrag des Vampirs.
//
// Der amtliche Fuß-Wert steht jeweils als Kommentar dahinter.
(function () {
  const D = window.DND_DATA;
  if (!D || !Array.isArray(D.monsters)) return;

  const BEWEGUNG = {
    "srd-monster-animated-armor":         "7,5 m",                                              // walk 25 ft.
    "srd-monster-badger":                 "6 m, grabend 1,5 m",                                 // walk 20 ft., burrow 5 ft.
    "srd-monster-bat":                    "1,5 m, fliegend 9 m",                                // walk 5 ft., fly 30 ft.
    "srd-monster-blue-dragon-wyrmling":   "9 m, fliegend 18 m, grabend 4,5 m",                  // walk 30 ft., burrow 15 ft., fly 60 ft.
    "srd-monster-brass-dragon-wyrmling":  "9 m, fliegend 18 m, grabend 4,5 m",                  // walk 30 ft., burrow 15 ft., fly 60 ft.
    "srd-monster-duergar":                "7,5 m",                                              // walk 25 ft.
    "srd-monster-gelatinous-cube":        "4,5 m",                                              // walk 15 ft.
    "srd-monster-giant-owl":              "1,5 m, fliegend 18 m",                               // walk 5 ft., fly 60 ft.
    "srd-monster-lemure":                 "4,5 m",                                              // walk 15 ft.
    "srd-monster-mimic":                  "4,5 m",                                              // walk 15 ft.
    "srd-monster-octopus":                "1,5 m, schwimmend 9 m",                              // walk 5 ft., swim 30 ft.
    "srd-monster-owl":                    "1,5 m, fliegend 18 m",                               // walk 5 ft., fly 60 ft.
    "srd-monster-priest":                 "7,5 m",                                              // walk 25 ft.
    "srd-monster-pseudodragon":           "4,5 m, fliegend 18 m",                               // walk 15 ft., fly 60 ft.
    "srd-monster-swarm-of-beetles":       "6 m, kletternd 6 m, grabend 1,5 m",                  // walk 20 ft., burrow 5 ft., climb 20 ft.
    "srd-monster-swarm-of-wasps":         "1,5 m, fliegend 9 m",                                // walk 5 ft., fly 30 ft.
    "srd-monster-vampire-bat-form":       "1,5 m, fliegend 9 m",                                // walk 5 ft., fly 30 ft. (aus dem Vampir-Eintrag)
    "srd-monster-violet-fungus":          "1,5 m",                                              // walk 5 ft.
    "srd-monster-white-dragon-wyrmling":  "9 m, fliegend 18 m, schwimmend 9 m, grabend 4,5 m",  // walk 30 ft., burrow 15 ft., fly 60 ft., swim 30 ft.
  };

  let geaendert = 0;
  for (const m of D.monsters) {
    const neu = BEWEGUNG[m.slug];
    if (neu && m.speed !== neu) { m.speed = neu; geaendert++; }
  }
  D.monsterBewegungKorrigiert = geaendert;
})();
