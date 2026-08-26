// Short paraphrased summaries of the standard 5e conditions - game terms
// and their mechanical gist, not verbatim SRD text.
export const CONDITIONS: { name: string; description: string }[] = [
  { name: "Geblendet", description: "Kann nicht sehen, Angriffswürfe mit Nachteil, gegnerische Angriffe mit Vorteil." },
  { name: "Bezaubert", description: "Kann den Bezauberer nicht angreifen; dieser hat Vorteil bei sozialen Proben." },
  { name: "Taub", description: "Kann nichts hören." },
  { name: "Erschöpfung", description: "Stufenweise kumulative Nachteile (1-6), Stufe 6 bedeutet Tod." },
  { name: "Verängstigt", description: "Nachteil bei Proben/Angriffen solange Angstquelle sichtbar; kann sich ihr nicht nähern." },
  { name: "Gepackt", description: "Geschwindigkeit 0, endet wenn der Packende handlungsunfähig wird." },
  { name: "Handlungsunfähig", description: "Kann keine Aktionen oder Reaktionen ausführen." },
  { name: "Unsichtbar", description: "Nicht ohne magische/besondere Sinne sichtbar; Angriffe mit Vorteil, gegnerische mit Nachteil." },
  { name: "Paralysiert", description: "Handlungsunfähig, kann sich nicht bewegen/sprechen, automatischer kritischer Treffer im Nahkampf." },
  { name: "Versteinert", description: "In Stein verwandelt, handlungsunfähig, Resistenz gegen allen Schaden." },
  { name: "Vergiftet", description: "Nachteil bei Angriffswürfen und Fertigkeitsproben." },
  { name: "Liegend", description: "Nur Kriechen möglich; Nahkampfangriffe gegen es mit Vorteil, Fernkampf mit Nachteil." },
  { name: "Festgesetzt", description: "Geschwindigkeit 0, Angriffswürfe mit Nachteil, gegnerische mit Vorteil." },
  { name: "Betäubt", description: "Handlungsunfähig, kann sich nicht bewegen, spricht nur stockend." },
  { name: "Bewusstlos", description: "Handlungsunfähig, fällt hin, automatischer kritischer Treffer im Nahkampf." },
];

export const CONDITION_NAMES = CONDITIONS.map((c) => c.name);
