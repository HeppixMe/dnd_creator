import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { apiFetch, ApiError } from "../api/client";
import type { ClassEntry, Race } from "../types/api";

export function QuickCreate() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [classId, setClassId] = useState("");
  const [raceId, setRaceId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { data: classes } = useQuery({
    queryKey: ["classes"],
    queryFn: () => apiFetch<ClassEntry[]>("/compendium/classes"),
  });
  const { data: races } = useQuery({
    queryKey: ["races"],
    queryFn: () => apiFetch<Race[]>("/compendium/races"),
  });

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const character = await apiFetch<{ id: string }>("/characters/quick-create", {
        method: "POST",
        body: { name, classId, raceId },
      });
      navigate(`/characters/${character.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Erstellung fehlgeschlagen.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page narrow">
      <h1>Schnellerstellung</h1>
      <p>
        Wähle nur Klasse und Volk — Attribute, Hintergrund, Ausrüstung und Zaubersprüche werden
        automatisch sinnvoll ausgefüllt. Danach kannst du den Charakter jederzeit voll bearbeiten.
      </p>
      <form onSubmit={onSubmit} className="form">
        <label>
          Name
          <input required value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label>
          Klasse
          <select required value={classId} onChange={(e) => setClassId(e.target.value)}>
            <option value="">-- wählen --</option>
            {classes?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
                {c.isHomebrew ? " (Homebrew)" : ""}
              </option>
            ))}
          </select>
        </label>
        <label>
          Volk
          <select required value={raceId} onChange={(e) => setRaceId(e.target.value)}>
            <option value="">-- wählen --</option>
            {races?.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
                {r.isHomebrew ? " (Homebrew)" : ""}
              </option>
            ))}
          </select>
        </label>
        {error && <p className="error">{error}</p>}
        <button className="button" type="submit" disabled={submitting}>
          {submitting ? "..." : "Charakter erstellen"}
        </button>
      </form>
    </div>
  );
}
