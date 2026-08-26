import type { ReactNode } from "react";
import { FavoriteStar } from "./FavoriteStar";
import type { Favorite } from "../types/api";

interface Props {
  name: string;
  isHomebrew: boolean;
  description: string;
  imageUrl?: string | null;
  category: Favorite["category"];
  slug: string;
  children?: ReactNode;
}

export function CompendiumCard({ name, isHomebrew, description, imageUrl, category, slug, children }: Props) {
  return (
    <div className="card compendium-card">
      <div className="compendium-card-image">
        {imageUrl ? <img src={imageUrl} alt={name} loading="lazy" /> : <div className="image-placeholder">{name.charAt(0)}</div>}
      </div>
      <div className="compendium-card-body">
        <h3>
          {name} {isHomebrew && <span className="badge">Homebrew</span>}
          <FavoriteStar category={category} slug={slug} />
        </h3>
        <p>{description}</p>
        {children}
      </div>
    </div>
  );
}
