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
  // `problem` ist gesetzt, wenn ein Backend da ist, aber nicht funktioniert -
  // dann laeuft die App zwar weiter, meldet den Defekt aber sichtbar.
  let state = { available: false, username: null, problem: null };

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
  //
  // Wichtig ist die Unterscheidung zwischen "hier laeuft absichtlich kein
  // Server" und "der Server ist da, tut aber nicht das Richtige". Frueher fiel
  // beides in denselben catch-Zweig: jeder Fehler schaltete die Anmeldung
  // stillschweigend ab. Auf einem Hosting-Paket mit kaputtem PHP sah man
  // deshalb einfach nie einen Anmeldebildschirm - ohne jeden Hinweis, woran
  // es liegt. Ein echter Defekt wird jetzt gemeldet statt versteckt.
  async function init() {
    if (location.protocol === "file:") return state;

    let res;
    try {
      res = await fetch(API + "me.php", { credentials: "same-origin", cache: "no-store" });
    } catch {
      // Gar keine Antwort: offline oder reiner Statik-Server -> lokaler Betrieb.
      state = { available: false, username: null, problem: null };
      return state;
    }

    // 404: Die Endpunkte wurden bewusst nicht mit hochgeladen -> lokaler Betrieb.
    if (res.status === 404) {
      state = { available: false, username: null, problem: null };
      return state;
    }

    const text = await res.text();
    let data = null;
    try { data = JSON.parse(text); } catch { data = null; }

    if (data && data.ok === true) {
      state = { available: true, username: data.username || null, problem: null };
      return state;
    }

    state = { available: false, username: null, problem: describeProblem(res, text) };
    return state;
  }

  // Aus einer unbrauchbaren Antwort eine Diagnose machen, die dem Betreiber
  // wirklich weiterhilft - statt nur "hat nicht geklappt".
  function describeProblem(res, text) {
    const head = (text || "").trim().slice(0, 200);
    if (/^<\?php/i.test(head) || /^<\?/.test(head)) {
      return {
        title: "PHP wird nicht ausgeführt",
        detail: "Der Server liefert den Quelltext von api/me.php aus, statt ihn auszuführen. "
          + "Im STRATO-Kundenlogin unter „Paket verwalten → PHP-Version“ mindestens PHP 8 einstellen. "
          + "Steht in der .htaccess eine AddType-/AddHandler-Zeile für PHP, muss sie entfernt werden.",
      };
    }
    if (res.status >= 500) {
      return {
        title: `Serverfehler (${res.status})`,
        detail: "api/me.php bricht ab. Häufigste Ursache: der Ordner api/data/ ist für den Webserver "
          + "nicht beschreibbar (Rechte auf 755 bzw. 775 setzen) oder die PHP-Version ist älter als 8.",
      };
    }
    if (res.status === 403) {
      return {
        title: "Zugriff verweigert (403)",
        detail: "Der Webserver blockiert api/me.php. Bitte prüfen, ob die .htaccess im Ordner api/ "
          + "(nicht api/data/) versehentlich alles sperrt.",
      };
    }
    return {
      title: `Unerwartete Antwort (${res.status})`,
      detail: "api/me.php hat kein JSON geliefert. Ersten Teil der Antwort zur Fehlersuche: "
        + (head || "(leer)"),
    };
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

  // Passwort aendern. Das aktuelle Passwort ist Pflicht - eine offene Sitzung
  // allein soll nicht genuegen, um jemanden aus seinem Konto auszusperren.
  async function changePassword(currentPassword, newPassword) {
    await call("account.php", { action: "password", currentPassword, newPassword });
    return state;
  }

  // Benutzername aendern. Der Server zieht die Charakterdatei mit um.
  async function changeUsername(currentPassword, newUsername) {
    const data = await call("account.php", { action: "username", currentPassword, newUsername });
    state = { available: true, username: data.username };
    return state;
  }

  return {
    init, register, login, logout, changePassword, changeUsername,
    get state() { return state; },
    isRequired: () => state.available,
    isLoggedIn: () => !!state.username,
    // Defekt am Backend, falls einer erkannt wurde (sonst null).
    getProblem: () => state.problem,
  };
})();
