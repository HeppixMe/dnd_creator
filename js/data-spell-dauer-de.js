// Wirkungsdauern: die abgeschnittene Konzentration nachtragen.
//
// Im Bestand steht bei 126 Zaubern eine Wirkungsdauer wie "Up to 1 Minute",
// bei 44 anderen die richtige Form "Konzentration, bis zu 1 Minute". Beides
// meint dasselbe: das Regelwerk schreibt "Concentration, up to 1 minute", und
// beim Einlesen ist bei diesen 126 der erste Teil verlorengegangen - samt der
// Übersetzung des "Up to".
//
// Das war nicht nur unschön, sondern falsch: das Nachschlagen leitet die
// Zeile "Konzentration: ja/nein" aus genau diesem Text ab und meldete für
// jeden dieser 126 Zauber "nein" - für Segnen, Verwirrung, Verbannung,
// Gedanken wahrnehmen und alle anderen. Am Spieltisch ist das die Zeile, an
// der hängt, ob ein zweiter Zauber den ersten beendet.
//
// Geprüft an 27 Einzelfällen gegen das SRD (Segnen, Verwirrung, Verbannung,
// Verschwimmen, Gefühle besänftigen, Zwang, Fluch, Schwarze Tentakel, Arkane
// Hand, Zielsicherer Schlag, Tierform, Wetterkontrolle, Einflüsterung …):
// alle sind Konzentrationszauber. Eine Wirkungsdauer "up to …" OHNE
// Konzentration kommt im SRD nicht vor.
//
// Unangetastet bleiben die eigenen Homebrew-Zauber mit "bis zu 1 Minute":
// die sind bewusst ohne Konzentration entworfen.
(function () {
  const D = window.DND_DATA;
  if (!D || !Array.isArray(D.spells)) return;

  let geaendert = 0;
  for (const sp of D.spells) {
    const dauer = String(sp.duration || "");
    if (!/^Up to /i.test(dauer)) continue;
    sp.duration = "Konzentration, bis zu " + dauer.slice("Up to ".length);
    geaendert++;
  }
  D.zauberdauerKorrigiert = geaendert;
})();
