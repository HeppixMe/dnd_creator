import { useState } from "react";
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
  const [compareSlugs, setCompareSlugs] = useState<string[]>([]);

  const toggleCompare = (slug: string) => {
    setCompareSlugs((prev) => {
      if (prev.includes(slug)) return prev.filter((s) => s !== slug);
      if (prev.length >= 2) return [prev[1], slug];
      return [...prev, slug];
    });
  };

  const compareEntries = compareSlugs.map((slug) => data?.find((i) => i.slug === slug)).filter(Boolean) as Item[];

  return (
    <div>
      <div className="compendium-controls">
        <input placeholder="Suche..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <HomebrewToggle checked={showHomebrew} onChange={setShowHomebrew} />
      </div>

      {compareEntries.length === 2 && (
        <div className="compare-panel">
          <div className="detail-header">
            <h2>Vergleich</h2>
            <button className="link-button" onClick={() => setCompareSlugs([])}>Vergleich schließen</button>
          </div>
          <div className="compare-grid">
            {compareEntries.map((i) => (
              <div key={i.slug} className="compare-column">
                <h3>{i.name}</h3>
                <p><strong>Kategorie</strong> {i.category}</p>
                <p><strong>Seltenheit</strong> {rarityLabel(i.rarity)}</p>
                {i.cost && <p><strong>Kosten</strong> {i.cost}</p>}
                {i.weight && <p><strong>Gewicht</strong> {i.weight}</p>}
                <p>{i.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card-grid">
        {filtered.map((i) => (
          <CompendiumCard key={i.id} name={i.name} isHomebrew={i.isHomebrew} description={i.description} imageUrl={i.imageUrl} category="item" slug={i.slug}>
            <p className="hint">{i.category} · {rarityLabel(i.rarity)}</p>
            {i.cost && <p className="hint">Kosten: {i.cost}{i.weight ? ` · Gewicht: ${i.weight}` : ""}</p>}
            <label className="checkbox-row">
              <input type="checkbox" checked={compareSlugs.includes(i.slug)} onChange={() => toggleCompare(i.slug)} />
              Zum Vergleich hinzufügen
            </label>
          </CompendiumCard>
        ))}
      </div>
    </div>
  );
}
