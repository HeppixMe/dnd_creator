import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "../../api/client";
import type { Spell } from "../../types/api";
import { CompendiumCard } from "../../components/CompendiumCard";
import { HomebrewToggle } from "../../components/HomebrewToggle";
import { useHomebrewFilter } from "../../components/useHomebrewFilter";
import { classLabel } from "../../lib/classLabels";

export function SpellsPage() {
  const { data } = useQuery({ queryKey: ["spells"], queryFn: () => apiFetch<Spell[]>("/compendium/spells") });
  const { showHomebrew, setShowHomebrew, search, setSearch, filtered } = useHomebrewFilter(data);

  return (
    <div>
      <div className="compendium-controls">
        <input placeholder="Suche..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <HomebrewToggle checked={showHomebrew} onChange={setShowHomebrew} />
      </div>
      <div className="card-grid">
        {filtered.map((s) => (
          <CompendiumCard key={s.id} name={s.name} isHomebrew={s.isHomebrew} description={s.description} imageUrl={s.imageUrl}>
            <p className="hint">Grad {s.level} · {s.school} · {s.castingTime}</p>
            <p className="hint">Reichweite: {s.range} · Wirkdauer: {s.duration}</p>
            <p className="hint">Klassen: {s.classes.map(classLabel).join(", ")}</p>
          </CompendiumCard>
        ))}
      </div>
    </div>
  );
}
