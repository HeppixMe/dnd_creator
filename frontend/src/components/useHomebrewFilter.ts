import { useState } from "react";
import { getShowHomebrewDefault } from "./HomebrewToggle";

export function useHomebrewFilter<T extends { isHomebrew: boolean; name: string }>(items: T[] | undefined) {
  const [showHomebrew, setShowHomebrew] = useState(getShowHomebrewDefault());
  const [search, setSearch] = useState("");

  const filtered = (items ?? []).filter(
    (item) =>
      (showHomebrew || !item.isHomebrew) &&
      (!search || item.name.toLowerCase().includes(search.toLowerCase()))
  );

  return { showHomebrew, setShowHomebrew, search, setSearch, filtered };
}
