"use client";

import { CATEGORIES, type Category, type Temperature } from "@/lib/types";
import type { Filters } from "@/lib/planner";
import { IconBolt, IconFlame, IconSnow } from "./icons";
import { Chip } from "./ui";

export function FilterBar({
  value,
  onChange,
  available,
}: {
  value: Filters;
  onChange: (f: Filters) => void;
  /** Catégories réellement présentes (pour ne pas afficher de filtres vides) */
  available?: Category[];
}) {
  const cats = available ? CATEGORIES.filter((c) => available.includes(c)) : CATEGORIES;
  const toggleCat = (c: Category) => {
    const cur = value.categories ?? [];
    onChange({ ...value, categories: cur.includes(c) ? cur.filter((x) => x !== c) : [...cur, c] });
  };
  const setTemp = (t: Temperature | null) => onChange({ ...value, temperature: value.temperature === t ? null : t });
  return (
    <div className="no-scrollbar flex gap-2 overflow-x-auto px-5 pb-1">
      <Chip active={value.maxMinutes === 30} onClick={() => onChange({ ...value, maxMinutes: value.maxMinutes === 30 ? null : 30 })}>
        <IconBolt size={15} /> Rapide
      </Chip>
      <Chip active={value.temperature === "chaud"} onClick={() => setTemp("chaud")}>
        <IconFlame size={15} /> Chaud
      </Chip>
      <Chip active={value.temperature === "froid"} onClick={() => setTemp("froid")}>
        <IconSnow size={15} /> Froid
      </Chip>
      {cats.length > 0 && <span className="my-1.5 w-px shrink-0 bg-line" />}
      {cats.map((c) => (
        <Chip key={c} active={value.categories?.includes(c)} onClick={() => toggleCat(c)}>
          {c}
        </Chip>
      ))}
    </div>
  );
}
