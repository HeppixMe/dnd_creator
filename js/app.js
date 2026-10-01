// Hash-Router + Navigation. Keine Frameworks - jede Route rendert ihr HTML
// direkt in #app. Views registrieren sich über window.DND_VIEWS[name] =
// { render(params, root) }.
(function () {
  const root = document.getElementById("app");
  const navLinks = document.getElementById("nav-links");

  const ROUTES = [
    { pattern: /^$/, view: "dashboard" },
    { pattern: /^compendium$/, view: "compendiumHome" },
    { pattern: /^compendium\/favoriten$/, view: "compendiumFavorites" },
    { pattern: /^compendium\/(races|classes|backgrounds|spells|items|monsters|feats)$/, view: "compendiumList" },
    { pattern: /^compendium\/(races|classes|backgrounds|spells|items|monsters|feats)\/([^/]+)$/, view: "compendiumDetail" },
    { pattern: /^compendium\/classes\/([^/]+)\/([^/]+)$/, view: "compendiumSubclassDetail" },
    { pattern: /^compendium\/races\/([^/]+)\/([^/]+)$/, view: "compendiumSubraceDetail" },
    { pattern: /^characters\/new$/, view: "characterWizard" },
    { pattern: /^characters\/([^/]+)$/, view: "characterDetail" },
    { pattern: /^characters\/([^/]+)\/edit$/, view: "characterWizard" },
    { pattern: /^characters\/([^/]+)\/play$/, view: "playScreen" },
    { pattern: /^characters\/([^/]+)\/inventory$/, view: "inventory" },
    { pattern: /^characters\/([^/]+)\/notebook$/, view: "notebook" },
    { pattern: /^characters\/([^/]+)\/timeline$/, view: "timeline" },
    { pattern: /^party$/, view: "party" },
    { pattern: /^settings$/, view: "settings" },
  ];

  function currentHash() {
    return (location.hash || "#/").slice(2);
  }

  // Einmaliger, dauerhaft sichtbarer Hinweis, wenn unter ./api zwar etwas
  // antwortet, aber nicht das Erwartete. Ohne das laeuft die Seite einfach
  // ohne Anmeldung weiter und der Betreiber hat keinerlei Anhaltspunkt.
  function showBackendProblem() {
    const problem = window.DND_AUTH && window.DND_AUTH.getProblem && window.DND_AUTH.getProblem();
    const existing = document.getElementById("backend-problem");
    if (!problem) { if (existing) existing.remove(); return; }
    if (existing) return;
    const bar = document.createElement("div");
    bar.id = "backend-problem";
    bar.className = "backend-problem";
    bar.setAttribute("role", "alert");
    bar.innerHTML = `<strong>Anmeldung nicht verfügbar: ${window.DND_LIB.escapeHtml(problem.title)}</strong>
      <span>${window.DND_LIB.escapeHtml(problem.detail)}</span>
      <span class="hint">Die App funktioniert weiter – deine Charaktere liegen in diesem Browser.</span>`;
    document.body.prepend(bar);
  }

  function route() {
    // Anmeldeschranke: nur wirksam, wenn ein Backend erreichbar ist (siehe
    // js/auth.js). Ohne Backend - file://, reiner Statik-Server, offline -
    // laeuft die App wie bisher ohne Konto.
    if (window.DND_AUTH && window.DND_AUTH.isRequired() && !window.DND_AUTH.isLoggedIn()) {
      document.body.classList.remove("full-bleed", "immersive");
      document.body.classList.add("signed-out");
      root.innerHTML = "";
      window.DND_VIEWS.authScreen.render(root, async () => {
        renderNav();
        route();
        // Direkt nach dem Anmelden den Bestand des Kontos holen. Erst danach
        // neu zeichnen, sonst sieht man kurz die (leere) lokale Liste.
        await startSync();
        route();
      });
      return;
    }
    document.body.classList.remove("signed-out");
    // Backend vorhanden, aber defekt: die App bleibt benutzbar (die Daten
    // liegen ohnehin lokal), der Grund steht aber sichtbar oben - sonst
    // wundert man sich nur, warum keine Anmeldung erscheint.
    showBackendProblem();

    const hash = currentHash();
    // Views haben keinen Unmount-Hook - Layoutklassen, die eine Ansicht auf
    // dem <body> setzt (Vollbreite, versteckte Topbar), müssen deshalb hier
    // vor jedem Rendern zurückgesetzt werden. Sonst bliebe die Topbar nach
    // dem Verlassen des Spielen-Tabs dauerhaft ausgeblendet.
    document.body.classList.remove("full-bleed", "immersive");
    for (const r of ROUTES) {
      const m = hash.match(r.pattern);
      if (m) {
        const view = window.DND_VIEWS[r.view];
        root.innerHTML = "";
        if (!view) {
          root.innerHTML = `<p class="error">View "${r.view}" ist nicht geladen.</p>`;
          return;
        }
        // Promise.resolve() drumherum, weil manche Ansichten async sind
        // (der Bogen wird mit pdf.js gerendert). Ein try/catch allein faengt
        // nur den synchronen Teil - scheitert der asynchrone, bliebe eine
        // halb aufgebaute Seite ohne jede Meldung stehen.
        const zeigeFehler = (err) => {
          console.error(err);
          root.innerHTML = `<p class="error">Fehler beim Anzeigen der Seite: ${window.DND_LIB.escapeHtml(String(err.message || err))}</p>`;
        };
        try {
          Promise.resolve(view.render(m.slice(1), root)).catch(zeigeFehler);
        } catch (err) {
          zeigeFehler(err);
        }
        highlightNav(hash);
        window.scrollTo(0, 0);
        return;
      }
    }
    root.innerHTML = `<div class="page"><h1>Seite nicht gefunden</h1><p><a href="#/">Zurück zur Startseite</a></p></div>`;
  }

  function highlightNav(hash) {
    const top = "/" + hash.split("/")[0];
    navLinks.querySelectorAll("a").forEach((a) => {
      a.classList.toggle("active", a.getAttribute("href") === `#${top}` || (top === "/" && a.getAttribute("href") === "#/"));
    });
  }

  // Die Navigation zeigt den angemeldeten Benutzer nur, wenn ueberhaupt ein
  // Backend vorhanden ist - sonst gaebe es einen Abmelden-Knopf ohne Konto.
  function renderNav() {
    const auth = window.DND_AUTH;
    const account = auth && auth.isRequired() && auth.isLoggedIn()
      ? `<span class="nav-user" title="Angemeldet">${window.DND_LIB.escapeHtml(auth.state.username)}</span>
         <button type="button" class="linklike nav-logout" id="nav-logout">Abmelden</button>`
      : "";
    navLinks.innerHTML = `
      <a href="#/">Dashboard</a>
      <a href="#/compendium">Nachschlagen</a>
      <a href="#/settings">Einstellungen</a>
      ${account}
    `;
    const logout = navLinks.querySelector("#nav-logout");
    if (logout) logout.addEventListener("click", async () => {
      // Erst sichern, dann abmelden: sonst blieben die letzten Aenderungen
      // nur auf diesem Geraet liegen - und das Geraet wird gleich geleert.
      let saved = true;
      if (window.DND_SYNC) saved = await window.DND_SYNC.beforeLogout();
      if (!saved && !confirm("Der letzte Stand konnte nicht mit dem Konto abgeglichen werden. Trotzdem abmelden? Die Charaktere bleiben dann auf diesem Gerät gespeichert.")) return;
      try { await window.DND_AUTH.logout(); } catch { /* Sitzung ist so oder so vorbei */ }
      renderNav();
      route();
    });
    highlightNav(currentHash());
  }

  // Der Abgleich laeuft nur, wenn ueberhaupt ein Konto im Spiel ist. Ohne
  // Backend (file://, reiner Statik-Server) bleibt alles wie zuvor rein lokal.
  async function startSync() {
    const auth = window.DND_AUTH;
    if (!window.DND_SYNC || !auth || !auth.isRequired() || !auth.isLoggedIn()) return false;
    return window.DND_SYNC.start(auth.state.username);
  }

  window.addEventListener("hashchange", route);
  window.addEventListener("DOMContentLoaded", async () => {
    if (window.DND_AUTH) await window.DND_AUTH.init();
    // Die Inhalte auf die eingestellte Sprache bringen, bevor zum ersten Mal
    // gezeichnet wird. js/i18n.js laedt vor den Daten, kann also nicht selbst
    // schon umstellen - hier sind alle Overlay-Dateien durch. Auf Englisch
    // werden die Tabellen erst nachgeladen, deshalb das Warten.
    if (window.DND_I18N) {
      if (window.DND_I18N.bereit) await window.DND_I18N.bereit();
      window.DND_I18N.wendeDatenAn();
    }
    renderNav();
    route();
    // Nach dem ersten Zeichnen: sonst wartet die Seite auf das Netz, bevor
    // ueberhaupt etwas zu sehen ist. Kommen Charaktere vom Server dazu, wird
    // die aktuelle Ansicht danach neu gezeichnet.
    if (await startSync()) route();
  });

  // renderNav mit heraus: aendert man den Benutzernamen, muss die Kopfleiste
  // ihn neu zeichnen (js/views-settings.js).
  // Sprachwechsel: Kopfleiste und Ansicht neu zeichnen. Die Inhalte hat
  // js/i18n.js zu diesem Zeitpunkt schon umgestellt.
  if (window.DND_I18N) window.DND_I18N.beiWechsel(() => { renderNav(); route(); });

  window.DND_NAV = { navigate: (hash) => { location.hash = hash; }, route, renderNav };
})();
