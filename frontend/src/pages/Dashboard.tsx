import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "../api/client";
import type { Campaign, Character } from "../types/api";

export function Dashboard() {
  const { data: characters, isLoading } = useQuery({
    queryKey: ["characters"],
    queryFn: () => apiFetch<Character[]>("/characters"),
  });
  const { data: campaigns } = useQuery({ queryKey: ["campaigns"], queryFn: () => apiFetch<Campaign[]>("/campaigns") });
  const [campaignFilter, setCampaignFilter] = useState("");
  const [tagFilter, setTagFilter] = useState("");

  const campaignById = new Map((campaigns ?? []).map((c) => [c.id, c]));
  const allTags = useMemo(
    () => Array.from(new Set((characters ?? []).flatMap((c) => c.tags))).sort(),
    [characters]
  );

  const filtered = (characters ?? []).filter((c) => {
    if (campaignFilter && c.campaignId !== campaignFilter) return false;
    if (tagFilter && !c.tags.includes(tagFilter)) return false;
    return true;
  });

  const maxLevelReached = characters && characters.length > 0 ? Math.max(...characters.map((c) => c.lastViewedLevel)) : 0;

  return (
    <div className="page">
      <h1>Meine Charaktere</h1>

      {characters && characters.length > 0 && (
        <div className="stat-grid">
          <div><strong>Charaktere</strong><br />{characters.length}</div>
          <div><strong>Kampagnen</strong><br />{campaigns?.length ?? 0}</div>
          <div><strong>Höchste angesehene Stufe</strong><br />{maxLevelReached}</div>
          <div><strong>Vergebene Tags</strong><br />{allTags.length}</div>
        </div>
      )}

      {isLoading && <p>Lädt...</p>}
      {characters?.length === 0 && (
        <p>
          Noch keine Charaktere. <Link to="/quick-create">Jetzt einen erstellen</Link>.
        </p>
      )}

      {(campaigns?.length ?? 0) > 0 || allTags.length > 0 ? (
        <div className="compendium-controls">
          {campaigns && campaigns.length > 0 && (
            <select value={campaignFilter} onChange={(e) => setCampaignFilter(e.target.value)}>
              <option value="">Alle Kampagnen</option>
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          )}
          {allTags.length > 0 && (
            <select value={tagFilter} onChange={(e) => setTagFilter(e.target.value)}>
              <option value="">Alle Tags</option>
              {allTags.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          )}
        </div>
      ) : null}

      <div className="card-grid">
        {filtered.map((c) => (
          <Link key={c.id} to={`/characters/${c.id}`} className="card character-card">
            <div className="character-heading">
              {c.avatarDataUrl ? (
                <img className="character-avatar small" src={c.avatarDataUrl} alt="" />
              ) : (
                <div className="character-avatar small placeholder" aria-hidden="true">🎭</div>
              )}
              <div>
                <h3>{c.name}</h3>
                <p>{c.race.name} · {c.class.name}{c.subclass ? ` (${c.subclass.name})` : ""}</p>
              </div>
            </div>
            <p className="hint">Zuletzt angesehen: Stufe {c.lastViewedLevel}</p>
            {c.campaignId && campaignById.get(c.campaignId) && (
              <p className="hint">Kampagne: {campaignById.get(c.campaignId)!.name}</p>
            )}
            {c.tags.length > 0 && (
              <div className="tag-row">
                {c.tags.map((t) => <span key={t} className="badge">{t}</span>)}
              </div>
            )}
          </Link>
        ))}
      </div>
    </div>
  );
}
