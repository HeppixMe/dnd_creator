const STORAGE_KEY = "dnd-creator:showHomebrew";

export function getShowHomebrewDefault(): boolean {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === null ? true : stored === "true";
  } catch {
    return true;
  }
}

export function HomebrewToggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="checkbox-row homebrew-toggle">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => {
          onChange(e.target.checked);
          try {
            localStorage.setItem(STORAGE_KEY, String(e.target.checked));
          } catch {
            // ignore storage failures (e.g. private browsing)
          }
        }}
      />
      Homebrew-Inhalte anzeigen
    </label>
  );
}
