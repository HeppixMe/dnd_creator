import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "../../api/client";
import type { Item } from "../../types/api";
import { CompendiumCard } from "../../components/CompendiumCard";
import { HomebrewToggle } from "../../components/HomebrewToggle";
import { useHomebrewFilter } from "../../components/useHomebrewFilter";
import { rarityLabel } from "../../lib/rarityLabels";

export function ItemsPage() {
  const { data } = useQuery({ queryKey: ["items"], queryFn: () => apiFetch<Item[]>("/compendium/items") });
  const { showHomebrew, setShowHomebrew, search, setSearch, filtered } = useHomebrewFilter(data);

  return (
    <div>
      <div className="compendium-controls">
        <input placeholder="Suche..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <HomebrewToggle checked={showHomebrew} onChange={setShowHomebrew} />
      </div>
      <div className="card-grid">
        {filtered.map((i) => (
          <CompendiumCard key={i.id} name={i.name} isHomebrew={i.isHomebrew} description={i.description} imageUrl={i.imageUrl}>
            <p className="hint">{i.category} · {rarityLabel(i.rarity)}</p>
            {i.cost && <p className="hint">Kosten: {i.cost}{i.weight ? ` · Gewicht: ${i.weight}` : ""}</p>}
          </CompendiumCard>
        ))}
      </div>
    </div>
  );
}
