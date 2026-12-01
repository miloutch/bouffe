"use client";

import Link from "next/link";
import type { RecipeWithStats } from "@/lib/types";
import { reasonFor } from "@/lib/planner";
import { IconClock, IconFlame, IconSnow } from "./icons";
import { Badge, RecipeImage } from "./ui";

function Stars({ value }: { value: number }) {
  return <span className="text-tangerine">★ {value.toFixed(1).replace(".", ",")}</span>;
}

/**
 * Carte recette façon box repas : grande photo, badges, titre, infos.
 * - "grid"    : carte verticale (grilles 2 colonnes / carrousel)
 * - "feature" : grande carte pleine largeur
 * - "row"     : ligne compacte avec vignette
 */
export function RecipeCard({
  recipe: r,
  hint,
  variant = "grid",
}: {
  recipe: RecipeWithStats;
  hint?: string;
  variant?: "grid" | "feature" | "row";
}) {
  const status = hint ?? reasonFor(r);
  const never = !r.last_cooked_on;
  const quick = r.prep_minutes != null && r.prep_minutes <= 30;

  if (variant === "row") {
    return (
      <Link href={`/recette/${r.id}`} className="flex items-center gap-3 rounded-2xl bg-card p-2 pr-3 shadow-[0_1px_3px_rgba(28,42,30,0.07)] active:bg-mist">
        <RecipeImage recipe={r} className="h-16 w-16 shrink-0 rounded-xl" emojiSize="text-3xl" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold">{r.title}</p>
          <p className={`mt-0.5 truncate text-xs font-semibold ${never ? "text-tangerine" : "text-leaf"}`}>{status}</p>
        </div>
      </Link>
    );
  }

  const feature = variant === "feature";
  return (
    <Link
      href={`/recette/${r.id}`}
      className="group block h-full overflow-hidden rounded-2xl bg-card shadow-[0_1px_3px_rgba(28,42,30,0.08),0_6px_16px_-8px_rgba(28,42,30,0.12)] transition-transform active:scale-[0.98]"
    >
      <div className="relative">
        <RecipeImage
          recipe={r}
          className={`w-full ${feature ? "aspect-[16/10]" : "aspect-[4/3]"}`}
          emojiSize={feature ? "text-7xl" : "text-5xl"}
        />
        <div className="absolute left-2 top-2 flex flex-wrap gap-1">
          {never && <Badge tone="tangerine">Jamais testée</Badge>}
          {quick && (feature || !never) && <Badge tone="white">⚡ Rapide</Badge>}
        </div>
      </div>
      <div className={feature ? "p-4" : "p-3"}>
        <p className={`font-extrabold leading-snug tracking-tight ${feature ? "line-clamp-2 text-lg" : "line-clamp-2 text-[15px]"}`}>{r.title}</p>
        {r.categories.length > 0 && (
          <p className="mt-0.5 truncate text-xs font-medium text-muted">{r.categories.join(" · ")}</p>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-muted">
          {r.prep_minutes != null && (
            <span className="inline-flex items-center gap-1">
              <IconClock size={14} /> {r.prep_minutes} min
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            {r.temperature === "froid" ? <IconSnow size={14} /> : <IconFlame size={14} />}
            {r.temperature === "froid" ? "Froid" : "Chaud"}
          </span>
          {r.avg_rating != null && <Stars value={r.avg_rating} />}
        </div>
        {!never && <p className="mt-1.5 truncate text-xs font-semibold text-leaf">{status}</p>}
        {never && hint && <p className="mt-1.5 truncate text-xs font-semibold text-tangerine">{hint}</p>}
      </div>
    </Link>
  );
}
