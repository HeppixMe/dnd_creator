import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "../api/client";
import { useAuth } from "../context/AuthContext";
import type { Favorite } from "../types/api";

interface Props {
  category: Favorite["category"];
  slug: string;
}

// Renders nothing for logged-out visitors - favorites are per-account.
export function FavoriteStar({ category, slug }: Props) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data: favorites } = useQuery({
    queryKey: ["favorites"],
    queryFn: () => apiFetch<Favorite[]>("/favorites"),
    enabled: Boolean(user),
  });

  if (!user) return null;

  const isFavorite = (favorites ?? []).some((f) => f.category === category && f.slug === slug);

  const toggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isFavorite) {
      await apiFetch(`/favorites/${category}/${slug}`, { method: "DELETE" });
    } else {
      await apiFetch("/favorites", { method: "POST", body: { category, slug } });
    }
    queryClient.invalidateQueries({ queryKey: ["favorites"] });
  };

  return (
    <button
      type="button"
      className={`favorite-star${isFavorite ? " active" : ""}`}
      onClick={toggle}
      aria-label={isFavorite ? "Aus Favoriten entfernen" : "Zu Favoriten hinzufügen"}
      aria-pressed={isFavorite}
      title={isFavorite ? "Aus Favoriten entfernen" : "Zu Favoriten hinzufügen"}
    >
      {isFavorite ? "★" : "☆"}
    </button>
  );
}
