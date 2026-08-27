// Hash-Router + Navigation. Keine Frameworks - jede Route rendert ihr HTML
// direkt in #app. Views registrieren sich über window.DND_VIEWS[name] =
// { render(params, root) }.
(function () {
  const root = document.getElementById("app");
  const navLinks = document.getElementById("nav-links");

  const ROUTES = [
    { pattern: /^$/, view: "dashboard" },
    { pattern: /^compendium$/, view: "compendiumHome" },
    { pattern: /^compendium\/(races|classes|backgrounds|spells|items|monsters)$/, view: "compendiumList" },
    { pattern: /^compendium\/(races|classes|backgrounds|spells|items|monsters)\/([^/]+)$/, view: "compendiumDetail" },
    { pattern: /^compendium\/classes\/([^/]+)\/([^/]+)$/, view: "compendiumSubclassDetail" },
    { pattern: /^characters\/new$/, view: "characterWizard" },
    { pattern: /^characters\/([^/]+)$/, view: "characterDetail" },
    { pattern: /^characters\/([^/]+)\/edit$/, view: "characterWizard" },
    { pattern: /^characters\/([^/]+)\/play$/, view: "playScreen" },
    { pattern: /^characters\/([^/]+)\/inventory$/, view: "inventory" },
    { pattern: /^characters\/([^/]+)\/notebook$/, view: "notebook" },
    { pattern: /^party$/, view: "party" },
    { pattern: /^dm$/, view: "dmHome" },
    { pattern: /^dm\/campaigns\/new$/, view: "campaignEditor" },
    { pattern: /^dm\/campaigns\/([^/]+)$/, view: "campaignEditor" },
    { pattern: /^dm\/encounter-builder$/, view: "encounterBuilder" },
    { pattern: /^dm\/random-generators$/, view: "randomGenerators" },
    { pattern: /^settings$/, view: "settings" },
  ];

  function currentHash() {
    return (location.hash || "#/").slice(2);
  }

  function route() {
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
        try {
          view.render(m.slice(1), root);
        } catch (err) {
          console.error(err);
          root.innerHTML = `<p class="error">Fehler beim Anzeigen der Seite: ${window.DND_LIB.escapeHtml(String(err.message || err))}</p>`;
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

  window.addEventListener("hashchange", route);
  window.addEventListener("DOMContentLoaded", () => {
    navLinks.innerHTML = `
      <a href="#/">Dashboard</a>
      <a href="#/compendium">Kompendium</a>
      <a href="#/party">Gruppe</a>
      <a href="#/dm">DM-Bereich</a>
      <a href="#/settings">Einstellungen</a>
    `;
    route();
  });

  window.DND_NAV = { navigate: (hash) => { location.hash = hash; }, route };
})();
