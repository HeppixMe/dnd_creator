import { useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch, ApiError } from "../api/client";
import type { Character } from "../types/api";
import { DiceRoller } from "../components/DiceRoller";
import { InitiativeTracker } from "../components/InitiativeTracker";
import { CONDITION_NAMES } from "../lib/conditions";

const CURRENCY_KEYS = ["currencyPp", "currencyGp", "currencyEp", "currencySp", "currencyCp"] as const;
const CURRENCY_LABELS: Record<(typeof CURRENCY_KEYS)[number], string> = {
  currencyPp: "PM", currencyGp: "GM", currencyEp: "EM", currencySp: "SM", currencyCp: "KM",
};

export function PlayScreen() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const { data: character } = useQuery({
    queryKey: ["character", id],
    queryFn: () => apiFetch<Character>(`/characters/${id}`),
    enabled: Boolean(id),
  });

  const [error, setError] = useState<string | null>(null);
  const [hitDiceToSpend, setHitDiceToSpend] = useState(1);

  const { data: snapshotData } = useQuery({
    queryKey: ["character-level", id, character?.lastViewedLevel],
    queryFn: () =>
      apiFetch<{ snapshot: { hitPoints: number; proficiencyBonus: number } }>(`/characters/${id}/level/${character!.lastViewedLevel}`),
    enabled: Boolean(character),
  });
  const maxHitPoints = snapshotData?.snapshot.hitPoints ?? 0;
  const proficiencyBonus = snapshotData?.snapshot.proficiencyBonus ?? 2;

  const [damageInput, setDamageInput] = useState(1);
  const [concentrationInput, setConcentrationInput] = useState("");

  const saveVitals = async (patch: Partial<Character>) => {
    setError(null);
    try {
      const updated = await apiFetch<Character>(`/characters/${id}/vitals`, { method: "PATCH", body: patch });
      queryClient.setQueryData(["character", id], updated);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Speichern fehlgeschlagen.");
    }
  };

  const adjustHp = (delta: number) => {
    if (!character) return;
    const current = character.currentHitPoints ?? maxHitPoints;
    saveVitals({ currentHitPoints: Math.max(0, Math.min(maxHitPoints, current + delta)) });
  };

  const [concentrationCheckDc, setConcentrationCheckDc] = useState<number | null>(null);

  // Damage first eats temporary HP, then real HP - standard 5e rule that
  // the simple +/-1/+/-5 buttons above don't model.
  const applyDamage = (amount: number) => {
    if (!character || amount <= 0) return;
    const temp = character.temporaryHitPoints;
    const current = character.currentHitPoints ?? maxHitPoints;
    const remainingAfterTemp = Math.max(0, amount - temp);
    const newTemp = Math.max(0, temp - amount);
    const newCurrent = Math.max(0, current - remainingAfterTemp);
    saveVitals({ temporaryHitPoints: newTemp, currentHitPoints: newCurrent });
    if (character.concentratingOn) {
      setConcentrationCheckDc(Math.max(10, Math.floor(amount / 2)));
    }
  };

  const applyHeal = (amount: number) => {
    if (!character || amount <= 0) return;
    const current = character.currentHitPoints ?? maxHitPoints;
    saveVitals({ currentHitPoints: Math.min(maxHitPoints, current + amount) });
  };

  const setConcentration = (spell: string) => {
    saveVitals({ concentratingOn: spell || null });
    setConcentrationCheckDc(null);
  };

  const adjustCurrency = (key: (typeof CURRENCY_KEYS)[number], delta: number) => {
    if (!character) return;
    saveVitals({ [key]: Math.max(0, character[key] + delta) } as Partial<Character>);
  };

  const toggleCondition = (condition: string) => {
    if (!character) return;
    const has = character.conditions.includes(condition);
    saveVitals({ conditions: has ? character.conditions.filter((c) => c !== condition) : [...character.conditions, condition] });
  };

  const longRest = async () => {
    setError(null);
    try {
      const updated = await apiFetch<Character>(`/characters/${id}/rest/long`, { method: "POST" });
      queryClient.setQueryData(["character", id], updated);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Rast fehlgeschlagen.");
    }
  };

  const shortRest = async () => {
    setError(null);
    try {
      const result = await apiFetch<Character & { healed: number }>(`/characters/${id}/rest/short`, {
        method: "POST",
        body: { hitDiceToSpend },
      });
      queryClient.setQueryData(["character", id], result);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Rast fehlgeschlagen.");
    }
  };

  const setSpellSlotUsed = (grade: string, used: number) => {
    if (!character) return;
    saveVitals({ spellSlotsUsed: { ...character.spellSlotsUsed, [grade]: Math.max(0, used) } });
  };

  const setSpellSlotMax = (grade: string, max: number) => {
    if (!character) return;
    saveVitals({ spellSlotsMax: { ...character.spellSlotsMax, [grade]: Math.max(0, max) } });
  };

  if (!character) return <div className="page-loading">Lädt...</div>;

  const currentHp = character.currentHitPoints ?? maxHitPoints;

  return (
    <div className="page">
      <h1>Spielbereich: {character.name}</h1>
      {error && <p className="error">{error}</p>}

      <div className="play-grid">
        <section className="play-card">
          <h2>Trefferpunkte</h2>
          <div className="hp-row">
            <button className="button secondary" onClick={() => adjustHp(-1)}>-1</button>
            <button className="button secondary" onClick={() => adjustHp(-5)}>-5</button>
            <div className="hp-display">{currentHp} / {maxHitPoints}</div>
            <button className="button secondary" onClick={() => adjustHp(5)}>+5</button>
            <button className="button secondary" onClick={() => adjustHp(1)}>+1</button>
          </div>
          <label>
            Temporäre TP
            <input
              type="number"
              min={0}
              value={character.temporaryHitPoints}
              onChange={(e) => saveVitals({ temporaryHitPoints: Number(e.target.value) })}
            />
          </label>
          <div className="damage-heal-row">
            <input type="number" min={1} value={damageInput} onChange={(e) => setDamageInput(Number(e.target.value))} aria-label="Schaden/Heilung Betrag" />
            <button className="button secondary" onClick={() => applyDamage(damageInput)}>Schaden anwenden</button>
            <button className="button secondary" onClick={() => applyHeal(damageInput)}>Heilung anwenden</button>
          </div>
          {concentrationCheckDc !== null && (
            <p className="warning">
              Konzentrationsprobe: Rettungswurf (Konstitution) gegen SG {concentrationCheckDc}{" "}
              <button className="link-button" onClick={() => setConcentrationCheckDc(null)}>ausblenden</button>
            </p>
          )}
          <p className="hint">Trefferwürfel übrig: {character.hitDiceRemaining ?? character.lastViewedLevel}</p>
        </section>

        <section className="play-card">
          <h2>Konzentration</h2>
          {character.concentratingOn ? (
            <p>
              Konzentriert auf: <strong>{character.concentratingOn}</strong>{" "}
              <button className="link-button" onClick={() => setConcentration("")}>beenden</button>
            </p>
          ) : (
            <div className="cta-row">
              <input placeholder="Zaubername" value={concentrationInput} onChange={(e) => setConcentrationInput(e.target.value)} />
              <button className="button secondary" onClick={() => { setConcentration(concentrationInput); setConcentrationInput(""); }}>
                Konzentration starten
              </button>
            </div>
          )}
        </section>

        <section className="play-card">
          <h2>Angriffs-/Zauberrechner</h2>
          <p className="hint">Übungsbonus: +{proficiencyBonus}</p>
          <div className="calc-grid">
            {([
              ["Stärke (Nahkampf)", character.strength],
              ["Geschicklichkeit (Fernkampf)", character.dexterity],
            ] as const).map(([label, score]) => {
              const mod = Math.floor((score - 10) / 2);
              return (
                <div key={label} className="calc-row">
                  <span>{label}</span>
                  <span>Angriff +{mod + proficiencyBonus} · Schaden {mod >= 0 ? `+${mod}` : mod}</span>
                </div>
              );
            })}
            {character.class.spellcasting && character.class.spellcastingAbility && (
              (() => {
                const abilityKey = character.class.spellcastingAbility as keyof Pick<Character, "strength" | "dexterity" | "constitution" | "intelligence" | "wisdom" | "charisma">;
                const score = character[abilityKey] as number;
                const mod = Math.floor((score - 10) / 2);
                return (
                  <div className="calc-row">
                    <span>Zauber ({character.class.spellcastingAbility})</span>
                    <span>Angriff +{mod + proficiencyBonus} · Rettungswurf-SG {8 + mod + proficiencyBonus}</span>
                  </div>
                );
              })()
            )}
          </div>
        </section>

        <section className="play-card">
          <h2>Währung</h2>
          <div className="currency-row">
            {CURRENCY_KEYS.map((key) => (
              <label key={key}>
                {CURRENCY_LABELS[key]}
                <input type="number" min={0} value={character[key]} onChange={(e) => saveVitals({ [key]: Number(e.target.value) } as Partial<Character>)} />
                <span className="currency-buttons">
                  <button className="link-button" onClick={() => adjustCurrency(key, -1)} aria-label={`${CURRENCY_LABELS[key]} verringern`}>-</button>
                  <button className="link-button" onClick={() => adjustCurrency(key, 1)} aria-label={`${CURRENCY_LABELS[key]} erhöhen`}>+</button>
                </span>
              </label>
            ))}
          </div>
        </section>

        <section className="play-card">
          <h2>Rast</h2>
          <button className="button" onClick={longRest}>Lange Rast</button>
          <div className="short-rest-row">
            <input type="number" min={0} max={20} value={hitDiceToSpend} onChange={(e) => setHitDiceToSpend(Number(e.target.value))} />
            <button className="button secondary" onClick={shortRest}>Trefferwürfel für kurze Rast einsetzen</button>
          </div>
        </section>

        {character.class.spellcasting && (
          <section className="play-card">
            <h2>Zauberslots</h2>
            <div className="spell-slot-grid">
              {Array.from({ length: 9 }, (_, i) => String(i + 1)).map((grade) => {
                const max = character.spellSlotsMax[grade] ?? 0;
                const used = character.spellSlotsUsed[grade] ?? 0;
                if (max === 0 && used === 0) return null;
                return (
                  <div key={grade} className="spell-slot-row">
                    <span>Grad {grade}</span>
                    {Array.from({ length: max }, (_, i) => (
                      <button
                        key={i}
                        className={`slot-pip${i < used ? " used" : ""}`}
                        onClick={() => setSpellSlotUsed(grade, i < used ? i : i + 1)}
                        aria-label={i < used ? "Slot verfügbar machen" : "Slot verbrauchen"}
                      />
                    ))}
                  </div>
                );
              })}
            </div>
            <details>
              <summary>Maximale Slots einstellen</summary>
              <div className="spell-slot-grid">
                {Array.from({ length: 9 }, (_, i) => String(i + 1)).map((grade) => (
                  <label key={grade} className="spell-slot-row">
                    Grad {grade}
                    <input
                      type="number"
                      min={0}
                      max={4}
                      value={character.spellSlotsMax[grade] ?? 0}
                      onChange={(e) => setSpellSlotMax(grade, Number(e.target.value))}
                    />
                  </label>
                ))}
              </div>
            </details>
          </section>
        )}

        <section className="play-card">
          <h2>Zustände</h2>
          <div className="checkbox-list">
            {CONDITION_NAMES.map((cond) => (
              <label key={cond} className="checkbox-row">
                <input type="checkbox" checked={character.conditions.includes(cond)} onChange={() => toggleCondition(cond)} />
                {cond}
              </label>
            ))}
          </div>
        </section>

        <section className="play-card">
          <h2>Würfel</h2>
          <DiceRoller />
        </section>
      </div>

      <InitiativeTracker />
    </div>
  );
}
