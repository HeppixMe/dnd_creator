// Einstellungen: Würfel-Ton und Datensicherung. Ein Farbschema-Wähler gibt es
// bewusst nicht mehr – die App hat ein festes Waldelfen-Design.
(function () {
  const STORE = window.DND_STORE;

  window.DND_VIEWS.settings = {
    render(_p, root) {
      function paint() {
        root.innerHTML = `
          <div class="page">
            <h1 class="ornate">Einstellungen</h1>
            <div class="vine-divider" aria-hidden="true"></div>
            <h2>Ton</h2>
            <label class="checkbox-row"><input type="checkbox" id="mute-dice" ${STORE.isDiceSoundMuted() ? "checked" : ""}/> Würfel-Sound stummschalten</label>
            <h2>Datensicherung</h2>
            <p class="hint">Alle Daten liegen ausschließlich in diesem Browser (localStorage). Für Backups oder einen Geräte-Wechsel: hier exportieren und drüben importieren.</p>
            <div class="cta-row">
              <button class="button secondary" id="export-all">Alles exportieren</button>
              <label class="button secondary file-label">Importieren
                <input type="file" id="import-file" accept="application/json" hidden/></label>
            </div>
            <p id="import-status" class="hint" role="status"></p>
          </div>`;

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
