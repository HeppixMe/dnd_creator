import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "../api/client";
import type { Character } from "../types/api";

export function PartyOverview() {
  const { data: characters } = useQuery({
    queryKey: ["characters"],
    queryFn: () => apiFetch<Character[]>("/characters"),
  });

  return (
    <div className="page">
      <h1>Partyübersicht</h1>
      <p className="hint">Alle deine Charaktere auf einen Blick - praktisch am Spieltisch.</p>
      <div className="party-table-wrap">
        <table className="party-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Volk / Klasse</th>
              <th>TP</th>
              <th>Zustände</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {characters?.map((c) => (
              <tr key={c.id}>
                <td>{c.name}</td>
                <td>{c.race.name} · {c.class.name}</td>
                <td>{c.currentHitPoints ?? "-"}{c.temporaryHitPoints > 0 ? ` (+${c.temporaryHitPoints})` : ""}</td>
                <td>{c.conditions.length > 0 ? c.conditions.join(", ") : "-"}</td>
                <td>
                  <Link to={`/characters/${c.id}/play`}>Spielbereich</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
