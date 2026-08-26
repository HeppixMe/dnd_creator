import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "../api/client";
import type { Background, ClassEntry, Favorite, Item, Monster, Race, Spell } from "../types/api";

const CATEGORY_LABELS: Record<Favorite["category"], string> = {
  race: "Völker", class: "Klassen", background: "Hintergründe", spell: "Zaubersprüche", item: "Items", monster: "Gegner",
};
const CATEGORY_PATHS: Record<Favorite["category"], string> = {
  race: "/compendium/races", class: "/compendium/classes", background: "/compendium/backgrounds",
  spell: "/compendium/spells", item: "/compendium/items", monster: "/compendium/monsters",
};

export function Favorites() {
  const { data: favorites } = useQuery({ queryKey: ["favorites"], queryFn: () => apiFetch<Favorite[]>("/favorites") });
  const { data: races } = useQuery({ queryKey: ["races"], queryFn: () => apiFetch<Race[]>("/compendium/races") });
  const { data: classes } = useQuery({ queryKey: ["classes"], queryFn: () => apiFetch<ClassEntry[]>("/compendium/classes") });
  const { data: backgrounds } = useQuery({ queryKey: ["backgrounds"], queryFn: () => apiFetch<Background[]>("/compendium/backgrounds") });
  const { data: spells } = useQuery({ queryKey: ["spells"], queryFn: () => apiFetch<Spell[]>("/compendium/spells") });
  const { data: items } = useQuery({ queryKey: ["items"], queryFn: () => apiFetch<Item[]>("/compendium/items") });
  const { data: monsters } = useQuery({ queryKey: ["monsters"], queryFn: () => apiFetch<Monster[]>("/compendium/monsters") });

  const nameBySlug: Record<Favorite["category"], Map<string, string>> = {
    race: new Map((races ?? []).map((r) => [r.slug, r.name])),
    class: new Map((classes ?? []).map((c) => [c.slug, c.name])),
    background: new Map((backgrounds ?? []).map((b) => [b.slug, b.name])),
    spell: new Map((spells ?? []).map((s) => [s.slug, s.name])),
    item: new Map((items ?? []).map((i) => [i.slug, i.name])),
    monster: new Map((monsters ?? []).map((m) => [m.slug, m.name])),
  };

  const byCategory = (Object.keys(CATEGORY_LABELS) as Favorite["category"][]).map((cat) => ({
    category: cat,
    entries: (favorites ?? []).filter((f) => f.category === cat),
  }));

  const hasAny = (favorites ?? []).length > 0;

  return (
    <div className="page">
      <h1>Favoriten</h1>
      {!hasAny && <p className="hint">Noch keine Favoriten - markiere Einträge im Kompendium mit dem Stern.</p>}
      {byCategory.map(({ category, entries }) =>
        entries.length === 0 ? null : (
          <section key={category} className="play-card">
            <h2>{CATEGORY_LABELS[category]}</h2>
            <ul>
              {entries.map((f) => (
                <li key={f.id}>
                  <Link to={`${CATEGORY_PATHS[category]}?q=${encodeURIComponent(nameBySlug[category].get(f.slug) ?? f.slug)}`}>
                    {nameBySlug[category].get(f.slug) ?? f.slug}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )
      )}
    </div>
  );
}
