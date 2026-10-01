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

  // Konto aendern: Benutzername oder Passwort. Nur sichtbar, wenn es
  // ueberhaupt ein Konto gibt - ohne Backend laeuft alles rein lokal, da
  // waere ein Passwortfeld sinnlos.
  function accountSection() {
    const auth = window.DND_AUTH;
    if (!auth || !auth.isRequired() || !auth.isLoggedIn()) return "";
    const esc = window.DND_LIB.escapeHtml;
    return `<h2>Konto</h2>
      <p class="hint">Angemeldet als <strong>${esc(auth.state.username)}</strong>.
        Für beide Änderungen brauchst du dein aktuelles Passwort – eine offene
        Sitzung allein genügt nicht.</p>
      <div class="account-forms">
        <form class="account-form" id="form-password">
          <h3>Passwort ändern</h3>
          <label>Aktuelles Passwort
            <input type="password" id="pw-current" autocomplete="current-password" required/></label>
          <label>Neues Passwort <span class="hint">mindestens 8 Zeichen</span>
            <input type="password" id="pw-new" autocomplete="new-password" minlength="8" required/></label>
          <label>Neues Passwort wiederholen
            <input type="password" id="pw-repeat" autocomplete="new-password" minlength="8" required/></label>
          <div class="cta-row"><button class="button" type="submit">Passwort ändern</button></div>
          <p class="account-msg" id="pw-msg" role="status"></p>
        </form>

        <form class="account-form" id="form-username">
          <h3>Benutzernamen ändern</h3>
          <label>Aktuelles Passwort
            <input type="password" id="un-current" autocomplete="current-password" required/></label>
          <label>Neuer Benutzername <span class="hint">3–32 Zeichen, keine E-Mail-Adresse</span>
            <input type="text" id="un-new" autocomplete="username" value="${esc(auth.state.username)}" required/></label>
          <div class="cta-row"><button class="button" type="submit">Benutzernamen ändern</button></div>
          <p class="account-msg" id="un-msg" role="status"></p>
        </form>
      </div>`;
  }

  // Beide Formulare verdrahten. Erfolg und Fehler stehen jeweils direkt am
  // Formular - eine Meldung ganz oben auf der Seite uebersieht man leicht.
  function wireAccount(root, paint) {
    const auth = window.DND_AUTH;
    const pwForm = root.querySelector("#form-password");
    if (pwForm) pwForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const msg = root.querySelector("#pw-msg");
      const aktuell = root.querySelector("#pw-current").value;
      const neu = root.querySelector("#pw-new").value;
      const wdh = root.querySelector("#pw-repeat").value;
      if (neu !== wdh) { msg.className = "account-msg error"; msg.textContent = "Die beiden neuen Passwörter stimmen nicht überein."; return; }
      msg.className = "account-msg hint"; msg.textContent = "Wird geändert …";
      try {
        await auth.changePassword(aktuell, neu);
        msg.className = "account-msg ok"; msg.textContent = "Passwort geändert.";
        pwForm.reset();
      } catch (err) {
        msg.className = "account-msg error"; msg.textContent = String(err.message || err);
      }
    });

    const unForm = root.querySelector("#form-username");
    if (unForm) unForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const msg = root.querySelector("#un-msg");
      const aktuell = root.querySelector("#un-current").value;
      const neu = root.querySelector("#un-new").value.trim();
      if (neu === auth.state.username) { msg.className = "account-msg error"; msg.textContent = "Das ist schon dein Benutzername."; return; }
      msg.className = "account-msg hint"; msg.textContent = "Wird geändert …";
      try {
        const nachher = await auth.changeUsername(aktuell, neu);
        // Der Abgleich merkt sich, WEM der lokale Bestand gehoert. Nach einer
        // Umbenennung ist das dieselbe Person unter neuem Namen - ohne diesen
        // Hinweis haelt der naechste Start den Bestand fuer den eines fremden
        // Kontos und leert ihn.
        if (window.DND_SYNC) window.DND_SYNC.renameOwner(nachher.username || neu);
        // Der Name steht auch in der Kopfleiste und im Geraete-Abschnitt.
        if (window.DND_NAV) window.DND_NAV.renderNav();
        paint();
        const neuMsg = root.querySelector("#un-msg");
        if (neuMsg) { neuMsg.className = "account-msg ok"; neuMsg.textContent = "Benutzername geändert. Deine Charaktere sind mitgewandert."; }
      } catch (err) {
        msg.className = "account-msg error"; msg.textContent = String(err.message || err);
      }
    });
  }

  // Sprache. Sie gehoert zum Geraet, nicht zum Charakter - ein deutscher und
  // ein englischer Spieler sollen denselben Charakter oeffnen koennen. Ohne
  // die Sprachschicht (etwa wenn js/i18n.js fehlt) faellt der Abschnitt weg.
  function spracheSection() {
    const i18n = window.DND_I18N;
    if (!i18n) return "";
    const jetzt = i18n.sprache();
    const knoepfe = i18n.SPRACHEN.map((s) => `
      <label class="radio-row"><input type="radio" name="sprache" value="${s.code}" ${s.code === jetzt ? "checked" : ""}/> ${s.name}</label>`).join("");
    return `<h2>Sprache</h2>
      <div class="sprach-wahl">${knoepfe}</div>
      <p class="hint">Die Sprache gilt für dieses Gerät. Spielinhalte aus dem SRD erscheinen auf Englisch im Originalwortlaut.</p>`;
  }

  function wireSprache(root) {
    const i18n = window.DND_I18N;
    if (!i18n) return;
    for (const el of root.querySelectorAll('input[name="sprache"]')) {
      el.addEventListener("change", () => { if (el.checked) i18n.setze(el.value); });
    }
  }

  window.DND_VIEWS.settings = {
    render(_p, root) {
      function paint() {
        root.innerHTML = `
          <div class="page">
            <h1 class="ornate">Einstellungen</h1>
            <div class="vine-divider" aria-hidden="true"></div>
            ${spracheSection()}
            <h2>Ton</h2>
            <label class="checkbox-row"><input type="checkbox" id="mute-dice" ${STORE.isDiceSoundMuted() ? "checked" : ""}/> Würfel-Sound stummschalten</label>
            ${syncSection()}
            ${accountSection()}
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
        wireAccount(root, paint);
        wireSprache(root);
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
