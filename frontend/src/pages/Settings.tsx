import { THEMES, useTheme } from "../context/ThemeContext";

export function Settings() {
  const { theme, setTheme } = useTheme();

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
    </div>
  );
}
