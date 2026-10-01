// Platzhalter für die englische Bogenvorlage.
//
// Die Beschriftungen des Charakterbogens stecken im Hintergrundbild der
// Vorlage, nicht in den Formularfeldern. Ein englischer Bogen braucht deshalb
// eine eigene Vorlagendatei - mit denselben 411 Feldnamen, nur englisch
// beschriftet.
//
// So kommt sie hinein:
//   1. EN_Character_Sheet.pdf bereitstellen (AcroForm, Feldnamen wie in der
//      deutschen Vorlage - die sind dort ohnehin englisch).
//   2. Hintergrundbilder verkleinern wie bei der deutschen Vorlage beschrieben
//      (README, "Zur PDF-Vorlage"): 60 %, entrauscht, JPEG q80.
//   3. Base64 erzeugen und hier einsetzen:
//        window.DND_SHEET_TEMPLATE_EN = "<base64 der PDF>";
//
// Solange die Zeile fehlt, füllt js/sheet-pdf.js auch in englischer Sprache
// den deutschen Bogen - ein ausgefüllter deutscher Bogen ist besser als
// keiner. Diese Datei existiert, damit der Versuch, sie zu laden, keinen
// 404 im Protokoll hinterlässt.
