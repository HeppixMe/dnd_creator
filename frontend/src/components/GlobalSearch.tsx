import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "../api/client";
import { useAuth } from "../context/AuthContext";
import type { Background, Character, ClassEntry, Item, Monster, Race, Spell } from "../types/api";

interface Result {
  label: string;
  sublabel: string;
  onSelect: () => void;
}

const CATEGORY_PATHS: Record<string, string> = {
  races: "/compendium/races",
  classes: "/compendium/classes",
  backgrounds: "/compendium/backgrounds",
  spells: "/compendium/spells",
  items: "/compendium/items",
  monsters: "/compendium/monsters",
};

export function GlobalSearch() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Reuse the same cached queries the compendium pages already fetch -
  // this component costs nothing extra once those pages have been visited.
  const { data: races } = useQuery({ queryKey: ["races"], queryFn: () => apiFetch<Race[]>("/compendium/races") });
  const { data: classes } = useQuery({ queryKey: ["classes"], queryFn: () => apiFetch<ClassEntry[]>("/compendium/classes") });
  const { data: backgrounds } = useQuery({ queryKey: ["backgrounds"], queryFn: () => apiFetch<Background[]>("/compendium/backgrounds") });
  const { data: spells } = useQuery({ queryKey: ["spells"], queryFn: () => apiFetch<Spell[]>("/compendium/spells") });
  const { data: items } = useQuery({ queryKey: ["items"], queryFn: () => apiFetch<Item[]>("/compendium/items") });
  const { data: monsters } = useQuery({ queryKey: ["monsters"], queryFn: () => apiFetch<Monster[]>("/compendium/monsters") });
  const { data: characters } = useQuery({
    queryKey: ["characters"],
    queryFn: () => apiFetch<Character[]>("/characters"),
    enabled: Boolean(user),
  });

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const q = query.trim().toLowerCase();
  const results: Result[] = [];

  if (q.length >= 2) {
    const addCategory = <T extends { name: string; slug: string }>(entries: T[] | undefined, categoryLabel: string, path: string) => {
      (entries ?? [])
        .filter((e) => e.name.toLowerCase().includes(q))
        .slice(0, 5)
        .forEach((e) => {
          results.push({
            label: e.name,
            sublabel: categoryLabel,
            onSelect: () => navigate(`${path}?q=${encodeURIComponent(e.name)}`),
          });
        });
    };
    addCategory(races, "Volk", CATEGORY_PATHS.races);
    addCategory(classes, "Klasse", CATEGORY_PATHS.classes);
    addCategory(backgrounds, "Hintergrund", CATEGORY_PATHS.backgrounds);
    addCategory(spells, "Zauberspruch", CATEGORY_PATHS.spells);
    addCategory(items, "Item", CATEGORY_PATHS.items);
    addCategory(monsters, "Gegner", CATEGORY_PATHS.monsters);
    (characters ?? [])
      .filter((c) => c.name.toLowerCase().includes(q))
      .slice(0, 5)
      .forEach((c) => {
        results.push({ label: c.name, sublabel: "Mein Charakter", onSelect: () => navigate(`/characters/${c.id}`) });
      });
  }

  return (
    <div className="global-search" ref={containerRef}>
      <input
        type="search"
        placeholder="Suche..."
        aria-label="Globale Suche"
        value={query}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
      />
      {open && q.length >= 2 && (
        <ul className="global-search-results">
          {results.length === 0 && <li className="hint">Keine Treffer.</li>}
          {results.map((r, i) => (
            <li key={i}>
              <button
                type="button"
                onClick={() => {
                  r.onSelect();
                  setOpen(false);
                  setQuery("");
                }}
              >
                <span>{r.label}</span>
                <span className="hint">{r.sublabel}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
