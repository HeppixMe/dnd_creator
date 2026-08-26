import { useRef, useState } from "react";
import { THEMES, useTheme } from "../context/ThemeContext";
import { apiFetch, downloadFile, ApiError } from "../api/client";

export function Settings() {
  const { theme, setTheme } = useTheme();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const exportBackup = async () => {
    setBackupError(null);
    setBackupMessage(null);
    setBusy(true);
    try {
      await downloadFile("/account/export", "dnd-creator-backup.json");
    } catch (err) {
      setBackupError(err instanceof ApiError ? err.message : "Export fehlgeschlagen.");
    } finally {
      setBusy(false);
    }
  };

  const importBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBackupError(null);
    setBackupMessage(null);
    setBusy(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const result = await apiFetch<{ importedCharacters: number; importedCampaigns: number }>("/account/import", {
        method: "POST",
        body: { characters: parsed.characters ?? [], campaigns: parsed.campaigns ?? [] },
      });
      setBackupMessage(`Importiert: ${result.importedCharacters} Charaktere, ${result.importedCampaigns} Kampagnen.`);
    } catch (err) {
      setBackupError(err instanceof ApiError ? err.message : "Import fehlgeschlagen (ungültige Datei?).");
    } finally {
      setBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="page narrow">
      <h1>Einstellungen</h1>
      <h2>Farbschema</h2>
      <p className="hint">Die Auswahl wird in diesem Browser gespeichert.</p>
      <div className="theme-grid">
        {THEMES.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`theme-option${theme === t.id ? " active" : ""}`}
            onClick={() => setTheme(t.id)}
            aria-pressed={theme === t.id}
          >
            <span className="theme-swatch" style={{ background: t.swatch }} />
            {t.label}
          </button>
        ))}
      </div>

      <h2>Konto-Backup</h2>
      <p className="hint">
        Exportiert alle deine Charaktere und Kampagnen als JSON-Datei, oder importiert eine
        zuvor exportierte Datei (erzeugt neue Kopien, überschreibt nichts Bestehendes).
      </p>
      {backupError && <p className="error">{backupError}</p>}
      {backupMessage && <p className="hint">{backupMessage}</p>}
      <div className="cta-row">
        <button className="button secondary" onClick={exportBackup} disabled={busy}>Backup exportieren</button>
        <label className="button secondary" style={{ cursor: "pointer" }}>
          Backup importieren
          <input ref={fileInputRef} type="file" accept="application/json" onChange={importBackup} hidden disabled={busy} />
        </label>
      </div>
    </div>
  );
}
