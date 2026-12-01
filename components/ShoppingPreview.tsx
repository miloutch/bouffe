"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { api } from "@/lib/client";
import { aggregateIngredients, formatQty } from "@/lib/shopping";
import type { Recipe } from "@/lib/types";
import { Button, Sheet } from "./ui";

/** Aperçu des courses pour une ou plusieurs recettes, avant ajout à la liste partagée. */
export function ShoppingPreview({ recipes, open, onClose }: { recipes: Recipe[]; open: boolean; onClose: () => void }) {
  const router = useRouter();
  const items = useMemo(() => aggregateIngredients(recipes), [recipes]);
  const [excluded, setExcluded] = useState<Set<number> | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Par défaut, les basiques du placard sont décochés.
  const off = excluded ?? new Set(items.flatMap((it, i) => (it.staple ? [i] : [])));
  const toggle = (i: number) => {
    const next = new Set(off);
    if (next.has(i)) next.delete(i);
    else next.add(i);
    setExcluded(next);
  };

  const add = async () => {
    setSaving(true);
    setError(null);
    try {
      await api("/api/shopping", {
        method: "POST",
        json: {
          items: items
            .filter((_, i) => !off.has(i))
            .map((it) => ({
              label: it.label,
              canonical: it.canonical,
              quantity: it.quantity,
              unit: it.unit,
              extra: it.extra,
              rayon: it.rayon,
              recipes: it.recipes,
            })),
        },
      });
      router.push("/courses");
    } catch (e) {
      setError((e as Error).message);
      setSaving(false);
    }
  };

  const count = items.length - off.size;

  return (
    <Sheet open={open} onClose={onClose} title="Ajouter aux courses">
      <p className="mb-3 text-sm text-muted">
        Décoche ce que vous avez déjà. Les basiques du placard sont décochés d&apos;office.
      </p>
      <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-card">
        {items.map((it, i) => (
          <li key={i}>
            <label className="flex items-center gap-3 px-3.5 py-3">
              <input type="checkbox" className="h-5 w-5 accent-leaf" checked={!off.has(i)} onChange={() => toggle(i)} />
              <span className={`flex-1 ${off.has(i) ? "text-muted line-through" : ""}`}>
                {it.label}
                {recipes.length > 1 && it.recipes.length > 1 && (
                  <span className="ml-1.5 rounded-full bg-lime-soft px-2 py-0.5 text-[11px] font-bold text-leaf">
                    ×{it.recipes.length} recettes
                  </span>
                )}
              </span>
              <span className="text-sm font-semibold text-muted">{formatQty(it.quantity, it.unit)}</span>
            </label>
          </li>
        ))}
      </ul>
      {error && <p className="mt-3 text-sm text-red-700">{error}</p>}
      <div className="sticky bottom-0 bg-paper py-4">
        <Button className="w-full" onClick={add} disabled={saving || count === 0}>
          {saving ? "Ajout…" : `Ajouter ${count} article${count > 1 ? "s" : ""} à la liste`}
        </Button>
      </div>
    </Sheet>
  );
}
