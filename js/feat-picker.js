// Die Wahl an einer Steigerungsstufe: Attributspunkte ODER ein Talent.
//
// Drei Stellen stellen dieselbe Frage - der Assistent, der gefuehrte
// Stufenaufstieg und die Zeitleiste. Deshalb liegt die Talent-Haelfte hier
// einmal statt dreimal: Voraussetzungen pruefen, Liste bauen, verdrahten.
window.DND_FEATPICK = (function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // Woran die Voraussetzungen gemessen werden. `scores` sind die abgeleiteten
  // Attributswerte, `armor` die Ruestungsuebungen, `caster` ob der Charakter
  // ueberhaupt zaubert.
  // Ein gespeicherter Charakter laesst sich direkt ableiten. Der Entwurf des
  // Assistenten hat eine andere Form (className/multiclass statt classes) -
  // der baut sich seinen Zusammenhang mit `fromParts` selbst.
  function context(character) {
    const d = window.DND_SHEET.derive(character);
    return {
      scores: d.scores,
      armor: d.combinedProfs?.armor || [],
      caster: !!(d.casterDetails?.length || d.pact),
    };
  }
  const fromParts = (scores, armor, caster) => ({ scores, armor: armor || [], caster: !!caster });

  // Alle Talente mit dem Vermerk, ob sie gerade genommen werden duerfen.
  // Ein bereits gewaehltes Talent zaehlt als vergeben - ausser an dem Slot,
  // an dem es steht (sonst verschwaende es sich selbst aus seiner Liste).
  function options(ctx, character, slotKey) {
    const R = window.DND_RULES;
    const belegt = new Set(Object.entries(character.featChoices || {})
      .filter(([k]) => k !== slotKey)
      .map(([, p]) => p?.slug));
    return (window.DND_DATA.feats || []).map((feat) => {
      // "Elementaradept" ist ausdruecklich mehrfach nehmbar.
      const doppelt = belegt.has(feat.slug) && feat.slug !== "elemental-adept";
      const erfuellt = R.featAllowed(feat, ctx);
      return {
        feat,
        allowed: erfuellt && !doppelt,
        grund: doppelt ? "schon gewählt" : (erfuellt ? "" : `setzt ${feat.prereq.text} voraus`),
      };
    });
  }

  // Der Auswahlblock fuer einen Slot: Liste links, Beschreibung darunter,
  // und bei Halbtalenten die Frage, welches Attribut das +1 bekommt.
  function html(slotKey, character, ctx) {
    const pick = (character.featChoices || {})[slotKey] || null;
    const opts = options(ctx, character, slotKey);
    const aktuell = pick ? opts.find((o) => o.feat.slug === pick.slug) : null;
    const R = window.DND_RULES;

    return `<div class="feat-pick" data-feat-slot="${esc(slotKey)}">
      <label class="feat-select">Talent
        <select data-feat-choose="${esc(slotKey)}">
          <option value="">– wählen –</option>
          ${opts.map((o) => `<option value="${esc(o.feat.slug)}" ${pick?.slug === o.feat.slug ? "selected" : ""} ${o.allowed ? "" : "disabled"}>
            ${esc(o.feat.name)}${o.allowed ? "" : ` (${esc(o.grund)})`}</option>`).join("")}
        </select>
      </label>
      ${aktuell ? `<p class="feat-text">${esc(aktuell.feat.text)}</p>` : '<p class="hint">Wähle ein Talent – seine Wirkung erscheint hier.</p>'}
      ${aktuell && aktuell.feat.ability ? `
        <label class="feat-select">Und dafür +1 auf
          <select data-feat-ability="${esc(slotKey)}">
            ${aktuell.feat.ability.choices.length > 1 ? '<option value="">– wählen –</option>' : ""}
            ${aktuell.feat.ability.choices.map((k) => {
              const a = R.ABILITIES.find((x) => x.key === k);
              const voll = (ctx.scores[k] || 0) >= 20;
              return `<option value="${k}" ${pick?.ability === k ? "selected" : ""} ${voll ? "disabled" : ""}>
                ${esc(a?.de || k)} (${ctx.scores[k] ?? "–"}${voll ? " – bereits 20" : ""})</option>`;
            }).join("")}
          </select>
        </label>` : ""}
    </div>`;
  }

  // Fehlt noch etwas? Liefert einen Satz zum Anzeigen, sonst "".
  function problem(slotKey, character) {
    const pick = (character.featChoices || {})[slotKey];
    if (!pick?.slug) return "Bitte wähle ein Talent.";
    const feat = window.DND_DATA.featBySlug(pick.slug);
    if (feat?.ability && !pick.ability) return `„${feat.name}“ gibt +1 auf ein Attribut – bitte wähle welches.`;
    return "";
  }

  // Verdrahtet die Auswahlfelder eines Slots. `onChange` wird nach jeder
  // Aenderung gerufen (speichern und neu zeichnen ist Sache des Aufrufers).
  function wire(root, slotKey, character, onChange) {
    const sel = root.querySelector(`[data-feat-choose="${slotKey}"]`);
    if (sel) sel.addEventListener("change", () => {
      const slug = sel.value;
      const choices = { ...(character.featChoices || {}) };
      // Zurueck auf "– wählen –": den Platzhalter behalten, sonst spraenge
      // die Auswahl auf Attributspunkte zurueck.
      if (!slug) choices[slotKey] = { slug: "" };
      else {
        const feat = window.DND_DATA.featBySlug(slug);
        // Hat das Talent nur ein einziges moegliches Attribut, ist die Frage
        // schon beantwortet - dann gar nicht erst stellen.
        const nurEines = feat?.ability?.choices.length === 1 ? feat.ability.choices[0] : null;
        choices[slotKey] = { slug, ...(nurEines ? { ability: nurEines } : {}) };
      }
      character.featChoices = choices;
      onChange();
    });
    const ab = root.querySelector(`[data-feat-ability="${slotKey}"]`);
    if (ab) ab.addEventListener("change", () => {
      const choices = { ...(character.featChoices || {}) };
      if (choices[slotKey]) choices[slotKey] = { ...choices[slotKey], ability: ab.value || undefined };
      character.featChoices = choices;
      onChange();
    });
  }
  // Beim Wechsel des Modus: die jeweils andere Wahl aufraeumen, damit ein
  // Slot nie gleichzeitig Attributspunkte und ein Talent traegt.
  function setMode(character, slotKey, mode) {
    if (mode === "feat") {
      const asi = { ...(character.asiChoices || {}) };
      delete asi[slotKey];
      character.asiChoices = asi;
      // Ein Platzhalter mit leerem `slug` haelt den Modus fest, solange noch
      // kein Talent gewaehlt ist. Ohne ihn faende `modeOf` nichts vor und der
      // Block klappte beim naechsten Zeichnen wieder zu.
      if (!(character.featChoices || {})[slotKey]) {
        character.featChoices = { ...(character.featChoices || {}), [slotKey]: { slug: "" } };
      }
    } else {
      const feats = { ...(character.featChoices || {}) };
      delete feats[slotKey];
      character.featChoices = feats;
    }
  }
  const modeOf = (character, slotKey) =>
    (character.featChoices || {})[slotKey] ? "feat" : "asi";

  return { context, fromParts, options, html, problem, wire, setMode, modeOf };
})();
