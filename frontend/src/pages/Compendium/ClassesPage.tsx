import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "../../api/client";
import type { ClassEntry } from "../../types/api";
import { CompendiumCard } from "../../components/CompendiumCard";
import { HomebrewToggle } from "../../components/HomebrewToggle";
import { useHomebrewFilter } from "../../components/useHomebrewFilter";

export function ClassesPage() {
  const { data } = useQuery({ queryKey: ["classes"], queryFn: () => apiFetch<ClassEntry[]>("/compendium/classes") });
  const { showHomebrew, setShowHomebrew, search, setSearch, filtered } = useHomebrewFilter(data);

  return (
    <div>
      <div className="compendium-controls">
        <input placeholder="Suche..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <HomebrewToggle checked={showHomebrew} onChange={setShowHomebrew} />
      </div>
      <div className="card-grid">
        {filtered.map((c) => (
          <CompendiumCard key={c.id} name={c.name} isHomebrew={c.isHomebrew} description={c.description} imageUrl={c.imageUrl} category="class" slug={c.slug}>
            <p className="hint">Trefferwürfel: W{c.hitDie} · Primärattribut: {c.primaryAbility}</p>
            {c.subclasses.length > 0 && (
              <p className="hint">Unterklassen: {c.subclasses.map((sc) => sc.name).join(", ")}</p>
            )}
          </CompendiumCard>
        ))}
      </div>
    </div>
  );
}
