import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { apiFetch, ApiError } from "../api/client";
import type { Background, Character, ClassEntry, Race, Spell } from "../types/api";

type AbilityKey = "strength" | "dexterity" | "constitution" | "intelligence" | "wisdom" | "charisma";

const ABILITY_LABELS: Record<AbilityKey, string> = {
  strength: "Stärke",
  dexterity: "Geschicklichkeit",
  constitution: "Konstitution",
  intelligence: "Intelligenz",
  wisdom: "Weisheit",
  charisma: "Charisma",
};

interface Snapshot {
  name: string;
  classId: string;
  subclassId: string;
  raceId: string;
  backgroundId: string;
  abilities: Record<AbilityKey, number>;
  skillProficiencies: string[];
  knownSpellIds: string[];
  appearance: string;
  backstory: string;
  viewLevel: number;
}

const DEFAULT_ABILITIES: Record<AbilityKey, number> = {
  strength: 10, dexterity: 10, constitution: 10, intelligence: 10, wisdom: 10, charisma: 10,
};

const EMPTY_SNAPSHOT: Snapshot = {
  name: "", classId: "", subclassId: "", raceId: "", backgroundId: "",
  abilities: DEFAULT_ABILITIES, skillProficiencies: [], knownSpellIds: [],
  appearance: "", backstory: "", viewLevel: 20,
};

const MAX_HISTORY = 50;

// Full editor: klasse -> unterklasse -> volk -> hintergrund -> attribute ->
// fertigkeiten -> ausrüstung -> zauber -> aussehen -> zuletzt die
// Ansichts-/Zielstufe. The build itself is always the max-level version;
// the level picker at the bottom only controls which snapshot is shown.
export function CharacterWizard() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const draftKey = `wizard-draft-${id ?? "new"}`;

  const { data: classes } = useQuery({ queryKey: ["classes"], queryFn: () => apiFetch<ClassEntry[]>("/compendium/classes") });
  const { data: races } = useQuery({ queryKey: ["races"], queryFn: () => apiFetch<Race[]>("/compendium/races") });
  const { data: backgrounds } = useQuery({ queryKey: ["backgrounds"], queryFn: () => apiFetch<Background[]>("/compendium/backgrounds") });
  const { data: spells } = useQuery({ queryKey: ["spells"], queryFn: () => apiFetch<Spell[]>("/compendium/spells") });

  const { data: existing } = useQuery({
    queryKey: ["character", id],
    queryFn: () => apiFetch<Character>(`/characters/${id}`),
    enabled: isEditing,
  });

  const [name, setName] = useState("");
  const [classId, setClassId] = useState("");
  const [subclassId, setSubclassId] = useState("");
  const [raceId, setRaceId] = useState("");
  const [backgroundId, setBackgroundId] = useState("");
  const [abilities, setAbilities] = useState<Record<AbilityKey, number>>(DEFAULT_ABILITIES);
  const [skillProficiencies, setSkillProficiencies] = useState<string[]>([]);
  const [knownSpellIds, setKnownSpellIds] = useState<string[]>([]);
  const [appearance, setAppearance] = useState("");
  const [backstory, setBackstory] = useState("");
  const [viewLevel, setViewLevel] = useState(20);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [draftAvailable, setDraftAvailable] = useState<Snapshot | null>(null);
  const [draftHandled, setDraftHandled] = useState(false);

  const applySnapshot = (s: Snapshot) => {
    setName(s.name);
    setClassId(s.classId);
    setSubclassId(s.subclassId);
    setRaceId(s.raceId);
    setBackgroundId(s.backgroundId);
    setAbilities(s.abilities);
    setSkillProficiencies(s.skillProficiencies);
    setKnownSpellIds(s.knownSpellIds);
    setAppearance(s.appearance);
    setBackstory(s.backstory);
    setViewLevel(s.viewLevel);
  };

  useEffect(() => {
    if (!existing) return;
    applySnapshot({
      name: existing.name,
      classId: existing.classId,
      subclassId: existing.subclassId ?? "",
      raceId: existing.raceId,
      backgroundId: existing.backgroundId,
      abilities: {
        strength: existing.strength, dexterity: existing.dexterity, constitution: existing.constitution,
        intelligence: existing.intelligence, wisdom: existing.wisdom, charisma: existing.charisma,
      },
      skillProficiencies: existing.skillProficiencies,
      knownSpellIds: existing.knownSpellIds,
      appearance: existing.appearance ?? "",
      backstory: existing.backstory ?? "",
      viewLevel: existing.lastViewedLevel,
    });
  }, [existing]);

  // Offer to restore an autosaved draft, once, without clobbering data
  // still loading from the server for an existing character.
  useEffect(() => {
    if (draftHandled) return;
    if (isEditing && !existing) return;
    try {
      const raw = localStorage.getItem(draftKey);
      if (raw) setDraftAvailable(JSON.parse(raw));
    } catch {
      // corrupt/unavailable storage - just skip the draft offer
    }
    setDraftHandled(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existing, isEditing, draftHandled]);

  const currentSnapshot = useMemo<Snapshot>(
    () => ({ name, classId, subclassId, raceId, backgroundId, abilities, skillProficiencies, knownSpellIds, appearance, backstory, viewLevel }),
    [name, classId, subclassId, raceId, backgroundId, abilities, skillProficiencies, knownSpellIds, appearance, backstory, viewLevel]
  );

  // Undo/redo history: a stack of full-form snapshots. restoringRef guards
  // against the restore itself being recorded as a new history entry.
  const [history, setHistory] = useState<Snapshot[]>([EMPTY_SNAPSHOT]);
  const [histIndex, setHistIndex] = useState(0);
  const restoringRef = useRef(false);
  const initializedRef = useRef(false);

  useEffect(() => {
    if (restoringRef.current) {
      restoringRef.current = false;
      return;
    }
    if (!initializedRef.current) {
      // First real snapshot after data loads (or immediately for a new
      // character) seeds history instead of appending to the placeholder.
      initializedRef.current = true;
      setHistory([currentSnapshot]);
      setHistIndex(0);
      return;
    }
    const timeout = setTimeout(() => {
      setHistory((h) => {
        const next = [...h.slice(0, histIndex + 1), currentSnapshot].slice(-MAX_HISTORY);
        return next;
      });
      setHistIndex((i) => Math.min(i + 1, MAX_HISTORY - 1));
    }, 600);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSnapshot]);

  // Autosave draft to localStorage, debounced.
  useEffect(() => {
    if (!initializedRef.current) return;
    const timeout = setTimeout(() => {
      try {
        localStorage.setItem(draftKey, JSON.stringify(currentSnapshot));
      } catch {
        // storage full/unavailable - autosave is best-effort only
      }
    }, 800);
    return () => clearTimeout(timeout);
  }, [currentSnapshot, draftKey]);

  const undo = () => {
    if (histIndex <= 0) return;
    restoringRef.current = true;
    const target = history[histIndex - 1];
    applySnapshot(target);
    setHistIndex(histIndex - 1);
  };

  const redo = () => {
    if (histIndex >= history.length - 1) return;
    restoringRef.current = true;
    const target = history[histIndex + 1];
    applySnapshot(target);
    setHistIndex(histIndex + 1);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      if (e.key === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if (e.key === "y" || (e.key === "z" && e.shiftKey)) {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [histIndex, history]);

  const restoreDraft = () => {
    if (!draftAvailable) return;
    restoringRef.current = true;
    applySnapshot(draftAvailable);
    setDraftAvailable(null);
  };

  const discardDraft = () => {
    localStorage.removeItem(draftKey);
    setDraftAvailable(null);
  };

  const selectedClass = classes?.find((c) => c.id === classId);
  const availableSpells = spells?.filter((s) => selectedClass && s.classes.includes(selectedClass.slug));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const payload = {
      name,
      classId,
      subclassId: subclassId || null,
      raceId,
      backgroundId,
      abilityScores: abilities,
      abilityMethod: "standardArray",
      skillProficiencies,
      levelChoices: existing?.levelChoices ?? [],
      equipment: existing?.equipment ?? [],
      knownSpellIds,
      appearance,
      backstory,
    };
    try {
      const saved = isEditing
        ? await apiFetch<Character>(`/characters/${id}`, { method: "PUT", body: payload })
        : await apiFetch<Character>("/characters", { method: "POST", body: payload });
      localStorage.removeItem(draftKey);
      navigate(`/characters/${saved.id}?level=${viewLevel}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Speichern fehlgeschlagen.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page">
      <div className="detail-header">
        <h1>{isEditing ? "Charakter bearbeiten" : "Charakter erstellen"}</h1>
        <div className="cta-row">
          <button type="button" className="button secondary" onClick={undo} disabled={histIndex <= 0} title="Rückgängig (Strg+Z)">
            ↶ Rückgängig
          </button>
          <button type="button" className="button secondary" onClick={redo} disabled={histIndex >= history.length - 1} title="Wiederholen (Strg+Y)">
            ↷ Wiederholen
          </button>
        </div>
      </div>

      {draftAvailable && (
        <div className="draft-banner">
          <p>Es wurde ein automatisch gespeicherter Entwurf gefunden.</p>
          <div className="cta-row">
            <button type="button" className="button secondary" onClick={restoreDraft}>Entwurf wiederherstellen</button>
            <button type="button" className="link-button" onClick={discardDraft}>Verwerfen</button>
          </div>
        </div>
      )}

      <form onSubmit={onSubmit} className="form wizard">
        <fieldset>
          <legend>1. Klasse</legend>
          <label>
            Name des Charakters
            <input required value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label>
            Klasse
            <select required value={classId} onChange={(e) => { setClassId(e.target.value); setSubclassId(""); }}>
              <option value="">-- wählen --</option>
              {classes?.map((c) => (
                <option key={c.id} value={c.id}>{c.name}{c.isHomebrew ? " (Homebrew)" : ""}</option>
              ))}
            </select>
          </label>
        </fieldset>

        <fieldset>
          <legend>2. Unterklasse</legend>
          <label>
            Unterklasse
            <select value={subclassId} onChange={(e) => setSubclassId(e.target.value)}>
              <option value="">-- keine / noch offen --</option>
              {selectedClass?.subclasses.map((sc) => (
                <option key={sc.id} value={sc.id}>{sc.name}{sc.isHomebrew ? " (Homebrew)" : ""}</option>
              ))}
            </select>
          </label>
        </fieldset>

        <fieldset>
          <legend>3. Volk</legend>
          <label>
            Volk
            <select required value={raceId} onChange={(e) => setRaceId(e.target.value)}>
              <option value="">-- wählen --</option>
              {races?.map((r) => (
                <option key={r.id} value={r.id}>{r.name}{r.isHomebrew ? " (Homebrew)" : ""}</option>
              ))}
            </select>
          </label>
        </fieldset>

        <fieldset>
          <legend>4. Hintergrund</legend>
          <label>
            Hintergrund
            <select required value={backgroundId} onChange={(e) => setBackgroundId(e.target.value)}>
              <option value="">-- wählen --</option>
              {backgrounds?.map((b) => (
                <option key={b.id} value={b.id}>{b.name}{b.isHomebrew ? " (Homebrew)" : ""}</option>
              ))}
            </select>
          </label>
        </fieldset>

        <fieldset>
          <legend>5. Attribute</legend>
          <div className="ability-grid">
            {(Object.keys(ABILITY_LABELS) as AbilityKey[]).map((key) => (
              <label key={key}>
                {ABILITY_LABELS[key]}
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={abilities[key]}
                  onChange={(e) => setAbilities((a) => ({ ...a, [key]: Number(e.target.value) }))}
                />
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend>6. Fertigkeiten</legend>
          <label>
            Fertigkeitsübungen (kommagetrennt)
            <input
              value={skillProficiencies.join(", ")}
              onChange={(e) => setSkillProficiencies(e.target.value.split(",").map((s) => s.trim()).filter(Boolean))}
              placeholder="z.B. Athletik, Wahrnehmung"
            />
          </label>
        </fieldset>

        {selectedClass?.spellcasting && (
          <fieldset>
            <legend>7. Zaubersprüche</legend>
            <div className="checkbox-list">
              {availableSpells?.map((s) => (
                <label key={s.id} className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={knownSpellIds.includes(s.slug)}
                    onChange={(e) =>
                      setKnownSpellIds((prev) =>
                        e.target.checked ? [...prev, s.slug] : prev.filter((slug) => slug !== s.slug)
                      )
                    }
                  />
                  {s.name} (Grad {s.level}){s.isHomebrew ? " · Homebrew" : ""}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <fieldset>
          <legend>8. Aussehen & Hintergrundgeschichte</legend>
          <label>
            Aussehen
            <textarea value={appearance} onChange={(e) => setAppearance(e.target.value)} rows={3} />
          </label>
          <label>
            Hintergrundgeschichte
            <textarea value={backstory} onChange={(e) => setBackstory(e.target.value)} rows={4} />
          </label>
        </fieldset>

        <fieldset>
          <legend>9. Zielstufe (zuletzt gewählt)</legend>
          <p className="hint">
            Der Charakter wird intern immer vollständig auf Höchststufe angelegt. Wähle hier nur,
            auf welcher Stufe du ihn zuerst betrachten/exportieren möchtest — das lässt sich später
            jederzeit ändern.
          </p>
          <label>
            Stufe
            <select value={viewLevel} onChange={(e) => setViewLevel(Number(e.target.value))}>
              {Array.from({ length: 20 }, (_, i) => i + 1).map((lvl) => (
                <option key={lvl} value={lvl}>{lvl}</option>
              ))}
            </select>
          </label>
        </fieldset>

        {error && <p className="error">{error}</p>}
        <button className="button" type="submit" disabled={submitting}>
          {submitting ? "..." : isEditing ? "Änderungen speichern" : "Charakter speichern"}
        </button>
      </form>
    </div>
  );
}
