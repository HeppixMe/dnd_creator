import { useState } from "react";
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
  const [compareSlugs, setCompareSlugs] = useState<string[]>([]);

  const toggleCompare = (slug: string) => {
    setCompareSlugs((prev) => {
      if (prev.includes(slug)) return prev.filter((s) => s !== slug);
      if (prev.length >= 2) return [prev[1], slug];
      return [...prev, slug];
    });
  };

  const compareEntries = compareSlugs.map((slug) => data?.find((s) => s.slug === slug)).filter(Boolean) as Spell[];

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
            {compareEntries.map((s) => (
              <div key={s.slug} className="compare-column">
                <h3>{s.name}</h3>
                <p><strong>Grad</strong> {s.level}</p>
                <p><strong>Schule</strong> {s.school}</p>
                <p><strong>Wirkzeit</strong> {s.castingTime}</p>
                <p><strong>Reichweite</strong> {s.range}</p>
                <p><strong>Komponenten</strong> {s.components}</p>
                <p><strong>Wirkdauer</strong> {s.duration}</p>
                <p><strong>Klassen</strong> {s.classes.map(classLabel).join(", ")}</p>
                <p>{s.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card-grid">
        {filtered.map((s) => (
          <CompendiumCard key={s.id} name={s.name} isHomebrew={s.isHomebrew} description={s.description} imageUrl={s.imageUrl} category="spell" slug={s.slug}>
            <p className="hint">Grad {s.level} · {s.school} · {s.castingTime}</p>
            <p className="hint">Reichweite: {s.range} · Wirkdauer: {s.duration}</p>
            <p className="hint">Klassen: {s.classes.map(classLabel).join(", ")}</p>
            <label className="checkbox-row">
              <input type="checkbox" checked={compareSlugs.includes(s.slug)} onChange={() => toggleCompare(s.slug)} />
              Zum Vergleich hinzufügen
            </label>
          </CompendiumCard>
        ))}
      </div>
    </div>
  );
}
