import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "../api/client";
import type { Character } from "../types/api";

export function Dashboard() {
  const { data: characters, isLoading } = useQuery({
    queryKey: ["characters"],
    queryFn: () => apiFetch<Character[]>("/characters"),
  });

  return (
    <div className="page">
      <h1>Meine Charaktere</h1>
      {isLoading && <p>Lädt...</p>}
      {characters?.length === 0 && (
        <p>
          Noch keine Charaktere. <Link to="/quick-create">Jetzt einen erstellen</Link>.
        </p>
      )}
      <div className="card-grid">
        {characters?.map((c) => (
          <Link key={c.id} to={`/characters/${c.id}`} className="card">
            <h3>{c.name}</h3>
            <p>{c.race.name} · {c.class.name}{c.subclass ? ` (${c.subclass.name})` : ""}</p>
            <p className="hint">Zuletzt angesehen: Stufe {c.lastViewedLevel}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
