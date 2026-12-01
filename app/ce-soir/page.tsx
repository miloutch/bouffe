"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { FilterBar } from "@/components/FilterBar";
import { RecipeCard } from "@/components/RecipeCard";
import { IconDice } from "@/components/icons";
import { Empty, ErrorBox, PageHeader, SectionTitle, Spinner } from "@/components/ui";
import { applyFilters, suggestTonight, type Filters } from "@/lib/planner";
import { useRecipes } from "@/lib/useRecipes";
import type { RecipeWithStats } from "@/lib/types";

export default function TonightPage() {
  const { recipes, error } = useRecipes();
  const [filters, setFilters] = useState<Filters>({});
  const [ideas, setIdeas] = useState<RecipeWithStats[] | null>(null);
  const [seen, setSeen] = useState<string[]>([]);

  const availableCats = useMemo(() => [...new Set(recipes?.flatMap((r) => r.categories) ?? [])], [recipes]);
  const poolSize = recipes ? applyFilters(recipes, filters).length : 0;

  const propose = (fresh: boolean) => {
    if (!recipes) return;
    const exclude = fresh ? [] : seen;
    let next = suggestTonight(recipes, filters, 3, exclude);
    if (next.length === 0 && exclude.length) next = suggestTonight(recipes, filters, 3); // on a tout vu : on recommence
    setIdeas(next);
    setSeen(fresh ? next.map((r) => r.id) : [...exclude, ...next.map((r) => r.id)]);
  };

  return (
    <main>
      <PageHeader eyebrow="Ce soir" title="On mange quoi ?" subtitle="Des idées parmi ce que vous n'avez pas mangé depuis longtemps." />
      {error && <ErrorBox message={error} />}
      {!recipes && !error && <Spinner />}
      {recipes && recipes.length === 0 && (
        <Empty icon="🍳" title="Pas encore de recettes">
          <Link href="/ajouter" className="font-bold text-leaf">
            Ajoute quelques recettes
          </Link>{" "}
          pour avoir des propositions.
        </Empty>
      )}
      {recipes && recipes.length > 0 && (
        <>
          <p className="px-5 pb-2 text-sm font-bold">Plutôt…</p>
          <FilterBar
            value={filters}
            onChange={(f) => {
              setFilters(f);
              setIdeas(null);
              setSeen([]);
            }}
            available={availableCats}
          />
          <div className="px-5 pt-5">
            <button
              type="button"
              onClick={() => propose(ideas === null)}
              disabled={poolSize === 0}
              className="relative flex w-full items-center gap-4 overflow-hidden rounded-3xl bg-leaf p-5 text-left text-white shadow-lg shadow-leaf/25 transition-transform active:scale-[0.98] disabled:opacity-40"
            >
              <span className="pointer-events-none absolute -right-6 -top-8 h-32 w-32 rounded-full bg-lime/30" />
              <span className="pointer-events-none absolute -bottom-10 right-16 h-20 w-20 rounded-full bg-lime/20" />
              <span className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15">
                <IconDice size={30} />
              </span>
              <span className="relative">
                <span className="block text-lg font-extrabold leading-tight">{ideas ? "D'autres idées" : "Propose-moi 3 idées"}</span>
                <span className="mt-0.5 block text-sm text-white/80">
                  {poolSize} recette{poolSize > 1 ? "s" : ""} possible{poolSize > 1 ? "s" : ""}
                </span>
              </span>
            </button>
            {poolSize === 0 && <p className="mt-2 text-center text-sm text-muted">Aucune recette avec ces filtres.</p>}
          </div>
          {ideas && (
            <section className="px-5 pt-7">
              <SectionTitle>Nos idées</SectionTitle>
              <ul className="space-y-4">
                {ideas.map((r) => (
                  <li key={r.id}>
                    <RecipeCard recipe={r} variant="feature" />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </main>
  );
}
