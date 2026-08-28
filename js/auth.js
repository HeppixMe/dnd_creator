// Anmeldung mit Benutzername + Passwort.
//
// Bewusst minimal: der Server kennt ausschliesslich Benutzername und
// Passwort-Hash. Alle Charakterdaten bleiben wie bisher im localStorage
// dieses Browsers - die Anmeldung synchronisiert nichts und laedt nichts hoch.
//
// Die Anmeldung ist nur aktiv, wenn das PHP-Backend unter ./api/ auch
// wirklich antwortet. Oeffnet jemand die Dateien direkt per file:// oder legt
// sie auf einen reinen Statik-Server, laeuft die App unveraendert ohne
// Anmeldung weiter - genau wie vor diesem Feature.
window.DND_AUTH = (function () {
  const API = "api/";
  let state = { available: false, username: null };

  async function call(endpoint, body) {
    const res = await fetch(API + endpoint, {
      method: body === undefined ? "GET" : "POST",
      headers: body === undefined ? {} : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: "same-origin",
      cache: "no-store",
    });
    let data = null;
    try { data = await res.json(); } catch { data = null; }
    if (!res.ok || !data || data.ok !== true) {
      const msg = (data && data.error) || `Serverfehler (${res.status}).`;
      throw new Error(msg);
    }
    return data;
  }

  // Einmal beim Start: Gibt es ein Backend, und ist schon jemand angemeldet?
  async function init() {
    if (location.protocol === "file:") return state;
    try {
      const data = await call("me.php");
      state = { available: true, username: data.username || null };
    } catch {
      // Kein PHP hinter der Seite (oder offline) - lokaler Betrieb.
      state = { available: false, username: null };
    }
    return state;
  }

  async function register(username, password) {
    const data = await call("register.php", { username, password });
    state = { available: true, username: data.username };
    return state;
  }

  async function login(username, password) {
    const data = await call("login.php", { username, password });
    state = { available: true, username: data.username };
    return state;
  }

  async function logout() {
    await call("logout.php", {});
    state = { available: true, username: null };
    return state;
  }

  return {
    init, register, login, logout,
    get state() { return state; },
    isRequired: () => state.available,
    isLoggedIn: () => !!state.username,
  };
})();
