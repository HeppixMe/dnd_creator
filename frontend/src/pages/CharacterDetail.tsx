import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { apiFetch, downloadFile, ApiError } from "../api/client";
import type { Character } from "../types/api";

interface LevelSnapshotResponse {
  character: Character;
  snapshot: {
    level: number;
    proficiencyBonus: number;
    hitPoints: number;
    features: string[];
    knownSpellSlugs: string[];
  };
}

export function CharacterDetail() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [level, setLevel] = useState(Number(searchParams.get("level")) || 20);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["character-level", id, level],
    queryFn: () => apiFetch<LevelSnapshotResponse>(`/characters/${id}/level/${level}`),
    enabled: Boolean(id),
  });

  if (isLoading || !data) return <div className="page-loading">Lädt...</div>;

  const { character, snapshot } = data;

  const onLevelChange = (newLevel: number) => {
    setLevel(newLevel);
    setSearchParams({ level: String(newLevel) });
  };

  const onDownload = async (format: "pdf" | "json") => {
    setDownloadError(null);
    try {
      await downloadFile(
        `/characters/${id}/export/${level}?format=${format}`,
        `${character.name}-level-${level}.${format}`
      );
    } catch (err) {
      setDownloadError(err instanceof ApiError ? err.message : "Download fehlgeschlagen.");
    }
  };

  return (
    <div className="page">
      <div className="detail-header">
        <div>
          <h1>{character.name}</h1>
          <p>
            {character.race.name} · {character.class.name}
            {character.subclass ? ` (${character.subclass.name})` : ""} · {character.background.name}
          </p>
        </div>
        <div className="cta-row">
          <Link className="button secondary" to={`/characters/${id}/edit`}>Bearbeiten</Link>
          <Link className="button secondary" to={`/characters/${id}/play`}>Spielbereich</Link>
          <Link className="button secondary" to={`/characters/${id}/inventory`}>Beutel</Link>
          <Link className="button secondary" to={`/characters/${id}/notes`}>Notizbuch</Link>
        </div>
      </div>

      <div className="level-controls">
        <label>
          Stufe
          <select value={level} onChange={(e) => onLevelChange(Number(e.target.value))}>
            {Array.from({ length: character.maxLevel }, (_, i) => i + 1).map((lvl) => (
              <option key={lvl} value={lvl}>{lvl}</option>
            ))}
          </select>
        </label>
        <button className="button" onClick={() => onDownload("pdf")}>PDF herunterladen</button>
        <button className="button secondary" onClick={() => onDownload("json")}>JSON herunterladen</button>
      </div>
      {downloadError && <p className="error">{downloadError}</p>}

      <div className="stat-grid">
        <div><strong>Übungsbonus</strong><br />+{snapshot.proficiencyBonus}</div>
        <div><strong>Trefferpunkte</strong><br />{snapshot.hitPoints}</div>
        <div><strong>Stärke</strong><br />{character.strength}</div>
        <div><strong>Geschicklichkeit</strong><br />{character.dexterity}</div>
        <div><strong>Konstitution</strong><br />{character.constitution}</div>
        <div><strong>Intelligenz</strong><br />{character.intelligence}</div>
        <div><strong>Weisheit</strong><br />{character.wisdom}</div>
        <div><strong>Charisma</strong><br />{character.charisma}</div>
      </div>

      <h2>Fähigkeiten & Merkmale (bis Stufe {level})</h2>
      <ul>
        {snapshot.features.map((f, i) => (
          <li key={i}>{f}</li>
        ))}
      </ul>

      {snapshot.knownSpellSlugs.length > 0 && (
        <>
          <h2>Bekannte Zaubersprüche</h2>
          <ul>
            {snapshot.knownSpellSlugs.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </>
      )}

      {character.backstory && (
        <>
          <h2>Hintergrundgeschichte</h2>
          <p>{character.backstory}</p>
        </>
      )}
    </div>
  );
}
