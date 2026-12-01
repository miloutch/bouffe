import type { Recipe, ShoppingItemInput } from "./types";

export function normUnit(u: string | null): string | null {
  if (!u) return null;
  const s = u.trim().toLowerCase().replace(/\.$/, "");
  const map: Record<string, string> = {
    gr: "g",
    gramme: "g",
    grammes: "g",
    "c. à s": "c. à soupe",
    cas: "c. à soupe",
    "c à s": "c. à soupe",
    "cuillère à soupe": "c. à soupe",
    "cuillères à soupe": "c. à soupe",
    "c. à c": "c. à café",
    cac: "c. à café",
    "c à c": "c. à café",
    "cuillère à café": "c. à café",
    "cuillères à café": "c. à café",
  };
  return map[s] ?? s;
}

/** Ramène les unités convertibles à une base commune (g, ml). */
function toBase(q: number, unit: string | null): { q: number; unit: string | null } {
  switch (unit) {
    case "kg":
      return { q: q * 1000, unit: "g" };
    case "cl":
      return { q: q * 10, unit: "ml" };
    case "l":
      return { q: q * 1000, unit: "ml" };
    default:
      return { q, unit };
  }
}

export function formatQty(q: number | null, unit: string | null): string {
  if (q == null) return unit ?? "";
  let value = q;
  let u = unit;
  if (u === "g" && value >= 1000) {
    value /= 1000;
    u = "kg";
  }
  if (u === "ml" && value >= 1000) {
    value /= 1000;
    u = "l";
  }
  const rounded = Math.round(value * 100) / 100;
  const str = Number.isInteger(rounded) ? String(rounded) : String(rounded).replace(".", ",");
  return u ? `${str} ${u}` : str;
}

export interface PreviewItem extends ShoppingItemInput {
  staple: boolean;
}

/**
 * Regroupe les ingrédients de plusieurs recettes en une liste de courses :
 * même ingrédient normalisé + même unité → quantités additionnées.
 */
export function aggregateIngredients(recipes: Recipe[]): PreviewItem[] {
  const byKey = new Map<string, PreviewItem>();
  for (const r of recipes) {
    for (const ing of r.ingredients) {
      const canonical = (ing.canonical || ing.name).trim().toLowerCase();
      const base = ing.quantity != null ? toBase(ing.quantity, normUnit(ing.unit)) : { q: null, unit: normUnit(ing.unit) };
      const key = `${canonical}|${base.q == null ? "~" + (base.unit ?? "") : base.unit ?? ""}`;
      const existing = byKey.get(key);
      if (existing) {
        if (existing.quantity != null && base.q != null) existing.quantity += base.q;
        if (!existing.recipes.includes(r.title)) existing.recipes.push(r.title);
        existing.staple = existing.staple && ing.staple;
      } else {
        byKey.set(key, {
          label: ing.canonical ? capitalize(ing.canonical) : ing.name,
          canonical,
          quantity: base.q,
          unit: base.unit,
          extra: null,
          rayon: ing.rayon,
          recipes: [r.title],
          staple: ing.staple,
        });
      }
    }
  }
  return [...byKey.values()].sort((a, b) => a.rayon.localeCompare(b.rayon) || a.label.localeCompare(b.label));
}

export function capitalize(s: string): string {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}
