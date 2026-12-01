"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { FilterBar } from "@/components/FilterBar";
import { ShoppingPreview } from "@/components/ShoppingPreview";
import { IconCart, IconLeaf, IconMinus, IconPlus, IconSparkle, IconX } from "@/components/icons";
import { Button, Empty, ErrorBox, PageHeader, RecipeImage, Sheet, Spinner } from "@/components/ui";
import { planWeek, reasonFor, type Filters, type PlanCombo } from "@/lib/planner";
import { capitalize } from "@/lib/shopping";
import { useRecipes } from "@/lib/useRecipes";

export default function WeekPage() {
  const { recipes, error } = useRecipes();
  const [count, setCount] = useState(3);
  const [filters, setFilters] = useState<Filters>({});
  const [must, setMust] = useState<string[]>([]);
  const [pickOpen, setPickOpen] = useState(false);
  const [combos, setCombos] = useState<PlanCombo[] | null>(null);
  const [shopFor, setShopFor] = useState<PlanCombo | null>(null);

  const availableCats = useMemo(() => [...new Set(recipes?.flatMap((r) => r.categories) ?? [])], [recipes]);
  const byId = useMemo(() => new Map(recipes?.map((r) => [r.id, r])), [recipes]);

  const run = () => recipes && setCombos(planWeek(recipes, filters, count, must));
  const reset = () => setCombos(null);

  return (
    <main>
      <PageHeader
        eyebrow="Menu de la semaine"
        title="Les courses de la semaine"
        subtitle="Des recettes qui partagent leurs ingrédients frais, pour ne rien jeter."
      />
      {error && <ErrorBox message={error} />}
      {!recipes && !error && <Spinner />}
      {recipes && recipes.length < 2 && (
        <Empty icon="🗓️" title="Il faut au moins 2 recettes">
          <Link href="/ajouter" className="font-bold text-leaf">
            Ajoute des recettes
          </Link>{" "}
          pour composer un menu.
        </Empty>
      )}
      {recipes && recipes.length >= 2 && (
        <>
          <section className="mx-5 flex items-center justify-between rounded-2xl bg-card px-4 py-3.5 shadow-[0_1px_3px_rgba(28,42,30,0.06)]">
            <span>
              <span className="block font-extrabold">Nombre de repas</span>
              <span className="block text-xs text-muted">pour 2 personnes</span>
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Moins"
                className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-leaf text-leaf active:bg-lime-soft disabled:opacity-30"
                disabled={count <= 2}
                onClick={() => {
                  setCount(count - 1);
                  reset();
                }}
              >
                <IconMinus size={18} strokeWidth={2.6} />
              </button>
              <span className="w-6 text-center text-2xl font-extrabold">{count}</span>
              <button
                type="button"
                aria-label="Plus"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-leaf text-white active:bg-leaf-dark disabled:opacity-30"
                disabled={count >= 6}
                onClick={() => {
                  setCount(count + 1);
                  reset();
                }}
              >
                <IconPlus size={18} strokeWidth={2.6} />
              </button>
            </div>
          </section>

          <section className="mt-4">
            <p className="px-5 pb-2 text-sm font-bold">Plutôt… <span className="font-normal text-muted">(optionnel)</span></p>
            <FilterBar
              value={filters}
              onChange={(f) => {
                setFilters(f);
                reset();
              }}
              available={availableCats}
            />
          </section>

          <section className="mt-4 px-5">
            <p className="pb-2 text-sm font-bold">
              On a envie de… <span className="font-normal text-muted">(optionnel, on complète autour)</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {must.map((id) => (
                <span key={id} className="flex items-center gap-1.5 rounded-full bg-leaf py-2 pl-3.5 pr-2 text-sm font-semibold text-white">
                  {byId.get(id)?.emoji} {byId.get(id)?.title}
                  <button
                    type="button"
                    aria-label="Retirer"
                    onClick={() => {
                      setMust(must.filter((m) => m !== id));
                      reset();
                    }}
                  >
                    <IconX size={15} />
                  </button>
                </span>
              ))}
              {must.length < count - 1 && (
                <button
                  type="button"
                  onClick={() => setPickOpen(true)}
                  className="rounded-full border-2 border-dashed border-line px-3.5 py-1.5 text-sm font-semibold text-muted active:bg-mist"
                >
                  + Choisir un plat
                </button>
              )}
            </div>
          </section>

          <div className="px-5 pt-6">
            <Button className="w-full py-4 text-base" onClick={run}>
              <IconSparkle size={19} /> {combos ? "Chercher d'autres menus" : "Trouver les meilleurs menus"}
            </Button>
          </div>

          {combos && combos.length === 0 && (
            <p className="px-5 pt-4 text-center text-sm text-muted">Pas assez de recettes avec ces filtres pour {count} repas.</p>
          )}

          {combos && combos.length > 0 && (
            <ul className="mt-6 space-y-4 px-5">
              {combos.map((c, i) => (
                <li key={i} className="overflow-hidden rounded-2xl bg-card shadow-[0_1px_3px_rgba(28,42,30,0.08),0_6px_16px_-8px_rgba(28,42,30,0.12)]">
                  <div className="flex items-center justify-between gap-2 px-4 pb-3 pt-4">
                    <h2 className="text-lg font-extrabold">Menu {i + 1}</h2>
                    <span className="rounded-full bg-lime-soft px-2.5 py-1 text-[11px] font-bold text-leaf">
                      {c.shared.length > 0
                        ? `${c.shared.length} ingrédient${c.shared.length > 1 ? "s" : ""} frais partagé${c.shared.length > 1 ? "s" : ""}`
                        : "Aucun ingrédient partagé"}
                    </span>
                  </div>
                  <ul className="divide-y divide-line border-y border-line">
                    {c.recipes.map((r) => (
                      <li key={r.id}>
                        <Link href={`/recette/${r.id}`} className="flex items-center gap-3 px-4 py-2.5 active:bg-mist">
                          <RecipeImage recipe={r} className="h-12 w-12 shrink-0 rounded-xl" emojiSize="text-2xl" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-bold">{r.title}</span>
                            <span className="block text-xs text-muted">{reasonFor(r)}</span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <div className="space-y-2 px-4 py-3 text-sm">
                    {c.shared.length > 0 && (
                      <p>
                        <span className="inline-flex items-center gap-1 font-bold text-leaf">
                          <IconLeaf size={15} /> Réutilisés :
                        </span>{" "}
                        {c.shared.map((s) => `${capitalize(s.canonical)} (×${s.recipes.length})`).join(", ")}
                      </p>
                    )}
                    {c.single.length > 0 && (
                      <p className="text-muted">
                        <span className="font-bold">Pour une seule recette : </span>
                        {c.single.map((s) => s.canonical).join(", ")}
                      </p>
                    )}
                  </div>
                  <div className="px-4 pb-4">
                    <Button variant="secondary" className="w-full" onClick={() => setShopFor(c)}>
                      <IconCart size={18} /> Faire les courses de ce menu
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <Sheet open={pickOpen} onClose={() => setPickOpen(false)} title="On a envie de…">
            <ul className="space-y-1.5 pb-6">
              {recipes
                .filter((r) => !must.includes(r.id))
                .sort((a, b) => a.title.localeCompare(b.title, "fr"))
                .map((r) => (
                  <li key={r.id}>
                    <button
                      type="button"
                      className="flex w-full items-center gap-3 rounded-2xl bg-card p-2 pr-3 text-left active:bg-mist"
                      onClick={() => {
                        setMust([...must, r.id]);
                        setPickOpen(false);
                        reset();
                      }}
                    >
                      <RecipeImage recipe={r} className="h-12 w-12 shrink-0 rounded-xl" emojiSize="text-2xl" />
                      <span className="flex-1 font-bold">{r.title}</span>
                    </button>
                  </li>
                ))}
            </ul>
          </Sheet>

          {shopFor && <ShoppingPreview recipes={shopFor.recipes} open onClose={() => setShopFor(null)} />}
        </>
      )}
    </main>
  );
}
