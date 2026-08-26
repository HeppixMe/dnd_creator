import { useEffect, useState } from "react";
import { CONDITION_NAMES } from "../lib/conditions";

interface Combatant {
  id: number;
  name: string;
  initiative: number;
  hp: number;
  maxHp: number;
  conditions: string[];
}

// Session-local only (not persisted) - a combat round is over almost as
// soon as it starts, and nothing here needs to survive a page reload.
export function InitiativeTracker() {
  const [combatants, setCombatants] = useState<Combatant[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [round, setRound] = useState(1);
  const [name, setName] = useState("");
  const [initiative, setInitiative] = useState(10);
  const [hp, setHp] = useState(10);

  const sorted = [...combatants].sort((a, b) => b.initiative - a.initiative);

  const addCombatant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setCombatants((c) => [...c, { id: Date.now(), name, initiative, hp, maxHp: hp, conditions: [] }]);
    setName("");
  };

  const removeCombatant = (id: number) => {
    setCombatants((c) => c.filter((x) => x.id !== id));
  };

  const updateHp = (id: number, delta: number) => {
    setCombatants((c) => c.map((x) => (x.id === id ? { ...x, hp: Math.max(0, Math.min(x.maxHp, x.hp + delta)) } : x)));
  };

  const toggleCondition = (id: number, condition: string) => {
    setCombatants((c) =>
      c.map((x) =>
        x.id === id
          ? { ...x, conditions: x.conditions.includes(condition) ? x.conditions.filter((cd) => cd !== condition) : [...x.conditions, condition] }
          : x
      )
    );
  };

  const nextTurn = () => {
    if (sorted.length === 0) return;
    const next = activeIndex + 1;
    if (next >= sorted.length) {
      setActiveIndex(0);
      setRound((r) => r + 1);
    } else {
      setActiveIndex(next);
    }
  };

  // "N" advances to the next turn - skipped while focus is in a text
  // input/select so it doesn't hijack normal typing.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "n") return;
      const tag = (document.activeElement?.tagName ?? "").toLowerCase();
      if (["input", "textarea", "select"].includes(tag)) return;
      if (sorted.length === 0) return;
      e.preventDefault();
      nextTurn();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sorted, activeIndex]);

  return (
    <div className="initiative-tracker">
      <div className="detail-header">
        <h3>Initiative-Tracker</h3>
        <p className="hint">Runde {round}</p>
      </div>

      <form onSubmit={addCombatant} className="initiative-add-form">
        <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} required />
        <input type="number" placeholder="Init" value={initiative} onChange={(e) => setInitiative(Number(e.target.value))} />
        <input type="number" placeholder="TP" value={hp} onChange={(e) => setHp(Number(e.target.value))} />
        <button className="button secondary" type="submit">Hinzufügen</button>
      </form>

      {sorted.length > 0 && (
        <>
          <button className="button" onClick={nextTurn}>Nächster Zug</button>
          <p className="hint">Tastenkürzel: N für nächsten Zug.</p>
        </>
      )}

      <ul className="initiative-list">
        {sorted.map((c, i) => (
          <li key={c.id} className={i === activeIndex ? "active" : ""}>
            <div className="initiative-row">
              <strong>{c.initiative}</strong>
              <span>{c.name}</span>
              <span className="hint">
                TP: <button className="link-button" onClick={() => updateHp(c.id, -1)} aria-label={`TP von ${c.name} verringern`}>-</button>
                {c.hp}/{c.maxHp}
                <button className="link-button" onClick={() => updateHp(c.id, 1)} aria-label={`TP von ${c.name} erhöhen`}>+</button>
              </span>
              <button className="link-button" onClick={() => removeCombatant(c.id)}>Entfernen</button>
            </div>
            <div className="initiative-conditions">
              {CONDITION_NAMES.map((cond) => (
                <label key={cond} className="condition-chip">
                  <input
                    type="checkbox"
                    checked={c.conditions.includes(cond)}
                    onChange={() => toggleCondition(c.id, cond)}
                  />
                  {cond}
                </label>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
