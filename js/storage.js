// Alle App-Daten leben ausschließlich im Browser (localStorage) - kein
// Server, kein Konto. Das bedeutet auch: Daten sind an diesen Browser
// gebunden (Löschen der Browserdaten löscht alles) und werden nicht mit
// anderen Geräten/Personen synchronisiert. Für Sicherungen: Einstellungen
// -> "Alles exportieren".
window.DND_STORE = (function () {
  const KEYS = {
    characters: "dnd:characters",
    campaigns: "dnd:campaigns",
    favorites: "dnd:favorites",
    encounterTemplates: "dnd:encounterTemplates",
    theme: "dnd:theme",
    diceSoundMuted: "dnd:diceSoundMuted",
  };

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
    const idx = all.findIndex((x) => x.id === item.id);
    if (idx >= 0) all[idx] = item;
    else all.push(item);
    write(key, all);
    return item;
  }
  function remove(key, id) {
    write(key, read(key).filter((x) => x.id !== id));
  }

  return {
    uid,
    KEYS,
    list,
    get,
    upsert,
    remove,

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
      return imported;
    },

    getTheme() {
      return localStorage.getItem(KEYS.theme) || "dunkel-rot";
    },
    setTheme(theme) {
      localStorage.setItem(KEYS.theme, theme);
    },
    isDiceSoundMuted() {
      return localStorage.getItem(KEYS.diceSoundMuted) === "1";
    },
    setDiceSoundMuted(muted) {
      localStorage.setItem(KEYS.diceSoundMuted, muted ? "1" : "0");
    },
  };
})();
