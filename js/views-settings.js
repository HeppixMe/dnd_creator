// Einstellungen: Theme-Auswahl, Ton stumm, Gesamt-Export/Import (Backup).
(function () {
  const STORE = window.DND_STORE;
  const THEMES = [
    { key: "dunkel-rot", label: "Dunkel-Rot", color: "#c0392b" },
    { key: "hell", label: "Hell", color: "#a8301f" },
    { key: "wald", label: "Wald-Grün", color: "#3c8a5c" },
    { key: "arkan", label: "Arkan-Blau", color: "#5865c9" },
  ];

  window.DND_VIEWS.settings = {
    render(_p, root) {
      function paint() {
        const current = STORE.getTheme();
        root.innerHTML = `
          <div class="page">
            <h1>Einstellungen</h1>
            <h2>Farbschema</h2>
            <div class="theme-grid">
              ${THEMES.map((t) => `
                <button class="theme-option ${current === t.key ? "active" : ""}" data-theme="${t.key}">
                  <span class="theme-swatch" style="background:${t.color}"></span> ${t.label}
                </button>`).join("")}
            </div>
            <h2>Ton</h2>
            <label class="checkbox-row"><input type="checkbox" id="mute-dice" ${STORE.isDiceSoundMuted() ? "checked" : ""}/> Würfel-Sound stummschalten</label>
            <h2>Datensicherung</h2>
            <p class="hint">Alle Daten liegen ausschließlich in diesem Browser (localStorage). Für Backups oder einen Geräte-Wechsel: hier exportieren/importieren.</p>
            <div class="cta-row">
              <button class="button secondary" id="export-all">Alles exportieren</button>
              <label class="button secondary" style="cursor:pointer">Importieren <input type="file" id="import-file" accept="application/json" style="display:none"/></label>
            </div>
            <p id="import-status" class="hint"></p>
          </div>`;

        root.querySelectorAll("[data-theme]").forEach((btn) => btn.addEventListener("click", () => {
          STORE.setTheme(btn.dataset.theme);
          document.documentElement.setAttribute("data-theme", btn.dataset.theme);
          paint();
        }));
        root.querySelector("#mute-dice").addEventListener("change", (e) => STORE.setDiceSoundMuted(e.target.checked));
        root.querySelector("#export-all").addEventListener("click", () => window.DND_LIB.downloadJson("dnd-creator-backup.json", STORE.exportAll()));
        root.querySelector("#import-file").addEventListener("change", (e) => {
          const file = e.target.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            try {
              const count = STORE.importAll(JSON.parse(reader.result));
              root.querySelector("#import-status").textContent = `${count} Einträge importiert. Seite neu laden, um sie zu sehen.`;
            } catch {
              root.querySelector("#import-status").textContent = "Import fehlgeschlagen: ungültige Datei.";
            }
          };
          reader.readAsText(file);
        });
      }
      paint();
    },
  };
})();
