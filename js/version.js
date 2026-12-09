// Eine Stelle für die Version - und nur diese eine.
//
// Sie erfüllt zwei Zwecke:
//  1. Unten links in der Ecke steht, welcher Stand gerade läuft. Nach einem
//     `git pull` auf dem Server lässt sich damit ohne Umwege prüfen, ob der
//     Browser die neue Fassung hat oder noch eine alte aus dem Zwischenspeicher.
//  2. sw.js lädt DIESE Datei per importScripts() und benennt seinen Cache
//     danach. Ändert sich die Version, verwirft der Service Worker beim
//     nächsten Start seinen alten Bestand von selbst. Vorher stand der
//     Cache-Name als eigene Konstante in sw.js und musste von Hand
//     hochgezählt werden - wer das vergaß, bekam die Aktualisierung nie zu
//     sehen, obwohl die Dateien auf dem Server längst neu waren.
//
// Beim Veröffentlichen NUR diese Datei anfassen.
//
// `self` statt `window`: die Datei wird sowohl von der Seite als auch vom
// Service Worker geladen, und im Worker gibt es kein `window`.
self.DND_VERSION = {
  version: "1.21.1",
  datum: "2026-12-09",
};

// Die Anzeige hängt sich selbst an den Seitenrand, damit keine Ansicht sie
// einbauen muss (und keine sie beim Neuzeichnen wieder entfernt). Im Service
// Worker gibt es kein Dokument - dort passiert hier nichts.
(function () {
  if (typeof document === "undefined") return;
  function zeigen() {
    if (document.getElementById("app-version")) return;
    const el = document.createElement("div");
    el.id = "app-version";
    el.className = "app-version";
    el.textContent = "v" + self.DND_VERSION.version;
    el.title = `Version ${self.DND_VERSION.version} vom ${self.DND_VERSION.datum}`;
    document.body.appendChild(el);
    document.documentElement.style.setProperty("--app-version", JSON.stringify("v" + self.DND_VERSION.version));
    // Zusaetzlich als CSS-Variable: der Spielen-Bildschirm fuellt die ganze
    // Hoehe, dort laege ein schwebendes Abzeichen unten links immer ueber
    // irgendeinem Inhalt (gesehen: quer ueber der Trefferwuerfel-Zeile). Statt
    // dessen blendet die Kopfleiste der Spielflaeche die Nummer per content:
    // var(--app-version) ein - ohne dass eine Ansicht sie einbauen muss und
    // ohne dass sie ein Neuzeichnen ueberlebt haette.
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", zeigen);
  else zeigen();
})();
