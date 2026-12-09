// Korrekturen an den Monsterbloecken: Zusatzschaden, Angriffsbonus, Trefferpunkte.
//
// 1. ZUSATZSCHADEN. Die deutschen Angriffstexte aus js/data.js nannten nur
//    den ersten Schadenswurf. Bei 102 Angriffen fehlte damit oft der groessere
//    Teil: die 2W6 Feuer im Biss des ausgewachsenen roten Drachen, die 7W6
//    Gift der Klinge des Assassinen, der halbe Schaden eines Schwarms bei
//    halben Trefferpunkten. Die Saetze sind eigene Arbeit nach den Werten des
//    SRD 5.1 (CC-BY-4.0); Entfernungen metrisch (0,3 m je Fuss).
//
// 2. ANGRIFFSBONUS. Er stand nirgends im Bestand und wurde aus Schadensbonus
//    plus Uebungsbonus des Herausforderungsgrads hergeleitet. Das traf in 46
//    von 495 Faellen nicht: Zauberangriffe (Lich +12 statt +7), Schwaerme,
//    Baeren, Ghule ... Hier steht deshalb der Wert des SRD je Aktion;
//    DND_RULES.monsterAttackBonus() nimmt ihn, wenn es ihn gibt. Ausgenommen
//    sind Krake und Purpurwurm, deren SRD-Werte (+7, +9) Druckfehler sind -
//    dort bleibt die Herleitung (+17, +14).
//
// 3. Einzelwerte: Kultfanatiker 33 statt 22 Trefferpunkte (6W8+6), und
//    sechs Zauberangriffe, die als "Waffenangriff" beschriftet waren.
//
// js/data.js bleibt unangetastet (auto-generiert).
(function () {
  const D = window.DND_DATA;
  if (!D || !Array.isArray(D.monsters)) return;

  // slug: { Aktionsname: vollstaendiger deutscher Text }
  const ZUSATZ = {
    "srd-monster-aboleth": {
      "Tentakel":
        "Tentakel. Waffenangriff (Nahkampfangriff): 2W6+5 Wuchtschaden. Ist das Ziel eine Kreatur, muss es einen Konstitutionsrettungswurf gegen SG 14 bestehen oder erkrankt. Nach 1 Minute wird seine Haut durchscheinend und schleimig; es erhält dann nur unter Wasser Trefferpunkte zurück und nimmt außerhalb des Wassers alle 10 Minuten 1W12 Säureschaden, wenn die Haut nicht befeuchtet wird.",
    },
    "srd-monster-adult-black-dragon": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 2W10+6 Stichschaden plus 1W8 Säureschaden.",
    },
    "srd-monster-adult-blue-dragon": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 2W10+7 Stichschaden plus 1W10 Blitzschaden.",
    },
    "srd-monster-adult-green-dragon": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 2W10+6 Stichschaden plus 2W6 Giftschaden.",
    },
    "srd-monster-adult-red-dragon": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 2W10+8 Stichschaden plus 2W6 Feuerschaden.",
    },
    "srd-monster-adult-white-dragon": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 2W10+6 Stichschaden plus 1W8 Kälteschaden.",
    },
    "srd-monster-ancient-black-dragon": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 2W10+8 Stichschaden plus 2W8 Säureschaden.",
    },
    "srd-monster-ancient-blue-dragon": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 2W10+9 Stichschaden plus 2W10 Blitzschaden.",
    },
    "srd-monster-ancient-green-dragon": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 2W10+8 Stichschaden plus 3W6 Giftschaden.",
    },
    "srd-monster-ancient-red-dragon": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 2W10+10 Stichschaden plus 4W6 Feuerschaden.",
    },
    "srd-monster-ancient-white-dragon": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 2W10+8 Stichschaden plus 2W8 Kälteschaden.",
    },
    "srd-monster-ankheg": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 2W6+3 Hiebschaden plus 1W6 Säureschaden. Ein großes oder kleineres Ziel ist gepackt (Entkommen SG 13).",
    },
    "srd-monster-assassin": {
      "Kurzschwert":
        "Kurzschwert. Waffenangriff (Nahkampfangriff): 1W6+3 Stichschaden; das Ziel muss einen Konstitutionsrettungswurf gegen SG 15 ablegen: bei Misserfolg 7W6 Giftschaden, bei Erfolg die Hälfte.",
      "Leichte Armbrust":
        "Leichte Armbrust. Waffenangriff (Fernkampfangriff): 1W8+3 Stichschaden; das Ziel muss einen Konstitutionsrettungswurf gegen SG 15 ablegen: bei Misserfolg 7W6 Giftschaden, bei Erfolg die Hälfte.",
    },
    "srd-monster-azer": {
      "Kriegshammer":
        "Kriegshammer. Waffenangriff (Nahkampfangriff): 1W8+3 Wuchtschaden (beidhändig 1W10+3) plus 1W6 Feuerschaden.",
    },
    "srd-monster-balor": {
      "Langschwert":
        "Langschwert. Waffenangriff (Nahkampfangriff): 3W8+8 Hiebschaden plus 3W8 Blitzschaden. Bei einem kritischen Treffer würfelt der Balor die Schadenswürfel dreimal statt zweimal.",
      "Peitsche":
        "Peitsche. Waffenangriff (Nahkampfangriff): 2W6+8 Hiebschaden plus 3W6 Feuerschaden; das Ziel muss einen Stärkerettungswurf gegen SG 20 bestehen oder wird bis zu 7,5 Meter zum Balor gezogen.",
    },
    "srd-monster-basilisk": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 2W6+3 Stichschaden plus 2W6 Giftschaden.",
    },
    "srd-monster-bearded-devil": {
      "Glefe":
        "Glefe. Waffenangriff (Nahkampfangriff): 1W10+3 Hiebschaden. Ein Ziel, das weder untot noch ein Konstrukt ist, muss einen Konstitutionsrettungswurf gegen SG 12 bestehen oder verliert durch eine höllische Wunde zu Beginn jedes seiner Züge 1W10 Trefferpunkte. Jeder weitere Treffer mit diesem Angriff erhöht den Verlust um 1W10. Die Wunde schließt sich durch magische Heilung oder eine gelungene Weisheitsprobe (Heilkunde) gegen SG 12 als Aktion.",
    },
    "srd-monster-black-dragon-wyrmling": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 1W10+2 Stichschaden plus 1W4 Säureschaden.",
    },
    "srd-monster-black-pudding": {
      "Scheinfuß":
        "Scheinfuß. Waffenangriff (Nahkampfangriff): 1W6+3 Wuchtschaden plus 4W8 Säureschaden. Nichtmagische Rüstung des Ziels wird angeätzt und gibt dauerhaft 1 Rüstungsklasse weniger (kumulativ); bei Rüstungsklasse 10 ist sie zerstört.",
    },
    "srd-monster-blue-dragon-wyrmling": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 1W10+3 Stichschaden plus 1W6 Blitzschaden.",
    },
    "srd-monster-bone-devil": {
      "Stachel":
        "Stachel. Waffenangriff (Nahkampfangriff): 2W8+4 Stichschaden plus 5W6 Giftschaden; das Ziel muss einen Konstitutionsrettungswurf gegen SG 14 bestehen oder ist 1 Minute lang vergiftet. Es wiederholt den Wurf am Ende jedes seiner Züge.",
    },
    "srd-monster-bugbear": {
      "Speer":
        "Speer. Waffenangriff (Nah- oder Fernkampfangriff): im Nahkampf 2W6+2 Stichschaden, geworfen 1W6+2 Stichschaden.",
    },
    "srd-monster-chain-devil": {
      "Kette":
        "Kette. Waffenangriff (Nahkampfangriff): 2W6+4 Hiebschaden. Das Ziel ist gepackt (Entkommen SG 14), sofern der Teufel nicht schon eine Kreatur gepackt hält; solange ist es festgesetzt und nimmt zu Beginn jedes seiner Züge 2W6 Stichschaden.",
    },
    "srd-monster-death-dog": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 1W6+2 Stichschaden. Eine Kreatur muss einen Konstitutionsrettungswurf gegen SG 12 gegen Krankheit bestehen oder ist vergiftet, bis die Krankheit geheilt ist. Alle 24 Stunden wiederholt sie den Wurf; bei Misserfolg sinkt ihr Trefferpunktemaximum um 1W10, bis die Krankheit geheilt ist. Fällt es auf 0, stirbt sie.",
    },
    "srd-monster-deva": {
      "Streitkolben":
        "Streitkolben. Waffenangriff (Nahkampfangriff): 1W6+4 Wuchtschaden plus 4W8 gleißenden Schaden.",
    },
    "srd-monster-djinni": {
      "Krummsäbel":
        "Krummsäbel. Waffenangriff (Nahkampfangriff): 2W6+5 Hiebschaden plus 1W6 Blitz- oder Schallschaden (nach Wahl des Dschinns).",
    },
    "srd-monster-drider": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 1W4 Stichschaden plus 2W8 Giftschaden.",
      "Langbogen":
        "Langbogen. Waffenangriff (Fernkampfangriff): 1W8+3 Stichschaden plus 1W8 Giftschaden.",
    },
    "srd-monster-dryad": {
      "Knüppel":
        "Knüppel. Waffenangriff (Nahkampfangriff): 1W4 Wuchtschaden, mit Shillelagh 1W8+4 Wuchtschaden.",
    },
    "srd-monster-duergar": {
      "Kriegspicke":
        "Kriegspicke. Waffenangriff (Nahkampfangriff): 1W8+2 Stichschaden, vergrößert 2W8+2 Stichschaden.",
      "Speer":
        "Speer. Waffenangriff (Nah- oder Fernkampfangriff): 1W6+2 Stichschaden, vergrößert 2W6+2 Stichschaden.",
    },
    "srd-monster-efreeti": {
      "Krummsäbel":
        "Krummsäbel. Waffenangriff (Nahkampfangriff): 2W6+6 Hiebschaden plus 2W6 Feuerschaden.",
    },
    "srd-monster-erinyes": {
      "Langbogen":
        "Langbogen. Waffenangriff (Fernkampfangriff): 1W8+3 Stichschaden plus 3W8 Giftschaden; das Ziel muss einen Konstitutionsrettungswurf gegen SG 14 bestehen oder ist vergiftet, bis Schwache Genesung oder ähnliche Magie das Gift entfernt.",
    },
    "srd-monster-ettercap": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 1W8+2 Stichschaden plus 1W8 Giftschaden. Das Ziel muss einen Konstitutionsrettungswurf gegen SG 11 bestehen oder ist 1 Minute lang vergiftet; es wiederholt den Wurf am Ende jedes seiner Züge.",
    },
    "srd-monster-fire-elemental": {
      "Berührung":
        "Berührung. Waffenangriff (Nahkampfangriff): 2W6+3 Feuerschaden. Eine Kreatur oder ein brennbarer Gegenstand fängt Feuer und nimmt zu Beginn jedes seiner Züge 1W10 Feuerschaden, bis jemand das Feuer mit einer Aktion löscht.",
    },
    "srd-monster-giant-centipede": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 1W4+2 Stichschaden; das Ziel muss einen Konstitutionsrettungswurf gegen SG 11 bestehen oder nimmt 3W6 Giftschaden. Sinkt es durch diesen Giftschaden auf 0 Trefferpunkte, ist es stabil, aber 1 Stunde lang vergiftet und solange gelähmt – auch wenn es wieder Trefferpunkte erhält.",
    },
    "srd-monster-giant-poisonous-snake": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 1W4+4 Stichschaden; das Ziel muss einen Konstitutionsrettungswurf gegen SG 11 ablegen: bei Misserfolg 3W6 Giftschaden, bei Erfolg die Hälfte.",
    },
    "srd-monster-giant-rat-diseased": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 1W4+2 Stichschaden. Eine Kreatur muss einen Konstitutionsrettungswurf gegen SG 10 bestehen oder erkrankt: Bis zur Heilung erhält sie Trefferpunkte nur durch Magie zurück, und ihr Trefferpunktemaximum sinkt alle 24 Stunden um 1W6. Fällt es auf 0, stirbt sie.",
    },
    "srd-monster-giant-scorpion": {
      "Stachel":
        "Stachel. Waffenangriff (Nahkampfangriff): 1W10+2 Stichschaden; das Ziel muss einen Konstitutionsrettungswurf gegen SG 12 ablegen: bei Misserfolg 4W10 Giftschaden, bei Erfolg die Hälfte.",
    },
    "srd-monster-giant-spider": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 1W8+3 Stichschaden; das Ziel muss einen Konstitutionsrettungswurf gegen SG 11 ablegen: bei Misserfolg 2W8 Giftschaden, bei Erfolg die Hälfte. Sinkt das Ziel durch den Giftschaden auf 0 Trefferpunkte, ist es stabil, aber 1 Stunde lang vergiftet und solange gelähmt – auch wenn es wieder Trefferpunkte erhält.",
    },
    "srd-monster-giant-toad": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 1W10+2 Stichschaden plus 1W10 Giftschaden, und das Ziel ist gepackt (Entkommen SG 13) und festgesetzt.",
    },
    "srd-monster-giant-wasp": {
      "Stachel":
        "Stachel. Waffenangriff (Nahkampfangriff): 1W6+2 Stichschaden; das Ziel muss einen Konstitutionsrettungswurf gegen SG 11 ablegen: bei Misserfolg 3W6 Giftschaden, bei Erfolg die Hälfte. Sinkt das Ziel durch den Giftschaden auf 0 Trefferpunkte, ist es stabil, aber 1 Stunde lang vergiftet und solange gelähmt – auch wenn es wieder Trefferpunkte erhält.",
    },
    "srd-monster-giant-wolf-spider": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 1W6+1 Stichschaden; das Ziel muss einen Konstitutionsrettungswurf gegen SG 11 ablegen: bei Misserfolg 2W6 Giftschaden, bei Erfolg die Hälfte. Sinkt das Ziel durch den Giftschaden auf 0 Trefferpunkte, ist es stabil, aber 1 Stunde lang vergiftet und solange gelähmt – auch wenn es wieder Trefferpunkte erhält.",
    },
    "srd-monster-gray-ooze": {
      "Scheinfuß":
        "Scheinfuß. Waffenangriff (Nahkampfangriff): 1W6+1 Wuchtschaden plus 2W6 Säureschaden. Nichtmagische Metallrüstung des Ziels korrodiert und gibt dauerhaft 1 Rüstungsklasse weniger (kumulativ); bei Rüstungsklasse 10 ist sie zerstört.",
    },
    "srd-monster-green-dragon-wyrmling": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 1W10+2 Stichschaden plus 1W6 Giftschaden.",
    },
    "srd-monster-grimlock": {
      "Bedornter Knochenknüppel":
        "Bedornter Knochenknüppel. Waffenangriff (Nahkampfangriff): 1W4+3 Wuchtschaden plus 1W4 Stichschaden.",
    },
    "srd-monster-guardian-naga": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 1W8+4 Stichschaden; das Ziel muss einen Konstitutionsrettungswurf gegen SG 15 ablegen: bei Misserfolg 10W8 Giftschaden, bei Erfolg die Hälfte.",
    },
    "srd-monster-hell-hound": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 1W8+3 Stichschaden plus 2W6 Feuerschaden.",
    },
    "srd-monster-horned-devil": {
      "Schweif":
        "Schweif. Waffenangriff (Nahkampfangriff): 1W8+6 Stichschaden. Ein Ziel, das weder untot noch ein Konstrukt ist, muss einen Konstitutionsrettungswurf gegen SG 17 bestehen oder verliert durch eine höllische Wunde zu Beginn jedes seiner Züge 3W6 Trefferpunkte. Jeder weitere Treffer mit diesem Angriff erhöht den Verlust um 3W6. Die Wunde schließt sich durch magische Heilung oder eine gelungene Weisheitsprobe (Heilkunde) gegen SG 12 als Aktion.",
    },
    "srd-monster-ice-devil": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 2W6+5 Stichschaden plus 3W6 Kälteschaden.",
      "Krallen":
        "Krallen. Waffenangriff (Nahkampfangriff): 2W4+5 Hiebschaden plus 3W6 Kälteschaden.",
      "Schweif":
        "Schweif. Waffenangriff (Nahkampfangriff): 2W6+5 Wuchtschaden plus 3W6 Kälteschaden.",
    },
    "srd-monster-ice-mephit": {
      "Krallen":
        "Krallen. Waffenangriff (Nahkampfangriff): 1W4+1 Hiebschaden plus 1W4 Kälteschaden.",
    },
    "srd-monster-imp": {
      "Stachel (Biss in Tiergestalt)":
        "Stachel (Biss in Tiergestalt). Waffenangriff (Nahkampfangriff): 1W4+3 Stichschaden; das Ziel muss einen Konstitutionsrettungswurf gegen SG 11 ablegen: bei Misserfolg 3W6 Giftschaden, bei Erfolg die Hälfte.",
    },
    "srd-monster-kraken": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 3W8+10 Stichschaden. Ein großes oder kleineres Ziel, das der Krake gepackt hält, wird verschlungen: Es ist blind und festgesetzt, hat volle Deckung nach außen und nimmt zu Beginn jedes Zuges des Kraken 12W6 Säureschaden.",
    },
    "srd-monster-magma-mephit": {
      "Krallen":
        "Krallen. Waffenangriff (Nahkampfangriff): 1W4+1 Hiebschaden plus 1W4 Feuerschaden.",
    },
    "srd-monster-magmin": {
      "Berührung":
        "Berührung. Waffenangriff (Nahkampfangriff): 2W6 Feuerschaden. Eine Kreatur oder ein brennbarer Gegenstand fängt Feuer und nimmt am Ende jedes seiner Züge 1W6 Feuerschaden, bis jemand das Feuer mit einer Aktion löscht.",
    },
    "srd-monster-medusa": {
      "Schlangenhaar":
        "Schlangenhaar. Waffenangriff (Nahkampfangriff): 1W4+2 Stichschaden plus 4W6 Giftschaden.",
      "Langbogen":
        "Langbogen. Waffenangriff (Fernkampfangriff): 1W8+2 Stichschaden plus 2W6 Giftschaden.",
    },
    "srd-monster-mimic": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 1W8+3 Stichschaden plus 1W8 Säureschaden.",
    },
    "srd-monster-mummy": {
      "Fäulnisfaust":
        "Fäulnisfaust. Waffenangriff (Nahkampfangriff): 2W6+3 Wuchtschaden plus 3W6 nekrotischen Schaden. Eine Kreatur muss einen Konstitutionsrettungswurf gegen SG 12 bestehen oder ist mit Mumienfäule verflucht: Sie erhält keine Trefferpunkte zurück, und ihr Trefferpunktemaximum sinkt alle 24 Stunden um 3W6. Fällt es auf 0, stirbt sie und zerfällt zu Staub.",
    },
    "srd-monster-mummy-lord": {
      "Fäulnisfaust":
        "Fäulnisfaust. Waffenangriff (Nahkampfangriff): 3W6+4 Wuchtschaden plus 6W6 nekrotischen Schaden. Eine Kreatur muss einen Konstitutionsrettungswurf gegen SG 16 bestehen oder ist mit Mumienfäule verflucht: Sie erhält keine Trefferpunkte zurück, und ihr Trefferpunktemaximum sinkt alle 24 Stunden um 3W6. Fällt es auf 0, stirbt sie und zerfällt zu Staub.",
    },
    "srd-monster-nightmare": {
      "Hufe":
        "Hufe. Waffenangriff (Nahkampfangriff): 2W8+4 Wuchtschaden plus 2W6 Feuerschaden.",
    },
    "srd-monster-ochre-jelly": {
      "Scheinfuß":
        "Scheinfuß. Waffenangriff (Nahkampfangriff): 2W6+2 Wuchtschaden plus 1W6 Säureschaden.",
    },
    "srd-monster-oni": {
      "Glefe":
        "Glefe. Waffenangriff (Nahkampfangriff): 2W10+4 Hiebschaden, in kleiner oder mittelgroßer Gestalt 1W10+4 Hiebschaden.",
    },
    "srd-monster-otyugh": {
      "Tentakel":
        "Tentakel. Waffenangriff (Nahkampfangriff): 1W8+3 Wuchtschaden plus 1W8 Stichschaden. Ein mittelgroßes oder kleineres Ziel ist gepackt (Entkommen SG 13) und festgesetzt.",
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 2W8+3 Stichschaden. Eine Kreatur muss einen Konstitutionsrettungswurf gegen SG 15 gegen Krankheit bestehen oder ist vergiftet, bis die Krankheit geheilt ist. Alle 24 Stunden wiederholt sie den Wurf; bei Misserfolg sinkt ihr Trefferpunktemaximum um 1W10, bei Erfolg ist sie geheilt. Fällt das Maximum auf 0, stirbt sie.",
    },
    "srd-monster-phase-spider": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 1W10+2 Stichschaden; das Ziel muss einen Konstitutionsrettungswurf gegen SG 11 ablegen: bei Misserfolg 4W8 Giftschaden, bei Erfolg die Hälfte. Sinkt das Ziel durch den Giftschaden auf 0 Trefferpunkte, ist es stabil, aber 1 Stunde lang vergiftet und solange gelähmt – auch wenn es wieder Trefferpunkte erhält.",
    },
    "srd-monster-pit-fiend": {
      "Streitkolben":
        "Streitkolben. Waffenangriff (Nahkampfangriff): 2W6+8 Wuchtschaden plus 6W6 Feuerschaden.",
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 4W6+8 Stichschaden. Das Ziel muss einen Konstitutionsrettungswurf gegen SG 21 bestehen oder ist vergiftet; solange erhält es keine Trefferpunkte zurück und nimmt zu Beginn jedes seiner Züge 6W6 Giftschaden. Es wiederholt den Wurf am Ende jedes seiner Züge.",
    },
    "srd-monster-planetar": {
      "Großschwert":
        "Großschwert. Waffenangriff (Nahkampfangriff): 4W6+7 Hiebschaden plus 5W8 gleißenden Schaden.",
    },
    "srd-monster-purple-worm": {
      "Schweifstachel":
        "Schweifstachel. Waffenangriff (Nahkampfangriff): 3W6+9 Stichschaden; das Ziel muss einen Konstitutionsrettungswurf gegen SG 19 ablegen: bei Misserfolg 12W6 Giftschaden, bei Erfolg die Hälfte.",
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 3W8+9 Stichschaden. Ein großes oder kleineres Ziel muss einen Geschicklichkeitsrettungswurf gegen SG 19 bestehen oder wird verschlungen: Es ist blind und festgesetzt, hat volle Deckung nach außen und nimmt zu Beginn jedes Zuges des Wurms 6W6 Säureschaden.",
    },
    "srd-monster-quasit": {
      "Kralle (Biss in Tiergestalt)":
        "Kralle (Biss in Tiergestalt). Waffenangriff (Nahkampfangriff): 1W4+3 Stichschaden; das Ziel muss einen Konstitutionsrettungswurf gegen SG 10 bestehen oder nimmt 2W4 Giftschaden und ist 1 Minute lang vergiftet. Es wiederholt den Wurf am Ende jedes seiner Züge.",
    },
    "srd-monster-red-dragon-wyrmling": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 1W10+4 Stichschaden plus 1W6 Feuerschaden.",
    },
    "srd-monster-remorhaz": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 6W10+7 Stichschaden plus 3W6 Feuerschaden. Eine Kreatur ist gepackt (Entkommen SG 17) und festgesetzt.",
    },
    "srd-monster-salamander": {
      "Schweif":
        "Schweif. Waffenangriff (Nahkampfangriff): 2W6+4 Wuchtschaden plus 2W6 Feuerschaden, und das Ziel ist gepackt (Entkommen SG 14) und festgesetzt; der Salamander trifft es solange mit dem Schweif automatisch.",
    },
    "srd-monster-solar": {
      "Großschwert":
        "Großschwert. Waffenangriff (Nahkampfangriff): 4W6+8 Hiebschaden plus 6W8 gleißenden Schaden.",
      "Tödlicher Langbogen":
        "Tödlicher Langbogen. Waffenangriff (Fernkampfangriff): 2W8+6 Stichschaden plus 6W8 gleißenden Schaden. Eine Kreatur mit höchstens 190 Trefferpunkten muss einen Konstitutionsrettungswurf gegen SG 15 bestehen oder stirbt.",
    },
    "srd-monster-spirit-naga": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 1W6+4 Stichschaden; das Ziel muss einen Konstitutionsrettungswurf gegen SG 13 ablegen: bei Misserfolg 7W8 Giftschaden, bei Erfolg die Hälfte.",
    },
    "srd-monster-swarm-of-bats": {
      "Bisse":
        "Bisse. Waffenangriff (Nahkampfangriff): 2W4 Stichschaden, bei höchstens der Hälfte seiner Trefferpunkte nur 1W4.",
    },
    "srd-monster-swarm-of-beetles": {
      "Bisse":
        "Bisse. Waffenangriff (Nahkampfangriff): 4W4 Stichschaden, bei höchstens der Hälfte seiner Trefferpunkte nur 2W4.",
    },
    "srd-monster-swarm-of-centipedes": {
      "Bisse":
        "Bisse. Waffenangriff (Nahkampfangriff): 4W4 Stichschaden, bei höchstens der Hälfte seiner Trefferpunkte nur 2W4. Eine Kreatur, die der Schwarm auf 0 Trefferpunkte bringt, ist stabil, aber 1 Stunde lang vergiftet und solange gelähmt – auch wenn sie wieder Trefferpunkte erhält.",
    },
    "srd-monster-swarm-of-insects": {
      "Bisse":
        "Bisse. Waffenangriff (Nahkampfangriff): 4W4 Stichschaden, bei höchstens der Hälfte seiner Trefferpunkte nur 2W4.",
    },
    "srd-monster-swarm-of-poisonous-snakes": {
      "Bisse":
        "Bisse. Waffenangriff (Nahkampfangriff): 2W6 Stichschaden, bei höchstens der Hälfte seiner Trefferpunkte nur 1W6; das Ziel muss einen Konstitutionsrettungswurf gegen SG 10 ablegen: bei Misserfolg 4W6 Giftschaden, bei Erfolg die Hälfte.",
    },
    "srd-monster-swarm-of-quippers": {
      "Bisse":
        "Bisse. Waffenangriff (Nahkampfangriff): 4W6 Stichschaden, bei höchstens der Hälfte seiner Trefferpunkte nur 2W6.",
    },
    "srd-monster-swarm-of-rats": {
      "Bisse":
        "Bisse. Waffenangriff (Nahkampfangriff): 2W6 Stichschaden, bei höchstens der Hälfte seiner Trefferpunkte nur 1W6.",
    },
    "srd-monster-swarm-of-ravens": {
      "Schnäbel":
        "Schnäbel. Waffenangriff (Nahkampfangriff): 2W6 Stichschaden, bei höchstens der Hälfte seiner Trefferpunkte nur 1W6.",
    },
    "srd-monster-swarm-of-spiders": {
      "Bisse":
        "Bisse. Waffenangriff (Nahkampfangriff): 4W4 Stichschaden, bei höchstens der Hälfte seiner Trefferpunkte nur 2W4.",
    },
    "srd-monster-swarm-of-wasps": {
      "Bisse":
        "Bisse. Waffenangriff (Nahkampfangriff): 4W4 Stichschaden, bei höchstens der Hälfte seiner Trefferpunkte nur 2W4.",
    },
    "srd-monster-vampire-bat-form": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 1W6+4 Stichschaden plus 3W6 nekrotischen Schaden. Das Trefferpunktemaximum des Ziels sinkt um den erlittenen nekrotischen Schaden, und der Vampir erhält ebenso viele Trefferpunkte zurück. Die Senkung hält bis zur nächsten langen Rast des Ziels; fällt das Maximum auf 0, stirbt es.",
    },
    "srd-monster-vampire-spawn": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 1W6+3 Stichschaden plus 2W6 nekrotischen Schaden. Das Trefferpunktemaximum des Ziels sinkt um den erlittenen nekrotischen Schaden, und der Vampir erhält ebenso viele Trefferpunkte zurück. Die Senkung hält bis zur nächsten langen Rast des Ziels; fällt das Maximum auf 0, stirbt es.",
    },
    "srd-monster-vampire-vampire-form": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 1W6+4 Stichschaden plus 3W6 nekrotischen Schaden. Das Trefferpunktemaximum des Ziels sinkt um den erlittenen nekrotischen Schaden, und der Vampir erhält ebenso viele Trefferpunkte zurück. Die Senkung hält bis zur nächsten langen Rast des Ziels; fällt das Maximum auf 0, stirbt es.",
    },
    "srd-monster-white-dragon-wyrmling": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 1W10+2 Stichschaden plus 1W4 Kälteschaden.",
    },
    "srd-monster-wyvern": {
      "Stachel":
        "Stachel. Waffenangriff (Nahkampfangriff): 2W6+4 Stichschaden; das Ziel muss einen Konstitutionsrettungswurf gegen SG 15 ablegen: bei Misserfolg 7W6 Giftschaden, bei Erfolg die Hälfte.",
    },
    "srd-monster-young-black-dragon": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 2W10+4 Stichschaden plus 1W8 Säureschaden.",
    },
    "srd-monster-young-blue-dragon": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 2W10+5 Stichschaden plus 1W10 Blitzschaden.",
    },
    "srd-monster-young-green-dragon": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 2W10+4 Stichschaden plus 2W6 Giftschaden.",
    },
    "srd-monster-young-red-dragon": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 2W10+6 Stichschaden plus 1W6 Feuerschaden.",
    },
    "srd-monster-young-white-dragon": {
      "Biss":
        "Biss. Waffenangriff (Nahkampfangriff): 2W10+4 Stichschaden plus 1W8 Kälteschaden.",
    },
  };

  // slug: { Aktionsname: Angriffsbonus laut SRD 5.1 }
  const ANGRIFF = {
    "srd-monster-aboleth": {"Tentakel": 9, "Schweif": 9},
    "srd-monster-acolyte": {"Knüppel": 2},
    "srd-monster-adult-black-dragon": {"Biss": 11, "Kralle": 11, "Schweif": 11},
    "srd-monster-adult-blue-dragon": {"Biss": 12, "Kralle": 12, "Schweif": 12},
    "srd-monster-adult-brass-dragon": {"Biss": 11, "Kralle": 11, "Schweif": 11},
    "srd-monster-adult-bronze-dragon": {"Biss": 12, "Kralle": 12, "Schweif": 12},
    "srd-monster-adult-copper-dragon": {"Biss": 11, "Kralle": 11, "Schweif": 11},
    "srd-monster-adult-gold-dragon": {"Biss": 14, "Kralle": 14, "Schweif": 14},
    "srd-monster-adult-green-dragon": {"Biss": 11, "Kralle": 11, "Schweif": 11},
    "srd-monster-adult-red-dragon": {"Biss": 14, "Kralle": 14, "Schweif": 14},
    "srd-monster-adult-silver-dragon": {"Biss": 13, "Kralle": 13, "Schweif": 13},
    "srd-monster-adult-white-dragon": {"Biss": 11, "Kralle": 11, "Schweif": 11},
    "srd-monster-air-elemental": {"Schlag": 8},
    "srd-monster-ancient-black-dragon": {"Biss": 15, "Kralle": 15, "Schweif": 15},
    "srd-monster-ancient-blue-dragon": {"Biss": 16, "Kralle": 16, "Schweif": 16},
    "srd-monster-ancient-brass-dragon": {"Biss": 14, "Kralle": 14, "Schweif": 14},
    "srd-monster-ancient-bronze-dragon": {"Biss": 16, "Kralle": 16, "Schweif": 16},
    "srd-monster-ancient-copper-dragon": {"Biss": 15, "Kralle": 15, "Schweif": 15},
    "srd-monster-ancient-gold-dragon": {"Biss": 17, "Kralle": 17, "Schweif": 17},
    "srd-monster-ancient-green-dragon": {"Biss": 15, "Kralle": 15, "Schweif": 15},
    "srd-monster-ancient-red-dragon": {"Biss": 17, "Kralle": 17, "Schweif": 17},
    "srd-monster-ancient-silver-dragon": {"Biss": 17, "Kralle": 17, "Schweif": 17},
    "srd-monster-ancient-white-dragon": {"Biss": 14, "Kralle": 14, "Schweif": 14},
    "srd-monster-androsphinx": {"Kralle": 12},
    "srd-monster-animated-armor": {"Schlag": 4},
    "srd-monster-ankheg": {"Biss": 5},
    "srd-monster-ape": {"Faust": 5, "Felsbrocken": 5},
    "srd-monster-archmage": {"Dolch": 6},
    "srd-monster-assassin": {"Kurzschwert": 6, "Leichte Armbrust": 6},
    "srd-monster-awakened-shrub": {"Kratzen": 1},
    "srd-monster-awakened-tree": {"Schlag": 6},
    "srd-monster-axe-beak": {"Schnabel": 4},
    "srd-monster-azer": {"Kriegshammer": 5},
    "srd-monster-baboon": {"Biss": 1},
    "srd-monster-badger": {"Biss": 2},
    "srd-monster-balor": {"Langschwert": 14, "Peitsche": 14},
    "srd-monster-bandit": {"Krummsäbel": 3, "Leichte Armbrust": 3},
    "srd-monster-bandit-captain": {"Krummsäbel": 5, "Dolch": 5},
    "srd-monster-barbed-devil": {"Kralle": 6, "Schweif": 6, "Flamme schleudern": 5},
    "srd-monster-basilisk": {"Biss": 5},
    "srd-monster-bat": {"Biss": 0},
    "srd-monster-bearded-devil": {"Bart": 5, "Glefe": 5},
    "srd-monster-behir": {"Biss": 10, "Umschlingen": 10},
    "srd-monster-berserker": {"Großaxt": 5},
    "srd-monster-black-bear": {"Biss": 3, "Krallen": 3},
    "srd-monster-black-dragon-wyrmling": {"Biss": 4},
    "srd-monster-black-pudding": {"Scheinfuß": 5},
    "srd-monster-blink-dog": {"Biss": 3},
    "srd-monster-blood-hawk": {"Schnabel": 4},
    "srd-monster-blue-dragon-wyrmling": {"Biss": 5},
    "srd-monster-boar": {"Stoßzahn": 3},
    "srd-monster-bone-devil": {"Kralle": 8, "Stachel": 8},
    "srd-monster-brass-dragon-wyrmling": {"Biss": 4},
    "srd-monster-bronze-dragon-wyrmling": {"Biss": 5},
    "srd-monster-brown-bear": {"Biss": 5, "Krallen": 5},
    "srd-monster-bugbear": {"Morgenstern": 4, "Speer": 4},
    "srd-monster-bulette": {"Biss": 7},
    "srd-monster-camel": {"Biss": 5},
    "srd-monster-cat": {"Krallen": 0},
    "srd-monster-centaur": {"Pike": 6, "Hufe": 6, "Langbogen": 4},
    "srd-monster-chain-devil": {"Kette": 8},
    "srd-monster-chimera": {"Biss": 7, "Hörner": 7, "Krallen": 7},
    "srd-monster-chuul": {"Schere": 6},
    "srd-monster-clay-golem": {"Schlag": 8},
    "srd-monster-cloaker": {"Biss": 6, "Schweif": 6},
    "srd-monster-cloud-giant": {"Morgenstern": 12, "Felsbrocken": 12},
    "srd-monster-cockatrice": {"Biss": 3},
    "srd-monster-commoner": {"Knüppel": 2},
    "srd-monster-constrictor-snake": {"Biss": 4, "Umschlingen": 4},
    "srd-monster-copper-dragon-wyrmling": {"Biss": 4},
    "srd-monster-couatl": {"Biss": 8, "Umschlingen": 6},
    "srd-monster-crab": {"Kralle": 0},
    "srd-monster-crocodile": {"Biss": 4},
    "srd-monster-cult-fanatic": {"Dolch": 4},
    "srd-monster-cultist": {"Krummsäbel": 3},
    "srd-monster-darkmantle": {"Zerquetschen": 5},
    "srd-monster-death-dog": {"Biss": 4},
    "srd-monster-deep-gnome-svirfneblin": {"Kriegspicke": 4, "Vergifteter Pfeil": 4},
    "srd-monster-deer": {"Biss": 2},
    "srd-monster-deva": {"Streitkolben": 8},
    "srd-monster-dire-wolf": {"Biss": 5},
    "srd-monster-djinni": {"Krummsäbel": 9},
    "srd-monster-doppelganger": {"Schlag": 6},
    "srd-monster-draft-horse": {"Hufe": 6},
    "srd-monster-dragon-turtle": {"Biss": 13, "Kralle": 13, "Schweif": 13},
    "srd-monster-dretch": {"Biss": 2, "Krallen": 2},
    "srd-monster-drider": {"Biss": 6, "Langschwert": 6, "Langbogen": 6},
    "srd-monster-drow": {"Kurzschwert": 4, "Handarmbrust": 4},
    "srd-monster-druid": {"Quarterstab": 2},
    "srd-monster-dryad": {"Knüppel": 2},
    "srd-monster-duergar": {"Kriegspicke": 4, "Speer": 4},
    "srd-monster-dust-mephit": {"Krallen": 4},
    "srd-monster-eagle": {"Fänge": 4},
    "srd-monster-earth-elemental": {"Schlag": 8},
    "srd-monster-efreeti": {"Krummsäbel": 10, "Flamme schleudern": 7},
    "srd-monster-elephant": {"Hornstoß": 8, "Stampfen": 8},
    "srd-monster-elk": {"Rammen": 5, "Hufe": 5},
    "srd-monster-erinyes": {"Langschwert": 8, "Langbogen": 7},
    "srd-monster-ettercap": {"Biss": 4, "Krallen": 4, "Netz": 4},
    "srd-monster-ettin": {"Streitaxt": 7, "Morgenstern": 7},
    "srd-monster-fire-elemental": {"Berührung": 6},
    "srd-monster-fire-giant": {"Großschwert": 11, "Felsbrocken": 11},
    "srd-monster-flesh-golem": {"Schlag": 7},
    "srd-monster-flying-snake": {"Biss": 6},
    "srd-monster-flying-sword": {"Langschwert": 3},
    "srd-monster-frost-giant": {"Großaxt": 9, "Felsbrocken": 9},
    "srd-monster-gargoyle": {"Biss": 4, "Krallen": 4},
    "srd-monster-gelatinous-cube": {"Scheinfuß": 4},
    "srd-monster-ghast": {"Biss": 3, "Krallen": 5},
    "srd-monster-ghost": {"Verdorrende Berührung": 5},
    "srd-monster-ghoul": {"Biss": 2, "Krallen": 4},
    "srd-monster-giant-ape": {"Faust": 9, "Felsbrocken": 9},
    "srd-monster-giant-badger": {"Biss": 3, "Krallen": 3},
    "srd-monster-giant-bat": {"Biss": 4},
    "srd-monster-giant-boar": {"Stoßzahn": 5},
    "srd-monster-giant-centipede": {"Biss": 4},
    "srd-monster-giant-constrictor-snake": {"Biss": 6, "Umschlingen": 6},
    "srd-monster-giant-crab": {"Kralle": 3},
    "srd-monster-giant-crocodile": {"Biss": 8, "Schweif": 8},
    "srd-monster-giant-eagle": {"Schnabel": 5, "Fänge": 5},
    "srd-monster-giant-elk": {"Rammen": 6, "Hufe": 6},
    "srd-monster-giant-fire-beetle": {"Biss": 1},
    "srd-monster-giant-frog": {"Biss": 3},
    "srd-monster-giant-goat": {"Rammen": 5},
    "srd-monster-giant-hyena": {"Biss": 5},
    "srd-monster-giant-lizard": {"Biss": 4},
    "srd-monster-giant-octopus": {"Tentakel": 5},
    "srd-monster-giant-owl": {"Fänge": 3},
    "srd-monster-giant-poisonous-snake": {"Biss": 6},
    "srd-monster-giant-rat": {"Biss": 4},
    "srd-monster-giant-rat-diseased": {"Biss": 4},
    "srd-monster-giant-scorpion": {"Kralle": 4, "Stachel": 4},
    "srd-monster-giant-sea-horse": {"Rammen": 3},
    "srd-monster-giant-shark": {"Biss": 9},
    "srd-monster-giant-spider": {"Biss": 5, "Netz": 5},
    "srd-monster-giant-toad": {"Biss": 4},
    "srd-monster-giant-vulture": {"Schnabel": 4, "Fänge": 4},
    "srd-monster-giant-wasp": {"Stachel": 4},
    "srd-monster-giant-weasel": {"Biss": 5},
    "srd-monster-giant-wolf-spider": {"Biss": 3},
    "srd-monster-gibbering-mouther": {"Bisse": 2},
    "srd-monster-glabrezu": {"Schere": 9, "Faust": 9},
    "srd-monster-gladiator": {"Speer": 7, "Schildstoß": 7},
    "srd-monster-gnoll": {"Biss": 4, "Speer": 4, "Langbogen": 3},
    "srd-monster-goat": {"Rammen": 3},
    "srd-monster-goblin": {"Krummsäbel": 4, "Kurzbogen": 4},
    "srd-monster-gold-dragon-wyrmling": {"Biss": 6},
    "srd-monster-gorgon": {"Hornstoß": 8, "Hufe": 8},
    "srd-monster-gray-ooze": {"Scheinfuß": 3},
    "srd-monster-green-dragon-wyrmling": {"Biss": 4},
    "srd-monster-green-hag": {"Krallen": 6},
    "srd-monster-grick": {"Tentakel": 4, "Schnabel": 4},
    "srd-monster-griffon": {"Schnabel": 6, "Krallen": 6},
    "srd-monster-grimlock": {"Bedornter Knochenknüppel": 5},
    "srd-monster-guard": {"Speer": 3},
    "srd-monster-guardian-naga": {"Biss": 8, "Gift speien": 8},
    "srd-monster-gynosphinx": {"Kralle": 9},
    "srd-monster-half-red-dragon-veteran": {"Langschwert": 5, "Kurzschwert": 5, "Schwere Armbrust": 3},
    "srd-monster-harpy": {"Krallen": 3, "Knüppel": 3},
    "srd-monster-hawk": {"Fänge": 5},
    "srd-monster-hell-hound": {"Biss": 5},
    "srd-monster-hezrou": {"Biss": 7, "Krallen": 7},
    "srd-monster-hill-giant": {"Großknüppel": 8, "Felsbrocken": 8},
    "srd-monster-hippogriff": {"Schnabel": 5, "Krallen": 5},
    "srd-monster-hobgoblin": {"Langschwert": 3, "Langbogen": 3},
    "srd-monster-homunculus": {"Biss": 4},
    "srd-monster-horned-devil": {"Gabel": 10, "Schweif": 10, "Flamme schleudern": 7},
    "srd-monster-hunter-shark": {"Biss": 6},
    "srd-monster-hydra": {"Biss": 8},
    "srd-monster-hyena": {"Biss": 2},
    "srd-monster-ice-devil": {"Biss": 10, "Krallen": 10, "Schweif": 10},
    "srd-monster-ice-mephit": {"Krallen": 3},
    "srd-monster-imp": {"Stachel (Biss in Tiergestalt)": 5},
    "srd-monster-invisible-stalker": {"Schlag": 6},
    "srd-monster-iron-golem": {"Schlag": 13, "Schwert": 13},
    "srd-monster-jackal": {"Biss": 1},
    "srd-monster-killer-whale": {"Biss": 6},
    "srd-monster-knight": {"Großschwert": 5, "Schwere Armbrust": 2},
    "srd-monster-kobold": {"Dolch": 4, "Schleuder": 4},
    "srd-monster-lamia": {"Krallen": 5, "Dolch": 5, "Berauschende Berührung": 5},
    "srd-monster-lemure": {"Faust": 3},
    "srd-monster-lich": {"Lähmende Berührung": 12},
    "srd-monster-lion": {"Biss": 5, "Kralle": 5},
    "srd-monster-lizard": {"Biss": 0},
    "srd-monster-lizardfolk": {"Biss": 4, "Schwerer Knüppel": 4, "Speer": 4, "Bedornter Schild": 4},
    "srd-monster-mage": {"Dolch": 5},
    "srd-monster-magma-mephit": {"Krallen": 3},
    "srd-monster-magmin": {"Berührung": 4},
    "srd-monster-mammoth": {"Hornstoß": 10, "Stampfen": 10},
    "srd-monster-manticore": {"Biss": 5, "Kralle": 5, "Schweifstachel": 5},
    "srd-monster-marilith": {"Langschwert": 9, "Schweif": 9},
    "srd-monster-mastiff": {"Biss": 3},
    "srd-monster-medusa": {"Schlangenhaar": 5, "Kurzschwert": 5, "Langbogen": 5},
    "srd-monster-merfolk": {"Speer": 2},
    "srd-monster-merrow": {"Biss": 6, "Krallen": 6, "Harpune": 6},
    "srd-monster-mimic": {"Scheinfuß": 5, "Biss": 5},
    "srd-monster-minotaur": {"Großaxt": 6, "Hornstoß": 6},
    "srd-monster-minotaur-skeleton": {"Großaxt": 6, "Hornstoß": 6},
    "srd-monster-mule": {"Hufe": 2},
    "srd-monster-mummy": {"Fäulnisfaust": 5},
    "srd-monster-mummy-lord": {"Fäulnisfaust": 9},
    "srd-monster-nalfeshnee": {"Biss": 10, "Kralle": 10},
    "srd-monster-night-hag": {"Krallen (nur Hexengestalt)": 7},
    "srd-monster-nightmare": {"Hufe": 6},
    "srd-monster-noble": {"Rapier": 3},
    "srd-monster-ochre-jelly": {"Scheinfuß": 4},
    "srd-monster-octopus": {"Tentakel": 4},
    "srd-monster-ogre": {"Großknüppel": 6, "Speer": 6},
    "srd-monster-ogre-zombie": {"Morgenstern": 6},
    "srd-monster-oni": {"Kralle (nur Oni-Gestalt)": 7, "Glefe": 7},
    "srd-monster-orc": {"Großaxt": 5, "Speer": 5},
    "srd-monster-otyugh": {"Biss": 6, "Tentakel": 6},
    "srd-monster-owl": {"Fänge": 3},
    "srd-monster-owlbear": {"Schnabel": 7, "Krallen": 7},
    "srd-monster-panther": {"Biss": 4, "Kralle": 4},
    "srd-monster-pegasus": {"Hufe": 6},
    "srd-monster-phase-spider": {"Biss": 4},
    "srd-monster-pit-fiend": {"Biss": 14, "Kralle": 14, "Streitkolben": 14, "Schweif": 14},
    "srd-monster-planetar": {"Großschwert": 12},
    "srd-monster-plesiosaurus": {"Biss": 6},
    "srd-monster-poisonous-snake": {"Biss": 5},
    "srd-monster-polar-bear": {"Biss": 7, "Krallen": 7},
    "srd-monster-pony": {"Hufe": 4},
    "srd-monster-priest": {"Streitkolben": 2},
    "srd-monster-pseudodragon": {"Biss": 4, "Stachel": 4},
    "srd-monster-quasit": {"Kralle (Biss in Tiergestalt)": 4},
    "srd-monster-quipper": {"Biss": 5},
    "srd-monster-rakshasa": {"Kralle": 7},
    "srd-monster-rat": {"Biss": 0},
    "srd-monster-raven": {"Schnabel": 4},
    "srd-monster-red-dragon-wyrmling": {"Biss": 6},
    "srd-monster-reef-shark": {"Biss": 4},
    "srd-monster-remorhaz": {"Biss": 11},
    "srd-monster-rhinoceros": {"Hornstoß": 7},
    "srd-monster-riding-horse": {"Hufe": 5},
    "srd-monster-roc": {"Schnabel": 13, "Fänge": 13},
    "srd-monster-roper": {"Biss": 7, "Ranke": 7},
    "srd-monster-rug-of-smothering": {"Ersticken": 5},
    "srd-monster-rust-monster": {"Biss": 3},
    "srd-monster-saber-toothed-tiger": {"Biss": 6, "Kralle": 6},
    "srd-monster-sahuagin": {"Biss": 3, "Krallen": 3, "Speer": 3},
    "srd-monster-salamander": {"Speer": 7, "Schweif": 7},
    "srd-monster-satyr": {"Rammen": 3, "Kurzschwert": 5, "Kurzbogen": 5},
    "srd-monster-scorpion": {"Stachel": 2},
    "srd-monster-scout": {"Kurzschwert": 4, "Langbogen": 4},
    "srd-monster-sea-hag": {"Krallen": 5},
    "srd-monster-shadow": {"Stärkeentzug": 4},
    "srd-monster-shambling-mound": {"Schlag": 7},
    "srd-monster-shield-guardian": {"Faust": 7},
    "srd-monster-silver-dragon-wyrmling": {"Biss": 6},
    "srd-monster-skeleton": {"Kurzschwert": 4, "Kurzbogen": 4},
    "srd-monster-solar": {"Großschwert": 15, "Tödlicher Langbogen": 13},
    "srd-monster-specter": {"Lebensentzug": 4},
    "srd-monster-spider": {"Biss": 4},
    "srd-monster-spirit-naga": {"Biss": 7},
    "srd-monster-sprite": {"Langschwert": 2, "Kurzbogen": 6},
    "srd-monster-spy": {"Kurzschwert": 4, "Handarmbrust": 4},
    "srd-monster-steam-mephit": {"Krallen": 2},
    "srd-monster-stirge": {"Blutentzug": 5},
    "srd-monster-stone-giant": {"Großknüppel": 9, "Felsbrocken": 9},
    "srd-monster-stone-golem": {"Schlag": 10},
    "srd-monster-storm-giant": {"Großschwert": 14, "Felsbrocken": 14},
    "srd-monster-succubus-incubus": {"Kralle (nur Fiesengestalt)": 5},
    "srd-monster-swarm-of-bats": {"Bisse": 4},
    "srd-monster-swarm-of-beetles": {"Bisse": 3},
    "srd-monster-swarm-of-centipedes": {"Bisse": 3},
    "srd-monster-swarm-of-insects": {"Bisse": 3},
    "srd-monster-swarm-of-poisonous-snakes": {"Bisse": 6},
    "srd-monster-swarm-of-quippers": {"Bisse": 5},
    "srd-monster-swarm-of-rats": {"Bisse": 2},
    "srd-monster-swarm-of-ravens": {"Schnäbel": 4},
    "srd-monster-swarm-of-spiders": {"Bisse": 3},
    "srd-monster-swarm-of-wasps": {"Bisse": 3},
    "srd-monster-tarrasque": {"Biss": 19, "Kralle": 19, "Hörner": 19, "Schweif": 19},
    "srd-monster-thug": {"Streitkolben": 4, "Schwere Armbrust": 2},
    "srd-monster-tiger": {"Biss": 5, "Kralle": 5},
    "srd-monster-treant": {"Schlag": 10, "Felsbrocken": 10},
    "srd-monster-tribal-warrior": {"Speer": 3},
    "srd-monster-triceratops": {"Hornstoß": 9, "Stampfen": 9},
    "srd-monster-troll": {"Biss": 7, "Kralle": 7},
    "srd-monster-tyrannosaurus-rex": {"Biss": 10, "Schweif": 10},
    "srd-monster-unicorn": {"Hufe": 7, "Horn": 7},
    "srd-monster-vampire-bat-form": {"Biss": 9},
    "srd-monster-vampire-spawn": {"Biss": 6, "Krallen": 6},
    "srd-monster-vampire-vampire-form": {"Unbewaffneter Schlag": 9, "Biss": 9},
    "srd-monster-veteran": {"Langschwert": 5, "Kurzschwert": 5, "Schwere Armbrust": 3},
    "srd-monster-violet-fungus": {"Fäulnisberührung": 2},
    "srd-monster-vrock": {"Schnabel": 6, "Fänge": 6},
    "srd-monster-vulture": {"Schnabel": 2},
    "srd-monster-warhorse": {"Hufe": 6},
    "srd-monster-warhorse-skeleton": {"Hufe": 6},
    "srd-monster-water-elemental": {"Schlag": 7},
    "srd-monster-weasel": {"Biss": 5},
    "srd-monster-werebear-bear-form": {"Biss": 7, "Kralle": 7},
    "srd-monster-werebear-human-form": {"Großaxt": 7},
    "srd-monster-werebear-hybrid-form": {"Biss": 7, "Kralle": 7, "Großaxt": 7},
    "srd-monster-wereboar-boar-form": {"Stoßzähne": 5},
    "srd-monster-wereboar-human-form": {"Fausthammer": 5},
    "srd-monster-wereboar-hybrid-form": {"Fausthammer": 5, "Stoßzähne": 5},
    "srd-monster-wererat-human-form": {"Kurzschwert": 4, "Handarmbrust": 4},
    "srd-monster-wererat-hybrid-form": {"Biss": 4, "Kurzschwert": 4, "Handarmbrust": 4},
    "srd-monster-wererat-rat-form": {"Biss": 4},
    "srd-monster-weretiger-human-form": {"Krummsäbel": 5, "Langbogen": 4},
    "srd-monster-weretiger-hybrid-form": {"Biss": 5, "Kralle": 5, "Krummsäbel": 5, "Langbogen": 4},
    "srd-monster-weretiger-tiger-form": {"Biss": 5, "Kralle": 5},
    "srd-monster-werewolf-human-form": {"Speer": 4},
    "srd-monster-werewolf-hybrid-form": {"Biss": 4, "Krallen": 4},
    "srd-monster-werewolf-wolf-form": {"Biss": 4},
    "srd-monster-white-dragon-wyrmling": {"Biss": 4},
    "srd-monster-wight": {"Lebensentzug": 4, "Langschwert": 4, "Langbogen": 4},
    "srd-monster-will-o-wisp": {"Schock": 4},
    "srd-monster-winter-wolf": {"Biss": 6},
    "srd-monster-wolf": {"Biss": 4},
    "srd-monster-worg": {"Biss": 5},
    "srd-monster-wraith": {"Lebensentzug": 6},
    "srd-monster-wyvern": {"Biss": 7, "Krallen": 7, "Stachel": 7},
    "srd-monster-xorn": {"Biss": 6, "Kralle": 6},
    "srd-monster-young-black-dragon": {"Biss": 7, "Kralle": 7},
    "srd-monster-young-blue-dragon": {"Biss": 9, "Kralle": 9},
    "srd-monster-young-brass-dragon": {"Biss": 7, "Kralle": 7},
    "srd-monster-young-bronze-dragon": {"Biss": 8, "Kralle": 8},
    "srd-monster-young-copper-dragon": {"Biss": 7, "Kralle": 7},
    "srd-monster-young-gold-dragon": {"Biss": 10, "Kralle": 10},
    "srd-monster-young-green-dragon": {"Biss": 7, "Kralle": 7},
    "srd-monster-young-red-dragon": {"Biss": 10, "Kralle": 10},
    "srd-monster-young-silver-dragon": {"Biss": 10, "Kralle": 10},
    "srd-monster-young-white-dragon": {"Biss": 7, "Kralle": 7},
    "srd-monster-zombie": {"Schlag": 3},
  };

  // Zauberangriffe, die im Bestand "Waffenangriff" hiessen.
  const ZAUBERANGRIFF = {
    "srd-monster-barbed-devil": ["Flamme schleudern"],
    "srd-monster-efreeti": ["Flamme schleudern"],
    "srd-monster-horned-devil": ["Flamme schleudern"],
    "srd-monster-lich": ["Lähmende Berührung"],
    "srd-monster-specter": ["Lebensentzug"],
    "srd-monster-will-o-wisp": ["Schock"],
  };

  // Trefferpunkte, die nicht zu Trefferwuerfeln und Konstitution passten.
  const TREFFERPUNKTE = { "srd-monster-cult-fanatic": 33 };

  // Text an beiden Stellen setzen: `description` ist der angezeigte Text,
  // `_de` die deutsche Fassung, die beim Sprachwechsel zurueckkommt.
  const setzeText = (a, text) => {
    a.description = text;
    if (a._de) a._de.description = text;
  };
  const deName = (a) => (a._de && a._de.name) || a.name;
  const deText = (a) => String((a._de && a._de.description) || a.description || "");

  let gesetzt = 0;
  for (const m of D.monsters) {
    const zusatz = ZUSATZ[m.slug] || {};
    const angriff = ANGRIFF[m.slug] || {};
    const zauber = ZAUBERANGRIFF[m.slug] || [];
    for (const a of m.actions || []) {
      const name = deName(a);
      if (zusatz[name]) { setzeText(a, zusatz[name]); gesetzt++; }
      if (zauber.includes(name) && /Waffenangriff/.test(deText(a))) {
        setzeText(a, deText(a).replace("Waffenangriff", "Zauberangriff"));
      }
      if (angriff[name] != null) a.attackBonus = angriff[name];
    }
    if (TREFFERPUNKTE[m.slug] != null) m.hitPoints = TREFFERPUNKTE[m.slug];
  }
  D._monsterKorrekturen = gesetzt;
})();
