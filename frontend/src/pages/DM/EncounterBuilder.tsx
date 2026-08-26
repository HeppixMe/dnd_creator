import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch, ApiError } from "../../api/client";
import type { EncounterTemplate, Monster } from "../../types/api";

interface DifficultyResult {
  totalXp: number;
  adjustedXp: number;
  multiplier: number;
  partyThresholds: { easy: number; medium: number; hard: number; deadly: number };
  difficulty: "easy" | "medium" | "hard" | "deadly" | "trivial";
}

const DIFFICULTY_LABELS: Record<DifficultyResult["difficulty"], string> = {
  trivial: "Trivial", easy: "Leicht", medium: "Mittel", hard: "Schwer", deadly: "Tödlich",
};

export function EncounterBuilder() {
  const queryClient = useQueryClient();
  const { data: monsters } = useQuery({ queryKey: ["monsters"], queryFn: () => apiFetch<Monster[]>("/compendium/monsters") });
  const { data: templates } = useQuery({
    queryKey: ["encounter-templates"],
    queryFn: () => apiFetch<EncounterTemplate[]>("/dm/encounter-templates"),
  });
  const [partyLevels, setPartyLevels] = useState<number[]>([1, 1, 1, 1]);
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([]);
  const [result, setResult] = useState<DifficultyResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [templateName, setTemplateName] = useState("");

  const setPartySize = (size: number) => {
    setPartyLevels((prev) => {
      const next = [...prev];
      while (next.length < size) next.push(1);
      return next.slice(0, size);
    });
  };

  const addMonster = (slug: string) => {
    if (!slug) return;
    setSelectedSlugs((prev) => [...prev, slug]);
  };

  const removeMonster = (index: number) => {
    setSelectedSlugs((prev) => prev.filter((_, i) => i !== index));
  };

  const calculate = async () => {
    setError(null);
    setResult(null);
    try {
      const res = await apiFetch<DifficultyResult>("/dm/encounter-difficulty", {
        method: "POST",
        body: { partyLevels, monsterSlugs: selectedSlugs },
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Berechnung fehlgeschlagen.");
    }
  };

  const saveTemplate = async () => {
    setError(null);
    try {
      await apiFetch("/dm/encounter-templates", {
        method: "POST",
        body: { name: templateName, partyLevels, monsterSlugs: selectedSlugs },
      });
      setTemplateName("");
      queryClient.invalidateQueries({ queryKey: ["encounter-templates"] });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Vorlage konnte nicht gespeichert werden.");
    }
  };

  const loadTemplate = (template: EncounterTemplate) => {
    setPartyLevels(template.partyLevels);
    setSelectedSlugs(template.monsterSlugs);
    setResult(null);
  };

  const deleteTemplate = async (id: string) => {
    setError(null);
    try {
      await apiFetch(`/dm/encounter-templates/${id}`, { method: "DELETE" });
      queryClient.invalidateQueries({ queryKey: ["encounter-templates"] });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Löschen fehlgeschlagen.");
    }
  };

  const monsterBySlug = new Map((monsters ?? []).map((m) => [m.slug, m]));

  return (
    <div className="page">
      <h1>Encounter-Builder</h1>
      <p className="hint">Berechnet die Schwierigkeit einer Begegnung nach den Standard-5e-EP-Schwellenwerten.</p>

      <section className="play-card">
        <h2>Gruppe</h2>
        <label>
          Gruppengröße
          <input type="number" min={1} max={12} value={partyLevels.length} onChange={(e) => setPartySize(Number(e.target.value))} />
        </label>
        <div className="currency-row">
          {partyLevels.map((lvl, i) => (
            <label key={i}>
              Spieler {i + 1}
              <input
                type="number"
                min={1}
                max={20}
                value={lvl}
                onChange={(e) => setPartyLevels((prev) => prev.map((v, idx) => (idx === i ? Number(e.target.value) : v)))}
              />
            </label>
          ))}
        </div>
      </section>

      <section className="play-card">
        <h2>Gegner</h2>
        <select value="" onChange={(e) => addMonster(e.target.value)}>
          <option value="">Gegner hinzufügen...</option>
          {monsters?.map((m) => (
            <option key={m.slug} value={m.slug}>{m.name} (HG {m.challengeRating})</option>
          ))}
        </select>
        <ul className="search-results">
          {selectedSlugs.map((slug, i) => (
            <li key={`${slug}-${i}`}>
              <span>{monsterBySlug.get(slug)?.name ?? slug}</span>
              <button className="link-button" onClick={() => removeMonster(i)}>Entfernen</button>
            </li>
          ))}
        </ul>
      </section>

      <section className="play-card">
        <h2>Vorlagen</h2>
        <div className="cta-row">
          <input placeholder="Vorlagenname" value={templateName} onChange={(e) => setTemplateName(e.target.value)} />
          <button className="button secondary" onClick={saveTemplate} disabled={!templateName || selectedSlugs.length === 0}>
            Aktuelle Begegnung speichern
          </button>
        </div>
        {templates && templates.length > 0 && (
          <ul className="search-results">
            {templates.map((t) => (
              <li key={t.id}>
                <span>{t.name} ({t.monsterSlugs.length} Gegner)</span>
                <span>
                  <button className="link-button" onClick={() => loadTemplate(t)}>Laden</button>{" "}
                  <button className="link-button" onClick={() => deleteTemplate(t.id)}>Löschen</button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {error && <p className="error">{error}</p>}
      <button className="button" onClick={calculate} disabled={selectedSlugs.length === 0}>Schwierigkeit berechnen</button>

      {result && (
        <section className="play-card">
          <h2>Ergebnis: {DIFFICULTY_LABELS[result.difficulty]}</h2>
          <div className="stat-grid">
            <div><strong>Gesamt-EP</strong><br />{result.totalXp}</div>
            <div><strong>Angepasste EP</strong><br />{result.adjustedXp}</div>
            <div><strong>Multiplikator</strong><br />x{result.multiplier}</div>
          </div>
          <p className="hint">
            Schwellen der Gruppe - Leicht: {result.partyThresholds.easy}, Mittel: {result.partyThresholds.medium},
            Schwer: {result.partyThresholds.hard}, Tödlich: {result.partyThresholds.deadly}
          </p>
        </section>
      )}
    </div>
  );
}
