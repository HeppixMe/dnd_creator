import { useState } from "react";
import { apiFetch, ApiError } from "../../api/client";
import type { Item, Monster } from "../../types/api";

const ANCESTRIES = ["human", "elf", "dwarf", "orc"] as const;
const ANCESTRY_LABELS: Record<(typeof ANCESTRIES)[number], string> = {
  human: "Mensch", elf: "Elf", dwarf: "Zwerg", orc: "Ork",
};

export function RandomGenerators() {
  const [error, setError] = useState<string | null>(null);

  const [ancestry, setAncestry] = useState<(typeof ANCESTRIES)[number]>("human");
  const [nameCount, setNameCount] = useState(5);
  const [names, setNames] = useState<string[]>([]);

  const [rarity, setRarity] = useState("");
  const [lootCount, setLootCount] = useState(3);
  const [loot, setLoot] = useState<Item[]>([]);

  const [challengeRating, setChallengeRating] = useState("");
  const [encounterCount, setEncounterCount] = useState(1);
  const [encounterMonsters, setEncounterMonsters] = useState<Monster[]>([]);

  const rollNames = async () => {
    setError(null);
    try {
      const res = await apiFetch<{ names: string[] }>(`/dm/random-npc-names?ancestry=${ancestry}&count=${nameCount}`);
      setNames(res.names);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Generierung fehlgeschlagen.");
    }
  };

  const rollLoot = async () => {
    setError(null);
    try {
      const params = new URLSearchParams({ count: String(lootCount) });
      if (rarity) params.set("rarity", rarity);
      const res = await apiFetch<{ items: Item[] }>(`/dm/random-loot?${params.toString()}`);
      setLoot(res.items);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Generierung fehlgeschlagen.");
    }
  };

  const rollEncounter = async () => {
    setError(null);
    try {
      const params = new URLSearchParams({ count: String(encounterCount) });
      if (challengeRating) params.set("challengeRating", challengeRating);
      const res = await apiFetch<{ monsters: Monster[] }>(`/dm/random-encounter?${params.toString()}`);
      setEncounterMonsters(res.monsters);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Generierung fehlgeschlagen.");
    }
  };

  return (
    <div className="page">
      <h1>Zufallsgeneratoren</h1>
      {error && <p className="error">{error}</p>}

      <section className="play-card">
        <h2>NPC-Namen</h2>
        <div className="currency-row">
          <label>
            Volk
            <select value={ancestry} onChange={(e) => setAncestry(e.target.value as (typeof ANCESTRIES)[number])}>
              {ANCESTRIES.map((a) => (
                <option key={a} value={a}>{ANCESTRY_LABELS[a]}</option>
              ))}
            </select>
          </label>
          <label>
            Anzahl
            <input type="number" min={1} max={20} value={nameCount} onChange={(e) => setNameCount(Number(e.target.value))} />
          </label>
        </div>
        <button className="button" onClick={rollNames}>Namen würfeln</button>
        {names.length > 0 && (
          <ul>
            {names.map((n, i) => <li key={i}>{n}</li>)}
          </ul>
        )}
      </section>

      <section className="play-card">
        <h2>Beute</h2>
        <div className="currency-row">
          <label>
            Seltenheit (optional)
            <input value={rarity} onChange={(e) => setRarity(e.target.value)} placeholder="z.B. rare" />
          </label>
          <label>
            Anzahl
            <input type="number" min={1} max={10} value={lootCount} onChange={(e) => setLootCount(Number(e.target.value))} />
          </label>
        </div>
        <button className="button" onClick={rollLoot}>Beute würfeln</button>
        {loot.length > 0 && (
          <ul>
            {loot.map((item, i) => (
              <li key={`${item.id}-${i}`}>{item.name} ({item.rarity})</li>
            ))}
          </ul>
        )}
      </section>

      <section className="play-card">
        <h2>Zufällige Begegnung</h2>
        <div className="currency-row">
          <label>
            Herausforderungsgrad (optional)
            <input value={challengeRating} onChange={(e) => setChallengeRating(e.target.value)} placeholder="z.B. 1/4" />
          </label>
          <label>
            Anzahl
            <input type="number" min={1} max={10} value={encounterCount} onChange={(e) => setEncounterCount(Number(e.target.value))} />
          </label>
        </div>
        <button className="button" onClick={rollEncounter}>Begegnung würfeln</button>
        {encounterMonsters.length > 0 && (
          <ul>
            {encounterMonsters.map((m, i) => (
              <li key={`${m.id}-${i}`}>{m.name} (HG {m.challengeRating})</li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
