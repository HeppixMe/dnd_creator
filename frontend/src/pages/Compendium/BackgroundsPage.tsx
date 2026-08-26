import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "../../api/client";
import type { Background } from "../../types/api";
import { CompendiumCard } from "../../components/CompendiumCard";
import { HomebrewToggle } from "../../components/HomebrewToggle";
import { useHomebrewFilter } from "../../components/useHomebrewFilter";

export function BackgroundsPage() {
  const { data } = useQuery({ queryKey: ["backgrounds"], queryFn: () => apiFetch<Background[]>("/compendium/backgrounds") });
  const { showHomebrew, setShowHomebrew, search, setSearch, filtered } = useHomebrewFilter(data);

  return (
    <div>
      <div className="compendium-controls">
        <input placeholder="Suche..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <HomebrewToggle checked={showHomebrew} onChange={setShowHomebrew} />
      </div>
      <div className="card-grid">
        {filtered.map((b) => (
          <CompendiumCard key={b.id} name={b.name} isHomebrew={b.isHomebrew} description={b.description} imageUrl={b.imageUrl} category="background" slug={b.slug}>
            <p className="hint">Fertigkeiten: {b.skillProficiencies.join(", ")}</p>
            <p className="hint">Merkmal: {b.feature}</p>
          </CompendiumCard>
        ))}
      </div>
    </div>
  );
}
