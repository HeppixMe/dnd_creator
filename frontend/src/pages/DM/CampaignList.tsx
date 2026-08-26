import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch, ApiError } from "../../api/client";
import type { Campaign } from "../../types/api";

export function CampaignList() {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  const { data: campaigns } = useQuery({
    queryKey: ["campaigns"],
    queryFn: () => apiFetch<Campaign[]>("/campaigns"),
  });

  const createCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch("/campaigns", { method: "POST", body: { name } });
      setName("");
      queryClient.invalidateQueries({ queryKey: ["campaigns"] });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Erstellung fehlgeschlagen.");
    }
  };

  return (
    <div className="page">
      <h1>DM-Bereich: Kampagnen</h1>
      <form onSubmit={createCampaign} className="form narrow">
        <label>
          Neue Kampagne
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Name der Kampagne" />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="button" type="submit">Erstellen</button>
      </form>

      {campaigns && campaigns.length > 0 && (
        <div className="stat-grid">
          <div><strong>Kampagnen</strong><br />{campaigns.length}</div>
          <div><strong>Sitzungen protokolliert</strong><br />{campaigns.reduce((sum, c) => sum + (c._count?.sessions ?? 0), 0)}</div>
          <div><strong>Knoten gesamt</strong><br />{campaigns.reduce((sum, c) => sum + (c._count?.nodes ?? 0), 0)}</div>
        </div>
      )}

      <div className="card-grid">
        {campaigns?.map((c) => (
          <Link key={c.id} to={`/dm/campaigns/${c.id}`} className="card">
            <h3>{c.name}</h3>
            {c.description && <p>{c.description}</p>}
            <p className="hint">{c._count?.sessions ?? 0} Sitzungen · {c._count?.characters ?? 0} Charaktere</p>
          </Link>
        ))}
      </div>

      <div className="cta-row">
        <Link className="button secondary" to="/dm/encounter-builder">Encounter-Builder</Link>
        <Link className="button secondary" to="/dm/random-generators">Zufallsgeneratoren</Link>
      </div>
    </div>
  );
}
