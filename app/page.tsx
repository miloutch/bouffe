"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { UpdateButton } from "@/components/AppUpdater";
import { FilterBar } from "@/components/FilterBar";
import { RecipeCard } from "@/components/RecipeCard";
import { IconSearch } from "@/components/icons";
import { Empty, ErrorBox, PageHeader, SectionTitle, Spinner } from "@/components/ui";
import { applyFilters, type Filters } from "@/lib/planner";
import { useRecipes } from "@/lib/useRecipes";

type Sort = "oubliees" | "recentes" | "az";

const SORTS: { id: Sort; label: string }[] = [
  { id: "oubliees", label: "Les plus oubliées" },
  { id: "recentes", label: "Les plus récentes" },
  { id: "az", label: "A → Z" },
];

function normalize(s: string) {
  return s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

export default function LibraryPage() {
  const { recipes, error } = useRecipes();
  const [filters, setFilters] = useState<Filters>({});
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("oubliees");

  const shown = useMemo(() => {
    if (!recipes) return [];
    const q = normalize(query.trim());
    const list = applyFilters(recipes, filters).filter(
      (r) =>
        !q ||
        normalize(r.title).includes(q) ||
        r.ingredients.some((i) => normalize(i.canonical || i.name).includes(q)),
    );
    return list.sort((a, b) => {
      if (sort === "az") return a.title.localeCompare(b.title, "fr");
      if (sort === "recentes") return b.created_at.localeCompare(a.created_at);
      // jamais faites d'abord, puis les plus anciennes
      return (a.last_cooked_on ?? "").localeCompare(b.last_cooked_on ?? "");
    });
  }, [recipes, filters, query, sort]);

  const availableCats = useMemo(() => [...new Set(recipes?.flatMap((r) => r.categories) ?? [])], [recipes]);
  const browsing = !query.trim() && !filters.temperature && !filters.maxMinutes && !filters.categories?.length;
  // Carrousel "à redécouvrir" : les plus oubliées, seulement quand on ne cherche rien.
  const forgotten = useMemo(
    () =>
      recipes && recipes.length >= 4
        ? [...recipes].sort((a, b) => (a.last_cooked_on ?? "").localeCompare(b.last_cooked_on ?? "")).slice(0, 6)
        : [],
    [recipes],
  );

  return (
    <main>
      <PageHeader
        eyebrow="Le carnet"
        title="Nos recettes"
        subtitle={recipes ? `${recipes.length} recette${recipes.length > 1 ? "s" : ""} à cuisiner à deux` : undefined}
        right={<UpdateButton />}
      />
      {error && <ErrorBox message={error} />}
      {!recipes && !error && <Spinner />}
      {recipes && recipes.length === 0 && (
        <Empty icon="📸" title="Le carnet est vide">
          Ajoute ta première recette depuis une capture d&apos;écran Instagram.
          <div className="mt-5">
            <Link href="/ajouter" className="inline-block rounded-xl bg-leaf px-5 py-3 font-bold text-white">
              Ajouter une recette
            </Link>
          </div>
        </Empty>
      )}
      {recipes && recipes.length > 0 && (
        <>
          <div className="px-5 pb-3">
            <label className="flex items-center gap-2.5 rounded-full bg-card px-4 py-3 shadow-[0_1px_3px_rgba(28,42,30,0.08)] focus-within:ring-2 focus-within:ring-leaf/30">
              <IconSearch size={19} className="shrink-0 text-muted" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Un plat, un ingrédient (ex. courgette)"
                className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted"
              />
            </label>
          </div>
          <FilterBar value={filters} onChange={setFilters} available={availableCats} />

          {browsing && forgotten.length > 0 && (
            <section className="pt-6">
              <div className="px-5">
                <SectionTitle>À redécouvrir</SectionTitle>
              </div>
              <ul className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 pb-2">
                {forgotten.map((r) => (
                  <li key={r.id} className="w-[78%] shrink-0 snap-start">
                    <RecipeCard recipe={r} variant="feature" />
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="px-5 pt-6">
            <SectionTitle
              right={
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value as Sort)}
                  className="rounded-lg bg-transparent py-1 text-right text-sm font-bold text-leaf outline-none"
                  aria-label="Trier"
                >
                  {SORTS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              }
            >
              {browsing ? "Tout le carnet" : `${shown.length} résultat${shown.length > 1 ? "s" : ""}`}
            </SectionTitle>
            <ul className="grid grid-cols-2 gap-3">
              {shown.map((r) => (
                <li key={r.id}>
                  <RecipeCard recipe={r} />
                </li>
              ))}
            </ul>
            {shown.length === 0 && <p className="py-8 text-center text-muted">Aucune recette ne correspond.</p>}
          </section>
        </>
      )}
    </main>
  );
}
