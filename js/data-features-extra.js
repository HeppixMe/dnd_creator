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
})();
