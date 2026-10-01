// Zauberwirken, das erst die Unterklasse mitbringt.
//
// Der Orden der ruchlosen Seele des Bluthexers schliesst einen Pakt - sein
// Merkmalstext sagt "Zauberwirken nach Art des Hexenmeisters", und genau das
// stand nirgends in den Regeln: Zauberwirken haengt bei uns an der KLASSE,
// und der Bluthexer ist keine Zauberklasse. Ein Bluthexer dieses Ordens hatte
// also keinen einzigen Zauberplatz und keine Zauberliste.
//
// Deshalb diese Tabelle. Sie beschreibt, als was die Unterklasse zaubert:
//
//   caster         wie bei einer Klasse: Art der Platztabelle und Attribut
//   ab             ab welcher Klassenstufe es losgeht
//   stufenteiler   mit welchem Teil der Klassenstufe gerechnet wird
//                  (3 = ein Drittel, wie beim Drittel-Zauberwirker)
//   liste          aus welcher Klassenliste die Zauber kommen
//   tricksWie      welche Zaubertrick-Tabelle gilt
//   bekanntWie     welche Tabelle fuer bekannte Zauber gilt
window.DND_SUBCLASS_CASTING = {
  "order-of-the-profane-soul": {
    klasse: "homebrew-blood-hunter",
    caster: { type: "warlock", ability: "charisma", prepares: false },
    ab: 3,
    stufenteiler: 3,
    liste: "warlock",
    tricksWie: "warlock",
    bekanntWie: "warlock",
  },
};
