// Alle App-Daten leben ausschließlich im Browser (localStorage) - kein
// Server, kein Konto. Das bedeutet auch: Daten sind an diesen Browser
// gebunden (Löschen der Browserdaten löscht alles) und werden nicht mit
// anderen Geräten/Personen synchronisiert. Für Sicherungen: Einstellungen
// -> "Alles exportieren".
window.DND_STORE = (function () {
  const KEYS = {
    characters: "dnd:characters",
    favorites: "dnd:favorites",
    diceSoundMuted: "dnd:diceSoundMuted",
  };
  // Grabsteine: geloeschte Charakter-IDs mit Zeitpunkt. Ohne sie wuerde eine
  // Loeschung beim naechsten Abgleich vom anderen Geraet wieder auferstehen -
  // dort ist der Charakter ja noch vorhanden.
  const TOMBSTONE_KEY = "dnd:tombstones";
  const FAVORITES_AT_KEY = "dnd:favoritesAt";
  // Die Anordnung der Spielflaeche gehoert zum Konto, nicht zum Geraet: wer
  // sich seine Flaeche einmal eingerichtet hat, will sie ueberall so haben.
  const PLAY_LAYOUT_KEY = "dnd:playLayout";
  const PLAY_LAYOUT_AT_KEY = "dnd:playLayoutAt";
  // Wie lange ein Grabstein aufgehoben wird. Danach ist jedes Geraet, das den
  // Charakter noch kannte, laengst einmal online gewesen.
  const TOMBSTONE_MAX_AGE_MS = 180 * 24 * 3600 * 1000;

  function uid() {
    return (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);
  }

  function read(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }
  function write(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function list(key) {
    return read(key);
  }
  function get(key, id) {
    return read(key).find((x) => x.id === id) ?? null;
  }
  function upsert(key, item) {
    const all = read(key);
    // Zeitstempel bei jeder Aenderung: der Abgleich zwischen zwei Geraeten
    // entscheidet damit, welche Fassung die neuere ist.
    item.updatedAt = new Date().toISOString();
    const idx = all.findIndex((x) => x.id === item.id);
    if (idx >= 0) all[idx] = item;
    else all.push(item);
    write(key, all);
    touched();
    return item;
  }
  function remove(key, id) {
    write(key, read(key).filter((x) => x.id !== id));
    if (key === KEYS.characters) {
      const graves = tombstones().filter((t) => t.id !== id);
      graves.push({ id, at: new Date().toISOString() });
      write(TOMBSTONE_KEY, graves);
    }
    touched();
  }

  function tombstones() {
    const cutoff = Date.now() - TOMBSTONE_MAX_AGE_MS;
    return read(TOMBSTONE_KEY).filter((t) => t && t.id && Date.parse(t.at || "") > cutoff);
  }

  // Nach jeder lokalen Aenderung den Abgleich anstossen, sofern es einen gibt.
  // Ueber window statt ueber einen direkten Verweis, weil js/sync.js spaeter
  // geladen wird als diese Datei.
  function touched() {
    if (window.DND_SYNC) window.DND_SYNC.scheduleUpload();
  }

  const newer = (a, b) => (Date.parse(a || "") || 0) >= (Date.parse(b || "") || 0);

  // Der Datenbestand, der zum Konto gehoert (Anordnung der Spielflaeche und
  // der Wuerfel-Ton bleiben bewusst geraetespezifisch).
  const EPOCH = "1970-01-01T00:00:00.000Z";

  function readRaw(key) {
    try { return JSON.parse(localStorage.getItem(key) || "null"); } catch { return null; }
  }

  function syncPayload() {
    return {
      v: 1,
      characters: read(KEYS.characters),
      tombstones: tombstones(),
      favorites: read(KEYS.favorites),
      favoritesAt: localStorage.getItem(FAVORITES_AT_KEY) || EPOCH,
      playLayout: readRaw(PLAY_LAYOUT_KEY),
      playLayoutAt: localStorage.getItem(PLAY_LAYOUT_AT_KEY) || EPOCH,
    };
  }

  // Lokalen und entfernten Bestand zusammenfuehren. Je Charakter gewinnt die
  // zuletzt geaenderte Fassung; ein Grabstein schlaegt jede Fassung, die
  // aelter ist als die Loeschung. Das Ergebnis wird lokal gespeichert und
  // zugleich zurueckgegeben, damit der Aufrufer es hochladen kann.
  function mergeSync(remote) {
    const local = syncPayload();
    if (!remote || typeof remote !== "object") return local;

    const graves = new Map();
    for (const t of [...(local.tombstones || []), ...(Array.isArray(remote.tombstones) ? remote.tombstones : [])]) {
      if (!t || !t.id) continue;
      if (!graves.has(t.id) || newer(t.at, graves.get(t.id).at)) graves.set(t.id, { id: t.id, at: t.at });
    }

    const chars = new Map();
    for (const c of [...(local.characters || []), ...(Array.isArray(remote.characters) ? remote.characters : [])]) {
      if (!c || !c.id) continue;
      const seen = chars.get(c.id);
      if (!seen || newer(c.updatedAt, seen.updatedAt)) chars.set(c.id, c);
    }
    for (const [id, grave] of graves) {
      const c = chars.get(id);
      // Wurde der Charakter nach der Loeschung noch bearbeitet, gewinnt die
      // Bearbeitung - und der Grabstein hat sich erledigt.
      if (!c) continue;
      if (newer(grave.at, c.updatedAt)) chars.delete(id);
      else graves.delete(id);
    }

    const favLocalNewer = newer(local.favoritesAt, remote.favoritesAt);
    // Anordnung und Favoriten sind je eine einzelne Einstellung, kein Bestand
    // aus Einzelteilen - da gewinnt schlicht die zuletzt geaenderte Fassung.
    const layoutLocalNewer = newer(local.playLayoutAt, remote.playLayoutAt);
    const merged = {
      v: 1,
      characters: [...chars.values()],
      tombstones: [...graves.values()],
      favorites: favLocalNewer ? local.favorites : (Array.isArray(remote.favorites) ? remote.favorites : local.favorites),
      favoritesAt: favLocalNewer ? local.favoritesAt : remote.favoritesAt,
      playLayout: layoutLocalNewer ? local.playLayout : (remote.playLayout ?? local.playLayout),
      playLayoutAt: layoutLocalNewer ? local.playLayoutAt : remote.playLayoutAt,
    };
    applySync(merged);
    return merged;
  }

  // Einen (zusammengefuehrten oder heruntergeladenen) Bestand lokal setzen -
  // ohne dabei touched() auszuloesen, sonst laedt jeder Download sofort wieder
  // hoch.
  function applySync(payload) {
    if (!payload || typeof payload !== "object") return;
    if (Array.isArray(payload.characters)) write(KEYS.characters, payload.characters);
    if (Array.isArray(payload.tombstones)) write(TOMBSTONE_KEY, payload.tombstones);
    if (Array.isArray(payload.favorites)) write(KEYS.favorites, payload.favorites);
    if (payload.favoritesAt) localStorage.setItem(FAVORITES_AT_KEY, payload.favoritesAt);
    if (payload.playLayout && typeof payload.playLayout === "object") {
      write(PLAY_LAYOUT_KEY, payload.playLayout);
      if (payload.playLayoutAt) localStorage.setItem(PLAY_LAYOUT_AT_KEY, payload.playLayoutAt);
    }
  }

  // Beim Abmelden bzw. beim Wechsel des Kontos: alles entfernen, was zum
  // Konto gehoert. Geraetespezifisches (Anordnung, Ton) bleibt stehen.
  function clearAccountData() {
    write(KEYS.characters, []);
    write(KEYS.favorites, []);
    write(TOMBSTONE_KEY, []);
    localStorage.removeItem(FAVORITES_AT_KEY);
    localStorage.removeItem(PLAY_LAYOUT_KEY);
    localStorage.removeItem(PLAY_LAYOUT_AT_KEY);
  }

  // Ob ueberhaupt etwas da ist, das sich zu sichern lohnt.
  const hasAccountData = () => read(KEYS.characters).length > 0;

  return {
    uid,
    KEYS,
    list,
    get,
    upsert,
    remove,
    // --- Abgleich mit dem Konto (js/sync.js) ---
    syncPayload, mergeSync, applySync, clearAccountData, hasAccountData,
    markFavoritesChanged() { localStorage.setItem(FAVORITES_AT_KEY, new Date().toISOString()); touched(); },
    // Die Spielflaechen-Anordnung schreibt views-character.js; hier wird sie
    // mit Zeitstempel abgelegt, damit der Abgleich sie einordnen kann.
    savePlayLayout(layout) {
      write(PLAY_LAYOUT_KEY, layout);
      localStorage.setItem(PLAY_LAYOUT_AT_KEY, new Date().toISOString());
      touched();
    },
    readPlayLayout: () => readRaw(PLAY_LAYOUT_KEY),

    exportAll() {
      const dump = {};
      for (const key of Object.values(KEYS)) dump[key] = read(key);
      dump.exportedAt = new Date().toISOString();
      dump.version = 1;
      return dump;
    },
    importAll(dump) {
      let imported = 0;
      for (const key of Object.values(KEYS)) {
        if (Array.isArray(dump[key])) {
          write(key, dump[key]);
          imported += dump[key].length;
        }
      }
      // Favoriten sind beim Abgleich EINE Einstellung mit eigenem Zeitstempel:
      // ohne frischen Stempel gilt der importierte Stand als uralt und der
      // naechste Abgleich ueberschreibt ihn stillschweigend mit dem des
      // Servers - der Import waere spurlos verpufft.
      if (Array.isArray(dump[KEYS.favorites])) {
        localStorage.setItem(FAVORITES_AT_KEY, new Date().toISOString());
      }
      // Ein Import ist eine Aenderung wie jede andere - mit Konto wandert er
      // damit auch auf die anderen Geraete.
      touched();
      return imported;
    },

    isDiceSoundMuted() {
      return localStorage.getItem(KEYS.diceSoundMuted) === "1";
    },
    setDiceSoundMuted(muted) {
      localStorage.setItem(KEYS.diceSoundMuted, muted ? "1" : "0");
    },
  };
})();
