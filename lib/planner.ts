import { STYLES, type Category, type RecipeWithStats, type Temperature } from "./types";

/** Healthy / Gourmand ne comptent pas pour la variété : sinon toutes les recettes se "ressembleraient". */
const dishTypes = (r: RecipeWithStats) => r.categories.filter((c) => !(STYLES as readonly string[]).includes(c));

export interface Filters {
  categories?: Category[];
  temperature?: Temperature | null;
  maxMinutes?: number | null;
}

const DAY = 24 * 3600 * 1000;

export function daysSince(date: string | null, today = new Date()): number | null {
  if (!date) return null;
  const d = new Date(date + "T12:00:00");
  return Math.max(0, Math.round((today.getTime() - d.getTime()) / DAY));
}

export function applyFilters(recipes: RecipeWithStats[], f: Filters): RecipeWithStats[] {
  return recipes.filter(
    (r) =>
      (!f.categories?.length || r.categories.some((c) => f.categories!.includes(c))) &&
      (!f.temperature || r.temperature === f.temperature) &&
      (!f.maxMinutes || (r.prep_minutes ?? 0) <= f.maxMinutes),
  );
}

/**
 * Envie d'un plat : plus ça fait longtemps qu'on ne l'a pas mangé, plus il a de chances de sortir.
 * Les plats jamais faits ont une envie "moyenne-haute" (à tester !). Les plats faits il y a
 * moins d'une semaine sont fortement pénalisés. Les plats bien notés ont un petit bonus.
 */
export function craving(r: RecipeWithStats, today = new Date()): number {
  const d = daysSince(r.last_cooked_on, today);
  let w = d == null ? 45 : Math.min(d, 120);
  if (d != null && d < 7) w = 1;
  if (r.avg_rating != null) w *= 0.7 + r.avg_rating * 0.12; // 1★ → 0.82, 5★ → 1.3
  return w + 1;
}

export function reasonFor(r: RecipeWithStats, today = new Date()): string {
  const d = daysSince(r.last_cooked_on, today);
  if (d == null) return "Jamais testée";
  if (d === 0) return "Faite aujourd'hui";
  if (d === 1) return "Faite hier";
  if (d < 14) return `Faite il y a ${d} jours`;
  if (d < 60) return `Pas mangée depuis ${Math.round(d / 7)} semaines`;
  return `Pas mangée depuis ${Math.round(d / 30)} mois`;
}

function weightedPick<T>(items: T[], weight: (t: T) => number, rand: () => number): T | null {
  const total = items.reduce((s, t) => s + weight(t), 0);
  if (!items.length || total <= 0) return null;
  let x = rand() * total;
  for (const t of items) {
    x -= weight(t);
    if (x <= 0) return t;
  }
  return items[items.length - 1];
}

/** Propositions pour ce soir. */
export function suggestTonight(
  recipes: RecipeWithStats[],
  f: Filters,
  count = 3,
  exclude: string[] = [],
  rand = Math.random,
): RecipeWithStats[] {
  let pool = applyFilters(recipes, f).filter((r) => !exclude.includes(r.id));
  const picked: RecipeWithStats[] = [];
  while (picked.length < count && pool.length) {
    const p = weightedPick(pool, (r) => craving(r), rand);
    if (!p) break;
    picked.push(p);
    pool = pool.filter((r) => r.id !== p.id);
  }
  return picked;
}

// ---------- Plan de la semaine anti-gaspi ----------

export interface PlanCombo {
  recipes: RecipeWithStats[];
  score: number;
  /** Ingrédients frais partagés par au moins 2 recettes */
  shared: { canonical: string; recipes: string[] }[];
  /** Ingrédients frais utilisés par une seule recette (risque de gaspi) */
  single: { canonical: string; recipe: string }[];
}

function perishables(r: RecipeWithStats): Set<string> {
  return new Set(
    r.ingredients.filter((i) => i.perishable && !i.staple).map((i) => (i.canonical || i.name).trim().toLowerCase()),
  );
}

function evaluate(combo: RecipeWithStats[], today: Date): PlanCombo {
  const usage = new Map<string, string[]>();
  for (const r of combo) for (const p of perishables(r)) usage.set(p, [...(usage.get(p) ?? []), r.title]);
  const shared: PlanCombo["shared"] = [];
  const single: PlanCombo["single"] = [];
  for (const [canonical, rs] of usage) {
    if (rs.length > 1) shared.push({ canonical, recipes: rs });
    else single.push({ canonical, recipe: rs[0] });
  }
  shared.sort((a, b) => b.recipes.length - a.recipes.length);

  let score = 0;
  score += shared.reduce((s, x) => s + (x.recipes.length - 1) * 4, 0); // réutilisation
  score -= single.length * 1; // chaque ingrédient frais acheté pour une seule recette
  score += combo.reduce((s, r) => s + Math.log(craving(r, today)), 0); // envie / pas mangé depuis longtemps
  // Variété : pénaliser les catégories répétées
  const cats = new Map<string, number>();
  for (const r of combo) for (const c of dishTypes(r)) cats.set(c, (cats.get(c) ?? 0) + 1);
  for (const n of cats.values()) if (n > 1) score -= (n - 1) * 3;

  return { recipes: combo, score, shared, single };
}

/**
 * Cherche plusieurs combinaisons de `count` recettes qui partagent un maximum d'ingrédients frais,
 * en privilégiant les plats pas mangés depuis longtemps et la variété.
 * Recherche gloutonne répétée depuis des points de départ aléatoires.
 */
export function planWeek(
  recipes: RecipeWithStats[],
  f: Filters,
  count: number,
  mustInclude: string[] = [],
  rand = Math.random,
  today = new Date(),
): PlanCombo[] {
  const forced = recipes.filter((r) => mustInclude.includes(r.id));
  const pool = applyFilters(recipes, f).filter((r) => !mustInclude.includes(r.id));
  const need = Math.max(0, count - forced.length);
  if (pool.length < need) return [];

  const sets = new Map(recipes.map((r) => [r.id, perishables(r)]));
  const seen = new Set<string>();
  const results: PlanCombo[] = [];
  const tries = Math.min(300, 30 + pool.length * 6);

  for (let t = 0; t < tries; t++) {
    const chosen = [...forced];
    const available = [...pool];
    if (!chosen.length) {
      const seed = weightedPick(available, (r) => craving(r, today), rand)!;
      chosen.push(seed);
      available.splice(available.indexOf(seed), 1);
    }
    while (chosen.length < count && available.length) {
      const inBasket = new Set(chosen.flatMap((r) => [...sets.get(r.id)!]));
      const chosenCats = new Set(chosen.flatMap(dishTypes));
      let best: RecipeWithStats | null = null;
      let bestGain = -Infinity;
      for (const r of available) {
        const own = sets.get(r.id)!;
        let overlap = 0;
        for (const p of own) if (inBasket.has(p)) overlap++;
        const newOnes = own.size - overlap;
        const catClash = dishTypes(r).filter((c) => chosenCats.has(c)).length;
        const gain = overlap * 4 - newOnes * 0.6 - catClash * 3 + Math.log(craving(r, today)) + rand() * 3;
        if (gain > bestGain) {
          bestGain = gain;
          best = r;
        }
      }
      if (!best) break;
      chosen.push(best);
      available.splice(available.indexOf(best), 1);
    }
    if (chosen.length < count) continue;
    const key = chosen
      .map((r) => r.id)
      .sort()
      .join(",");
    if (seen.has(key)) continue;
    seen.add(key);
    results.push(evaluate(chosen, today));
  }

  results.sort((a, b) => b.score - a.score);
  // Garder des combinaisons assez différentes les unes des autres
  const picked: PlanCombo[] = [];
  for (const c of results) {
    const ids = new Set(c.recipes.map((r) => r.id));
    const tooClose = picked.some((p) => {
      const common = p.recipes.filter((r) => ids.has(r.id) && !mustInclude.includes(r.id)).length;
      return common > Math.max(0, Math.floor(need / 2));
    });
    if (!tooClose) picked.push(c);
    if (picked.length === 3) break;
  }
  return picked;
}
