import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "../api/client";
import type { Background, ClassEntry, Race, Subclass } from "../types/api";

interface SharedCharacter {
  name: string;
  class: ClassEntry;
  subclass?: Subclass | null;
  race: Race;
  background: Background;
  strength: number;
  dexterity: number;
  constitution: number;
  intelligence: number;
  wisdom: number;
  charisma: number;
  appearance?: string | null;
  backstory?: string | null;
  avatarDataUrl?: string | null;
  lastViewedLevel: number;
  snapshot: {
    level: number;
    proficiencyBonus: number;
    hitPoints: number;
    features: string[];
    knownSpellSlugs: string[];
  };
}

export function SharedCharacterView() {
  const { token } = useParams();
  const { data, isLoading, error } = useQuery({
    queryKey: ["shared", token],
    queryFn: () => apiFetch<SharedCharacter>(`/shared/${token}`),
    enabled: Boolean(token),
    retry: false,
  });

  if (isLoading) return <div className="page-loading">Lädt...</div>;
  if (error || !data) {
    return (
      <div className="page">
        <h1>Link ungültig</h1>
        <p className="error">Dieser Freigabe-Link ist ungültig oder wurde widerrufen.</p>
      </div>
    );
  }

  return (
    <div className="page">
      <p className="hint">Schreibgeschützte Ansicht über einen geteilten Link.</p>
      <div className="detail-header">
        <div className="character-heading">
          {data.avatarDataUrl ? (
            <img className="character-avatar" src={data.avatarDataUrl} alt="" />
          ) : (
            <div className="character-avatar placeholder" aria-hidden="true">🎭</div>
          )}
          <div>
            <h1>{data.name}</h1>
            <p>
              {data.race.name} · {data.class.name}
              {data.subclass ? ` (${data.subclass.name})` : ""} · {data.background.name} · Stufe {data.snapshot.level}
            </p>
          </div>
        </div>
      </div>

      <div className="stat-grid">
        <div><strong>Übungsbonus</strong><br />+{data.snapshot.proficiencyBonus}</div>
        <div><strong>Trefferpunkte</strong><br />{data.snapshot.hitPoints}</div>
        <div><strong>Stärke</strong><br />{data.strength}</div>
        <div><strong>Geschicklichkeit</strong><br />{data.dexterity}</div>
        <div><strong>Konstitution</strong><br />{data.constitution}</div>
        <div><strong>Intelligenz</strong><br />{data.intelligence}</div>
        <div><strong>Weisheit</strong><br />{data.wisdom}</div>
        <div><strong>Charisma</strong><br />{data.charisma}</div>
      </div>

      <h2>Fähigkeiten & Merkmale</h2>
      <ul>
        {data.snapshot.features.map((f, i) => (
          <li key={i}>{f}</li>
        ))}
      </ul>

      {data.snapshot.knownSpellSlugs.length > 0 && (
        <>
          <h2>Bekannte Zaubersprüche</h2>
          <ul>
            {data.snapshot.knownSpellSlugs.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </>
      )}

      {data.backstory && (
        <>
          <h2>Hintergrundgeschichte</h2>
          <p>{data.backstory}</p>
        </>
      )}
    </div>
  );
}
