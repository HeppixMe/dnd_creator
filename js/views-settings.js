// Einstellungen: Würfel-Ton und Datensicherung. Ein Farbschema-Wähler gibt es
// bewusst nicht mehr – die App hat ein festes Waldelfen-Design.
(function () {
  const STORE = window.DND_STORE;

  // Zustand des Konto-Abgleichs in Worten. Ohne Konto (kein Backend, nicht
  // angemeldet) faellt der ganze Abschnitt weg - dort gibt es nichts
  // abzugleichen, und ein toter Knopf waere nur verwirrend.
  function syncSection() {
    const sync = window.DND_SYNC;
    const auth = window.DND_AUTH;
    if (!sync || !auth || !auth.isRequired() || !auth.isLoggedIn()) {
      return `<h2>Geräte</h2>
        <p class="hint">Ohne Anmeldung liegen alle Daten ausschließlich in diesem Browser (localStorage).
        Für einen Geräte-Wechsel: unten exportieren und drüben importieren.</p>`;
    }
    const s = sync.state;
    const when = s.at ? new Date(s.at).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) : "";
    const line = s.status === "ok" ? `<span class="sync-ok">✓ Abgeglichen${when ? " um " + when + " Uhr" : ""}.</span>`
      : s.status === "syncing" ? '<span class="hint">Wird abgeglichen …</span>'
      : s.status === "error" ? `<span class="error">Abgleich fehlgeschlagen: ${window.DND_LIB.escapeHtml(s.error || "")} – deine Charaktere liegen weiterhin auf diesem Gerät.</span>`
      : '<span class="hint">Noch nicht abgeglichen.</span>';
    return `<h2>Geräte</h2>
      <p class="hint">Deine Charaktere gehören zum Konto <strong>${window.DND_LIB.escapeHtml(auth.state.username)}</strong>
        und liegen auch auf dem Server. Meldest du dich auf einem anderen Gerät an, sind sie dort ebenfalls da.
        Änderungen werden automatisch übertragen; bei zwei Geräten gewinnt je Charakter die zuletzt bearbeitete Fassung.</p>
      <p class="sync-status" role="status">${line}</p>
      <div class="cta-row"><button class="button secondary" id="sync-now">Jetzt abgleichen</button></div>`;
  }

  window.DND_VIEWS.settings = {
    render(_p, root) {
      function paint() {
        root.innerHTML = `
          <div class="page">
            <h1 class="ornate">Einstellungen</h1>
            <div class="vine-divider" aria-hidden="true"></div>
            <h2>Ton</h2>
            <label class="checkbox-row"><input type="checkbox" id="mute-dice" ${STORE.isDiceSoundMuted() ? "checked" : ""}/> Würfel-Sound stummschalten</label>
            ${syncSection()}
            <h2>Datensicherung</h2>
            <p class="hint">Ein Export ist unabhängig vom Konto und enthält alles – auch ohne Anmeldung nutzbar, etwa als Sicherungskopie.</p>
            <div class="cta-row">
              <button class="button secondary" id="export-all">Alles exportieren</button>
              <label class="button secondary file-label">Importieren
                <input type="file" id="import-file" accept="application/json" hidden/></label>
            </div>
            <p id="import-status" class="hint" role="status"></p>
          </div>`;

        root.querySelector("#mute-dice").addEventListener("change", (e) => STORE.setDiceSoundMuted(e.target.checked));
        const syncBtn = root.querySelector("#sync-now");
        if (syncBtn) syncBtn.addEventListener("click", async () => {
          syncBtn.disabled = true;
          await window.DND_SYNC.syncNow();
          paint();
        });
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
