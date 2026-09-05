// Abgleich der Charaktere mit dem Konto.
//
// Warum es das gibt: bis hierher lagen alle Charaktere ausschliesslich im
// localStorage des jeweiligen Browsers. Die Anmeldung sagte nur, WER man ist,
// und hat nie etwas uebertragen - wer sich auf einem zweiten Geraet anmeldete,
// sah deshalb eine leere Liste. Seit api/sync.php gibt es je Konto eine
// Ablage auf dem Server, und dieses Modul haelt beide Seiten zusammen.
//
// Grundsaetze:
//  * Der localStorage bleibt die Arbeitskopie. Die App laeuft unveraendert
//    weiter, wenn der Server nicht erreichbar ist (Flugzeug, Hoster down) -
//    der Abgleich holt das beim naechsten Mal nach.
//  * Zusammengefuehrt wird je Charakter ueber `updatedAt`, nicht ueber
//    "wer zuletzt hochgeladen hat". Sonst wuerde ein altes Geraet beim
//    Aufwachen die neuen Aenderungen des anderen ueberschreiben.
//  * Die Anordnung der Spielflaeche und der Wuerfel-Ton bleiben bewusst
//    lokal: das sind Geraete-Einstellungen, keine Kontodaten.
window.DND_SYNC = (function () {
  const API = "api/sync.php";
  // Merkt sich, wem die lokalen Daten gehoeren und auf welchem Serverstand
  // sie beruhen. Ohne den Besitzer wuerde beim Kontowechsel auf demselben
  // Geraet der Bestand der einen Person in das Konto der anderen wandern.
  const META_KEY = "dnd:syncMeta";
  const UPLOAD_DELAY_MS = 1200;

  const STORE = window.DND_STORE;
  let state = { active: false, status: "off", error: null, at: null };
  const listeners = new Set();
  let timer = null;
  let inFlight = null;

  function meta() {
    try {
      const m = JSON.parse(localStorage.getItem(META_KEY) || "null");
      return m && typeof m === "object" ? m : { owner: null, rev: 0 };
    } catch { return { owner: null, rev: 0 }; }
  }
  const setMeta = (m) => localStorage.setItem(META_KEY, JSON.stringify(m));

  function emit(status, error) {
    state = { active: state.active, status, error: error || null, at: new Date().toISOString() };
    for (const fn of listeners) { try { fn(state); } catch { /* ein kaputter Zuhoerer darf den Abgleich nicht stoppen */ } }
  }

  async function request(method, body) {
    const res = await fetch(API, {
      method,
      headers: body === undefined ? {} : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: "same-origin",
      cache: "no-store",
    });
    let data = null;
    try { data = await res.json(); } catch { data = null; }
    return { res, data };
  }

  // Ein vollstaendiger Durchlauf: holen, zusammenfuehren, zurueckschreiben.
  // Kommt beim Schreiben ein 409 zurueck (jemand anders war schneller), wird
  // mit dessen Stand noch einmal zusammengefuehrt - einmal, nicht endlos.
  async function syncNow() {
    if (!state.active) return false;
    emit("syncing");
    let m = meta();
    try {
      const pull = await request("GET");
      if (pull.res.status === 401) { stop(); emit("off"); return false; }
      if (!pull.data || pull.data.ok !== true) throw new Error((pull.data && pull.data.error) || `Serverfehler (${pull.res.status}).`);

      let merged = STORE.mergeSync(pull.data.data);
      let rev = Number(pull.data.rev) || 0;

      for (let attempt = 0; attempt < 2; attempt++) {
        const push = await request("POST", { rev, data: merged });
        if (push.data && push.data.ok === true) {
          setMeta({ owner: m.owner, rev: Number(push.data.rev) || rev + 1 });
          emit("ok");
          return true;
        }
        if (push.res.status === 409 && push.data && push.data.conflict) {
          merged = STORE.mergeSync(push.data.data);
          rev = Number(push.data.rev) || 0;
          continue;
        }
        throw new Error((push.data && push.data.error) || `Serverfehler (${push.res.status}).`);
      }
      throw new Error("Der Stand hat sich mehrfach hintereinander geändert. Bitte erneut versuchen.");
    } catch (err) {
      // Kein Drama: die Daten liegen weiterhin lokal, der naechste Versuch
      // holt es nach. Sichtbar gemacht wird es trotzdem (Einstellungen).
      emit("error", String(err && err.message ? err.message : err));
      return false;
    }
  }

  // Mehrere Aenderungen kurz hintereinander (tippen, Trefferpunkte klicken)
  // ergeben einen Upload, nicht zwanzig.
  function scheduleUpload() {
    if (!state.active) return;
    clearTimeout(timer);
    timer = setTimeout(() => { run(); }, UPLOAD_DELAY_MS);
  }

  // Laeuft schon einer, wird direkt danach noch einmal gestartet - sonst
  // gingen Aenderungen verloren, die waehrend des Laufs entstanden sind.
  //
  // Wichtig ist, dass `inFlight` erst dann wieder frei wird, wenn die GANZE
  // Kette durch ist. Frueher hing das `finally` nur am ersten Glied: sobald
  // der erste Durchlauf fertig war, stand `inFlight` auf null - obwohl der
  // angehaengte zweite noch lief. Ein dritter Aufruf startete dann parallel,
  // beide holten dieselbe Revision, und einer der beiden lief in den
  // 409-Konflikt, den diese Sperre gerade verhindern soll.
  function run() {
    const kette = inFlight ? inFlight.then(() => syncNow()) : syncNow();
    inFlight = kette;
    // Nur das letzte Glied gibt frei - ein spaeterer Aufruf hat `inFlight`
    // inzwischen weitergeschoben und raeumt dann selbst auf.
    kette.finally(() => { if (inFlight === kette) inFlight = null; });
    return kette;
  }

  // Beim Anmelden. `username` entscheidet, ob der lokale Bestand zu diesem
  // Konto gehoert:
  //  * derselbe Besitzer  -> zusammenfuehren (der Normalfall)
  //  * noch kein Besitzer -> uebernehmen; so wandern die Charaktere, die vor
  //                          diesem Feature entstanden sind, ins Konto
  //  * anderer Besitzer   -> lokal leeren, dann laden. Sonst landeten die
  //                          Charaktere der einen Person im Konto der anderen
  async function start(username) {
    if (!username) return false;
    const m = meta();
    if (m.owner && m.owner !== username) {
      STORE.clearAccountData();
      setMeta({ owner: username, rev: 0 });
    } else {
      setMeta({ owner: username, rev: m.rev || 0 });
    }
    state = { ...state, active: true };
    return run();
  }

  // Beim Abmelden: erst das Ausstehende sichern, dann den Bestand vom Geraet
  // nehmen. Schlaegt das Sichern fehl, bleiben die Daten liegen - lieber ein
  // Rest auf dem Geraet als verlorene Charaktere.
  async function beforeLogout() {
    if (!state.active) return true;
    clearTimeout(timer);
    const ok = await run();
    if (ok) {
      STORE.clearAccountData();
      setMeta({ owner: null, rev: 0 });
    }
    stop();
    return ok;
  }

  // Nach einer Umbenennung des Kontos gehoeren die lokalen Daten weiterhin
  // derselben Person - der Server hat die Charakterdatei mit umgezogen
  // (api/account.php). Ohne diesen Vermerk sieht der naechste start() einen
  // fremden Besitzer und leert den Geraetebestand, samt noch nicht
  // hochgeladener Aenderungen.
  function renameOwner(neuerName) {
    if (!neuerName) return;
    const m = meta();
    setMeta({ owner: neuerName, rev: m.rev || 0 });
  }

  function stop() {
    clearTimeout(timer);
    state = { ...state, active: false, status: "off" };
  }

  return {
    start, stop, beforeLogout, renameOwner,
    scheduleUpload,
    syncNow: run,
    get state() { return state; },
    isActive: () => state.active,
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
})();
