// Anmeldebildschirm. Wird nur gezeigt, wenn ein Backend erreichbar ist und
// noch niemand angemeldet ist - siehe js/auth.js.
(function () {
  const { escapeHtml } = window.DND_LIB;

  function render(root, onDone) {
    let mode = "login";   // "login" | "register"
    let busy = false;
    let error = "";

    function paint() {
      const isLogin = mode === "login";
      root.innerHTML = `
        <div class="page auth-page">
          <div class="card auth-card">
            <h1 class="ornate">${isLogin ? "Anmelden" : "Konto anlegen"}</h1>
            <p class="hint">
              Es werden ausschließlich Benutzername und Passwort gespeichert –
              keine E-Mail-Adresse. Deine Charaktere bleiben in diesem Browser
              und werden nicht auf den Server übertragen.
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
                <input id="auth-pass" name="password" type="password" required minlength="8"
                       autocomplete="${isLogin ? "current-password" : "new-password"}"
                       placeholder="mindestens 8 Zeichen"/>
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
        paint();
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
