import { useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch, downloadFile, ApiError } from "../api/client";
import type { Campaign, Character, SharedCharacterLink } from "../types/api";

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

const MAX_AVATAR_DIMENSION = 256;

function resizeImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Datei konnte nicht gelesen werden."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Bild konnte nicht geladen werden."));
      img.onload = () => {
        const scale = Math.min(1, MAX_AVATAR_DIMENSION / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas nicht verfügbar."));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export function CharacterDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [level, setLevel] = useState(Number(searchParams.get("level")) || 20);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [tagsInput, setTagsInput] = useState<string | null>(null);
  const [shareLink, setShareLink] = useState<SharedCharacterLink | null | undefined>(undefined);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["character-level", id, level],
    queryFn: () => apiFetch<LevelSnapshotResponse>(`/characters/${id}/level/${level}`),
    enabled: Boolean(id),
  });
  const { data: campaigns } = useQuery({ queryKey: ["campaigns"], queryFn: () => apiFetch<Campaign[]>("/campaigns") });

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

  const refreshCharacter = (updated: Character) => {
    queryClient.setQueryData(["character-level", id, level], { character: updated, snapshot });
    queryClient.invalidateQueries({ queryKey: ["characters"] });
  };

  const onClone = async () => {
    setActionError(null);
    try {
      const cloned = await apiFetch<Character>(`/characters/${id}/clone`, { method: "POST" });
      navigate(`/characters/${cloned.id}`);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Duplizieren fehlgeschlagen.");
    }
  };

  const saveOrganize = async (patch: { tags?: string[]; campaignId?: string | null }) => {
    setActionError(null);
    try {
      const updated = await apiFetch<Character>(`/characters/${id}/organize`, { method: "PATCH", body: patch });
      refreshCharacter(updated);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Speichern fehlgeschlagen.");
    }
  };

  const onAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setActionError(null);
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      const updated = await apiFetch<Character>(`/characters/${id}/avatar`, { method: "PATCH", body: { avatarDataUrl: dataUrl } });
      refreshCharacter(updated);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Avatar konnte nicht gespeichert werden.");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const removeAvatar = async () => {
    setActionError(null);
    try {
      const updated = await apiFetch<Character>(`/characters/${id}/avatar`, { method: "PATCH", body: { avatarDataUrl: null } });
      refreshCharacter(updated);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Avatar konnte nicht entfernt werden.");
    }
  };

  const loadShareLink = async () => {
    try {
      const link = await apiFetch<SharedCharacterLink | null>(`/characters/${id}/share`);
      setShareLink(link);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Freigabe-Link konnte nicht geladen werden.");
    }
  };

  const createShareLink = async () => {
    setActionError(null);
    try {
      const link = await apiFetch<SharedCharacterLink>(`/characters/${id}/share`, { method: "POST" });
      setShareLink(link);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Freigabe-Link konnte nicht erstellt werden.");
    }
  };

  const revokeShareLink = async () => {
    setActionError(null);
    try {
      await apiFetch(`/characters/${id}/share`, { method: "DELETE" });
      setShareLink(null);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Widerrufen fehlgeschlagen.");
    }
  };

  return (
    <div className="page">
      <div className="detail-header">
        <div className="character-heading">
          {character.avatarDataUrl ? (
            <img className="character-avatar" src={character.avatarDataUrl} alt="" />
          ) : (
            <div className="character-avatar placeholder" aria-hidden="true">🎭</div>
          )}
          <div>
            <h1>{character.name}</h1>
            <p>
              {character.race.name} · {character.class.name}
              {character.subclass ? ` (${character.subclass.name})` : ""} · {character.background.name}
            </p>
          </div>
        </div>
        <div className="cta-row">
          <Link className="button secondary" to={`/characters/${id}/edit`}>Bearbeiten</Link>
          <Link className="button secondary" to={`/characters/${id}/play`}>Spielbereich</Link>
          <Link className="button secondary" to={`/characters/${id}/inventory`}>Beutel</Link>
          <Link className="button secondary" to={`/characters/${id}/notes`}>Notizbuch</Link>
          <button className="button secondary" onClick={onClone}>Duplizieren</button>
        </div>
      </div>
      {actionError && <p className="error">{actionError}</p>}

      <section className="play-card">
        <h2>Avatar & Organisation</h2>
        <div className="cta-row">
          <label className="button secondary" style={{ cursor: "pointer" }}>
            Bild hochladen
            <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={onAvatarChange} hidden />
          </label>
          {character.avatarDataUrl && (
            <button className="link-button" onClick={removeAvatar}>Avatar entfernen</button>
          )}
        </div>
        <label>
          Tags (kommagetrennt)
          <input
            value={tagsInput ?? character.tags.join(", ")}
            onChange={(e) => setTagsInput(e.target.value)}
            onBlur={() => {
              if (tagsInput === null) return;
              saveOrganize({ tags: tagsInput.split(",").map((t) => t.trim()).filter(Boolean) });
              setTagsInput(null);
            }}
            placeholder="z.B. Hauptgruppe, Level 5"
          />
        </label>
        <label>
          Kampagne
          <select
            value={character.campaignId ?? ""}
            onChange={(e) => saveOrganize({ campaignId: e.target.value || null })}
          >
            <option value="">-- keine --</option>
            {campaigns?.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </label>
      </section>

      <section className="play-card">
        <h2>Freigabe</h2>
        <p className="hint">Erzeugt einen Link, über den jeder (ohne Konto) diesen Charakter lesend ansehen kann.</p>
        {shareLink === undefined && (
          <button className="button secondary" onClick={loadShareLink}>Freigabestatus prüfen</button>
        )}
        {shareLink === null && (
          <button className="button secondary" onClick={createShareLink}>Freigabe-Link erstellen</button>
        )}
        {shareLink && (
          <div className="cta-row">
            <input readOnly value={`${window.location.origin}/shared/${shareLink.token}`} onFocus={(e) => e.target.select()} />
            <button className="link-button" onClick={revokeShareLink}>Widerrufen</button>
          </div>
        )}
      </section>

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
