import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "../../api/client";
import type { Race } from "../../types/api";
import { CompendiumCard } from "../../components/CompendiumCard";
import { HomebrewToggle } from "../../components/HomebrewToggle";
import { useHomebrewFilter } from "../../components/useHomebrewFilter";

export function RacesPage() {
  const { data } = useQuery({ queryKey: ["races"], queryFn: () => apiFetch<Race[]>("/compendium/races") });
  const { showHomebrew, setShowHomebrew, search, setSearch, filtered } = useHomebrewFilter(data);

  return (
    <div>
      <div className="compendium-controls">
        <input placeholder="Suche..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <HomebrewToggle checked={showHomebrew} onChange={setShowHomebrew} />
      </div>
      <div className="card-grid">
        {filtered.map((r) => (
          <CompendiumCard key={r.id} name={r.name} isHomebrew={r.isHomebrew} description={r.description} imageUrl={r.imageUrl} category="race" slug={r.slug}>
            <p className="hint">Geschwindigkeit {r.speed} ft · Größe: {r.size}</p>
            <ul>
              {r.traits.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </CompendiumCard>
        ))}
      </div>
    </div>
  );
}
