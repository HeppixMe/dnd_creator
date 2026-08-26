import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getShowHomebrewDefault } from "./HomebrewToggle";

// Pure and exported separately so it can be unit-tested without rendering
// a component or a DOM.
export function filterCompendiumItems<T extends { isHomebrew: boolean; name: string }>(
  items: T[] | undefined,
  showHomebrew: boolean,
  search: string
): T[] {
  return (items ?? []).filter(
    (item) =>
      (showHomebrew || !item.isHomebrew) &&
      (!search || item.name.toLowerCase().includes(search.toLowerCase()))
  );
}

export function useHomebrewFilter<T extends { isHomebrew: boolean; name: string }>(items: T[] | undefined) {
  const [searchParams] = useSearchParams();
  const [showHomebrew, setShowHomebrew] = useState(getShowHomebrewDefault());
  const [search, setSearch] = useState(searchParams.get("q") ?? "");

  const filtered = filterCompendiumItems(items, showHomebrew, search);

  return { showHomebrew, setShowHomebrew, search, setSearch, filtered };
}
