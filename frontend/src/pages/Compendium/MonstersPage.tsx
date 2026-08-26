import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "../../api/client";
import type { Monster } from "../../types/api";
import { HomebrewToggle } from "../../components/HomebrewToggle";
import { useHomebrewFilter } from "../../components/useHomebrewFilter";
import { FavoriteStar } from "../../components/FavoriteStar";

export function MonstersPage() {
  const { data } = useQuery({ queryKey: ["monsters"], queryFn: () => apiFetch<Monster[]>("/compendium/monsters") });
  const { showHomebrew, setShowHomebrew, search, setSearch, filtered } = useHomebrewFilter(data);
  const [expanded, setExpanded] = useState<string | null>(null);

  return (
    <div>
      <div className="compendium-controls">
        <input placeholder="Suche..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <HomebrewToggle checked={showHomebrew} onChange={setShowHomebrew} />
      </div>
      <div className="card-grid">
        {filtered.map((m) => (
          <div key={m.id} className="card monster-card">
            <h3>{m.name} {m.isHomebrew && <span className="badge">Homebrew</span>} <FavoriteStar category="monster" slug={m.slug} /></h3>
            <p className="hint">{m.size} · {m.type} · {m.alignment}</p>
            <p className="hint">RK {m.armorClass}{m.armorClassDetail ? ` (${m.armorClassDetail})` : ""} · TP {m.hitPoints} ({m.hitDice}) · Geschw. {m.speed}</p>
            <p className="hint">Herausforderungsgrad {m.challengeRating} ({m.xp} EP)</p>
            <div className="ability-grid compact">
              <span>STR {m.strength}</span>
              <span>DEX {m.dexterity}</span>
              <span>CON {m.constitution}</span>
              <span>INT {m.intelligence}</span>
              <span>WIS {m.wisdom}</span>
              <span>CHA {m.charisma}</span>
            </div>
            <p className="hint">Sinne: {m.senses}</p>
            <p className="hint">Sprachen: {m.languages}</p>
            <button className="link-button" onClick={() => setExpanded(expanded === m.id ? null : m.id)}>
              {expanded === m.id ? "Details verbergen" : "Details anzeigen"}
            </button>
            {expanded === m.id && (
              <div className="monster-detail">
                {m.specialAbilities.length > 0 && (
                  <>
                    <h4>Besondere Fähigkeiten</h4>
                    {m.specialAbilities.map((a, i) => (
                      <p key={i}><strong>{a.name}.</strong> {a.description}</p>
                    ))}
                  </>
                )}
                {m.actions.length > 0 && (
                  <>
                    <h4>Aktionen</h4>
                    {m.actions.map((a, i) => (
                      <p key={i}><strong>{a.name}.</strong> {a.description}</p>
                    ))}
                  </>
                )}
                {m.legendaryActions.length > 0 && (
                  <>
                    <h4>Legendäre Aktionen</h4>
                    {m.legendaryActions.map((a, i) => (
                      <p key={i}><strong>{a.name}.</strong> {a.description}</p>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
