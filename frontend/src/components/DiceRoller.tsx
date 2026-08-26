import { useState } from "react";

const DIE_TYPES = [4, 6, 8, 10, 12, 20, 100] as const;
type DieType = (typeof DIE_TYPES)[number];

interface RollResult {
  id: number;
  dieType: DieType;
  count: number;
  modifier: number;
  rolls: number[];
  total: number;
}

function secureRandomInt(max: number): number {
  // crypto-backed rather than Math.random() so results feel fair, same
  // spirit as Google's "roll a die" widget.
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] % max;
}

function rollDie(sides: number): number {
  return secureRandomInt(sides) + 1;
}

// A rolling animation: cycle through random faces for a short burst before
// landing on the real (already-determined) result, mirroring the classic
// "tumbling dice" feel without any physics engine.
export function DiceRoller() {
  const [dieType, setDieType] = useState<DieType>(20);
  const [count, setCount] = useState(1);
  const [modifier, setModifier] = useState(0);
  const [rolling, setRolling] = useState(false);
  const [displayValue, setDisplayValue] = useState<string>("–");
  const [history, setHistory] = useState<RollResult[]>([]);

  const roll = () => {
    if (rolling) return;
    setRolling(true);

    const finalRolls = Array.from({ length: count }, () => rollDie(dieType));
    const total = finalRolls.reduce((a, b) => a + b, 0) + modifier;

    const ticks = 10;
    let tick = 0;
    const interval = setInterval(() => {
      tick++;
      if (tick < ticks) {
        setDisplayValue(String(rollDie(dieType)));
      } else {
        clearInterval(interval);
        setDisplayValue(String(total));
        setRolling(false);
        setHistory((h) => [
          { id: Date.now(), dieType, count, modifier, rolls: finalRolls, total },
          ...h.slice(0, 9),
        ]);
      }
    }, 60);
  };

  return (
    <div className="dice-roller">
      <div className="dice-controls">
        <label>
          Würfeltyp
          <select value={dieType} onChange={(e) => setDieType(Number(e.target.value) as DieType)}>
            {DIE_TYPES.map((d) => (
              <option key={d} value={d}>W{d}</option>
            ))}
          </select>
        </label>
        <label>
          Anzahl
          <input type="number" min={1} max={20} value={count} onChange={(e) => setCount(Number(e.target.value))} />
        </label>
        <label>
          Modifikator
          <input type="number" value={modifier} onChange={(e) => setModifier(Number(e.target.value))} />
        </label>
      </div>

      <button className={`dice-face${rolling ? " rolling" : ""}`} onClick={roll} disabled={rolling} aria-label="Würfeln">
        {displayValue}
      </button>

      <button className="button secondary" onClick={roll} disabled={rolling}>
        {rolling ? "Würfelt..." : `${count}W${dieType}${modifier !== 0 ? (modifier > 0 ? `+${modifier}` : modifier) : ""} würfeln`}
      </button>

      {history.length > 0 && (
        <ul className="dice-history">
          {history.map((r) => (
            <li key={r.id}>
              {r.count}W{r.dieType}{r.modifier !== 0 ? (r.modifier > 0 ? `+${r.modifier}` : r.modifier) : ""}: [{r.rolls.join(", ")}] ={" "}
              <strong>{r.total}</strong>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
