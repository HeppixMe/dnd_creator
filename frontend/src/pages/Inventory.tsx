import { useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch, ApiError } from "../api/client";
import type { Character, Item } from "../types/api";

export function Inventory() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);

  const { data: character } = useQuery({
    queryKey: ["character", id],
    queryFn: () => apiFetch<Character>(`/characters/${id}`),
    enabled: Boolean(id),
  });
  const { data: allItems } = useQuery({
    queryKey: ["items"],
    queryFn: () => apiFetch<Item[]>("/compendium/items"),
  });

  const itemBySlug = new Map((allItems ?? []).map((i) => [i.slug, i]));

  const saveEquipment = async (equipment: Character["equipment"]) => {
    setError(null);
    try {
      const updated = await apiFetch<Character>(`/characters/${id}/inventory`, { method: "PUT", body: { equipment } });
      queryClient.setQueryData(["character", id], updated);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Speichern fehlgeschlagen.");
    }
  };

  const addItem = (itemSlug: string) => {
    if (!character) return;
    const existing = character.equipment.find((e) => e.itemSlug === itemSlug);
    if (existing) {
      saveEquipment(character.equipment.map((e) => (e.itemSlug === itemSlug ? { ...e, quantity: e.quantity + 1 } : e)));
    } else {
      saveEquipment([...character.equipment, { itemSlug, quantity: 1, equipped: false }]);
    }
  };

  const changeQuantity = (itemSlug: string, delta: number) => {
    if (!character) return;
    const updated = character.equipment
      .map((e) => (e.itemSlug === itemSlug ? { ...e, quantity: e.quantity + delta } : e))
      .filter((e) => e.quantity > 0);
    saveEquipment(updated);
  };

  const toggleEquipped = (itemSlug: string) => {
    if (!character) return;
    saveEquipment(character.equipment.map((e) => (e.itemSlug === itemSlug ? { ...e, equipped: !e.equipped } : e)));
  };

  const removeItem = (itemSlug: string) => {
    if (!character) return;
    saveEquipment(character.equipment.filter((e) => e.itemSlug !== itemSlug));
  };

  const searchResults = search.length > 1
    ? (allItems ?? []).filter((i) => i.name.toLowerCase().includes(search.toLowerCase())).slice(0, 15)
    : [];

  if (!character) return <div className="page-loading">Lädt...</div>;

  return (
    <div className="page">
      <h1>Beutel: {character.name}</h1>
      {error && <p className="error">{error}</p>}

      <h2>Item hinzufügen</h2>
      <input placeholder="Item suchen..." value={search} onChange={(e) => setSearch(e.target.value)} />
      {searchResults.length > 0 && (
        <ul className="search-results">
          {searchResults.map((i) => (
            <li key={i.slug}>
              <span>{i.name} {i.isHomebrew && <span className="badge">Homebrew</span>}</span>
              <button className="button secondary" onClick={() => addItem(i.slug)}>Hinzufügen</button>
            </li>
          ))}
        </ul>
      )}

      <h2>Inhalt</h2>
      {character.equipment.length === 0 && <p className="hint">Der Beutel ist leer.</p>}
      <div className="card-grid">
        {character.equipment.map((entry) => {
          const item = itemBySlug.get(entry.itemSlug);
          return (
            <div key={entry.itemSlug} className="card inventory-card">
              <h3>{item?.name ?? entry.itemSlug}</h3>
              {item && <p className="hint">{item.category} · {item.rarity}</p>}
              <div className="inventory-controls">
                <button className="link-button" onClick={() => changeQuantity(entry.itemSlug, -1)} aria-label={`Menge von ${item?.name ?? entry.itemSlug} verringern`}>-</button>
                <span>{entry.quantity}x</span>
                <button className="link-button" onClick={() => changeQuantity(entry.itemSlug, 1)} aria-label={`Menge von ${item?.name ?? entry.itemSlug} erhöhen`}>+</button>
              </div>
              <label className="checkbox-row">
                <input type="checkbox" checked={entry.equipped} onChange={() => toggleEquipped(entry.itemSlug)} />
                Ausgerüstet
              </label>
              <button className="link-button" onClick={() => removeItem(entry.itemSlug)}>Entfernen</button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
