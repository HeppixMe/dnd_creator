// Anmeldebildschirm. Wird nur gezeigt, wenn ein Backend erreichbar ist und
// noch niemand angemeldet ist - siehe js/auth.js.
(function () {
  const { escapeHtml } = window.DND_LIB;

  // Auge zum Ein-/Ausblenden des Passworts. Inline-SVG statt Emoji, damit es
  // auf jedem System gleich aussieht und die Strichfarbe erbt.
  const EYE_ON = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
      stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M1.8 12S5.4 5.5 12 5.5 22.2 12 22.2 12 18.6 18.5 12 18.5 1.8 12 1.8 12z"/>
      <circle cx="12" cy="12" r="3.2"/></svg>`;
  const EYE_OFF = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
      stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M9.9 5.8A9.6 9.6 0 0 1 12 5.5c6.6 0 10.2 6.5 10.2 6.5a17 17 0 0 1-3.4 4.2"/>
      <path d="M6.4 7.6A17 17 0 0 0 1.8 12S5.4 18.5 12 18.5c1.6 0 3-.4 4.2-.9"/>
      <path d="M10.1 10.2a3.2 3.2 0 0 0 4.3 4.4"/>
      <path d="M3 3l18 18"/></svg>`;

  function render(root, onDone) {
    let mode = "login";   // "login" | "register"
    let busy = false;
    let error = "";
    // Passwort im Klartext zeigen. Bewusst NICHT gespeichert und bei jedem
    // Wechsel zwischen Anmelden/Konto-anlegen zurueckgesetzt - ein sichtbares
    // Passwort soll nie laenger stehen bleiben, als man es gerade braucht.
    let showPass = false;

    function paint() {
      const isLogin = mode === "login";
      root.innerHTML = `
        <div class="page auth-page">
          <div class="card auth-card">
            <h1 class="ornate">${isLogin ? "Anmelden" : "Konto anlegen"}</h1>
            <p class="hint">
              Zum Konto gehören ausschließlich Benutzername und Passwort –
              keine E-Mail-Adresse. Deine Charaktere werden dem Konto zugeordnet
              und stehen dir damit auf jedem Gerät zur Verfügung, auf dem du
              dich anmeldest.
            </p>
            ${error ? `<p class="error" role="alert">${escapeHtml(error)}</p>` : ""}
            <form class="form" id="auth-form" novalidate>
              <label>Benutzername
                <input id="auth-user" name="username" autocomplete="username"
                       inputmode="text" spellcheck="false" required
                       minlength="3" maxlength="32" pattern="[A-Za-z0-9._\\-]+"
                       placeholder="z. B. thorin_eichenschild"/>
              </label>
              <label>Passwort
                <span class="pass-field">
                  <input id="auth-pass" name="password" type="${showPass ? "text" : "password"}"
                         required minlength="8"
                         autocomplete="${isLogin ? "current-password" : "new-password"}"
                         placeholder="mindestens 8 Zeichen"/>
                  <button type="button" class="pass-toggle" id="auth-pass-toggle"
                          aria-pressed="${showPass}"
                          aria-label="${showPass ? "Passwort verbergen" : "Passwort anzeigen"}"
                          title="${showPass ? "Passwort verbergen" : "Passwort anzeigen"}">
                    ${showPass ? EYE_OFF : EYE_ON}
                  </button>
                </span>
              </label>
              <button class="button" type="submit" ${busy ? "disabled" : ""}>
                ${busy ? "Bitte warten…" : (isLogin ? "Anmelden" : "Konto anlegen")}
              </button>
            </form>
            <p class="hint auth-switch">
              ${isLogin ? "Noch kein Konto?" : "Schon ein Konto?"}
              <button type="button" class="linklike" id="auth-switch">
                ${isLogin ? "Konto anlegen" : "Zur Anmeldung"}
              </button>
            </p>
          </div>
        </div>`;

      root.querySelector("#auth-switch").addEventListener("click", () => {
        mode = isLogin ? "register" : "login";
        error = "";
        // Beim Wechsel wieder verbergen: sonst stuende ein eben eingegebenes
        // Passwort im naechsten Formular unerwartet offen da.
        showPass = false;
        paint();
      });

      // Auge: Klartext an/aus. Der Feldtyp laesst sich direkt umschalten -
      // dann bleiben Eingabe, Fokus und Schreibmarke erhalten, statt beim
      // Neuzeichnen des Formulars verloren zu gehen (mitten im Tippen waere
      // genau das aergerlich).
      root.querySelector("#auth-pass-toggle").addEventListener("click", () => {
        const field = root.querySelector("#auth-pass");
        const btn = root.querySelector("#auth-pass-toggle");
        const caret = field.selectionStart;
        showPass = !showPass;
        field.type = showPass ? "text" : "password";
        btn.innerHTML = showPass ? EYE_OFF : EYE_ON;
        btn.setAttribute("aria-pressed", String(showPass));
        const label = showPass ? "Passwort verbergen" : "Passwort anzeigen";
        btn.setAttribute("aria-label", label);
        btn.setAttribute("title", label);
        field.focus();
        // Nach einem Typwechsel steht die Schreibmarke sonst am Anfang.
        try { field.setSelectionRange(caret, caret); } catch { /* manche Browser erlauben das bei type=password nicht */ }
      });

      root.querySelector("#auth-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        if (busy) return;
        const username = root.querySelector("#auth-user").value.trim();
        const password = root.querySelector("#auth-pass").value;
        if (username.includes("@")) {
          error = "Bitte einen Benutzernamen wählen, keine E-Mail-Adresse.";
          paint(); return;
        }
        busy = true; error = ""; paint();
        try {
          if (isLogin) await window.DND_AUTH.login(username, password);
          else await window.DND_AUTH.register(username, password);
          onDone();
        } catch (err) {
          busy = false;
          error = err.message || "Anmeldung fehlgeschlagen.";
          paint();
          root.querySelector("#auth-pass").focus();
        }
      });

      const focusTarget = root.querySelector("#auth-user");
      if (focusTarget && !busy) focusTarget.focus();
    }

    paint();
  }

  window.DND_VIEWS.authScreen = { render };
})();
