"use client";

import { useState, type ReactNode } from "react";
import { CATEGORIES, RAYONS, STYLES, type Ingredient, type RecipeInput } from "@/lib/types";

const isStyle = (c: string) => (STYLES as readonly string[]).includes(c);
import { CoverPicker, type CoverSuggestion } from "./CoverPicker";
import { IconFlame, IconPlus, IconSnow } from "./icons";
import { Button, Chip, fieldInput as input, fieldLabel as label } from "./ui";

export const EMPTY_RECIPE: RecipeInput = {
  title: "",
  emoji: "🍽️",
  source_url: null,
  photo_url: null,
  servings: 2,
  categories: [],
  temperature: "chaud",
  prep_minutes: null,
  ingredients: [],
  steps: [],
  notes: null,
};

const emptyIngredient = (): Ingredient => ({
  quantity: null,
  unit: null,
  name: "",
  canonical: "",
  rayon: "Autre",
  perishable: false,
  staple: false,
});

let keySeq = 0;
const nextKey = () => ++keySeq;

/** Champ quantité qui accepte "0,5", "1.5" ou "1/2" sans perdre la saisie en cours. */
function QtyInput({ value, onChange }: { value: number | null; onChange: (q: number | null) => void }) {
  const [text, setText] = useState(value == null ? "" : String(value).replace(".", ","));
  return (
    <input
      aria-label="Quantité"
      inputMode="decimal"
      className="w-16 rounded-lg bg-card px-2 py-2 text-right outline-none"
      value={text}
      onChange={(e) => {
        const v = e.target.value;
        setText(v);
        const s = v.trim().replace(",", ".");
        if (s === "") onChange(null);
        else if (/^\d+(\.\d+)?$/.test(s)) onChange(parseFloat(s));
        else if (/^\d+\/\d+$/.test(s)) {
          const [a, b] = s.split("/").map(Number);
          if (b) onChange(a / b);
        }
      }}
    />
  );
}

function Card({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl bg-card p-4 shadow-[0_1px_3px_rgba(28,42,30,0.06)]">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h2 className="text-base font-extrabold">{title}</h2>
        {hint && <span className="text-xs text-muted">{hint}</span>}
      </div>
      {children}
    </section>
  );
}

export function RecipeForm({
  initial,
  submitLabel,
  onSubmit,
  saving,
  coverSuggestions,
}: {
  initial: RecipeInput;
  submitLabel: string;
  onSubmit: (r: RecipeInput) => void;
  saving?: boolean;
  coverSuggestions?: CoverSuggestion[];
}) {
  const [uploading, setUploading] = useState(false);
  const [r, setR] = useState<RecipeInput>(initial);
  const [stepsText, setStepsText] = useState(initial.steps.join("\n"));
  const [openIng, setOpenIng] = useState<number | null>(null);
  const [keys, setKeys] = useState<number[]>(() => initial.ingredients.map(() => nextKey()));

  const set = <K extends keyof RecipeInput>(k: K, v: RecipeInput[K]) => setR((cur) => ({ ...cur, [k]: v }));
  const setIng = (i: number, patch: Partial<Ingredient>) =>
    set(
      "ingredients",
      r.ingredients.map((ing, j) => (j === i ? { ...ing, ...patch } : ing)),
    );

  const submit = () => {
    const steps = stepsText
      .split(/\n+/)
      .map((s) => s.replace(/^\s*\d+[.)-]\s*/, "").trim())
      .filter(Boolean);
    const ingredients = r.ingredients
      .filter((i) => i.name.trim())
      .map((i) => ({ ...i, name: i.name.trim(), canonical: (i.canonical || i.name).trim().toLowerCase() }));
    onSubmit({ ...r, title: r.title.trim(), steps, ingredients, source_url: r.source_url?.trim() || null });
  };

  return (
    <form
      className="space-y-3 px-5"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <CoverPicker
        value={r.photo_url}
        onChange={(url) => set("photo_url", url)}
        onBusyChange={setUploading}
        suggestions={coverSuggestions}
      />

      <Card title="L'essentiel">
        <div className="flex gap-3">
          <div className="w-16">
            <label className={label} htmlFor="emoji">
              Icône
            </label>
            <input id="emoji" className={`${input} px-1 text-center text-2xl`} value={r.emoji} onChange={(e) => set("emoji", e.target.value)} />
          </div>
          <div className="flex-1">
            <label className={label} htmlFor="title">
              Nom du plat
            </label>
            <input id="title" required className={input} value={r.title} onChange={(e) => set("title", e.target.value)} />
          </div>
        </div>

        <div className="mt-4 flex gap-3">
          <div className="flex-1">
            <span className={label}>Servi</span>
            <div className="flex gap-2">
              <Chip active={r.temperature === "chaud"} onClick={() => set("temperature", "chaud")}>
                <IconFlame size={15} /> Chaud
              </Chip>
              <Chip active={r.temperature === "froid"} onClick={() => set("temperature", "froid")}>
                <IconSnow size={15} /> Froid
              </Chip>
            </div>
          </div>
          <div className="w-28">
            <label className={label} htmlFor="minutes">
              Temps (min)
            </label>
            <input
              id="minutes"
              inputMode="numeric"
              className={input}
              value={r.prep_minutes ?? ""}
              onChange={(e) => set("prep_minutes", e.target.value ? Math.max(0, parseInt(e.target.value, 10) || 0) : null)}
            />
          </div>
        </div>

        <div className="mt-4">
          <span className={label}>Style</span>
          <div className="flex flex-wrap gap-2">
            {STYLES.map((c) => (
              <Chip
                key={c}
                active={r.categories.includes(c)}
                onClick={() =>
                  set("categories", r.categories.includes(c) ? r.categories.filter((x) => x !== c) : [c, ...r.categories.filter((x) => !isStyle(x))])
                }
              >
                {c === "Healthy" ? "🥗" : "🧀"} {c}
              </Chip>
            ))}
          </div>
        </div>

        <div className="mt-4">
          <span className={label}>Type de plat</span>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.filter((c) => !isStyle(c)).map((c) => (
              <Chip
                key={c}
                active={r.categories.includes(c)}
                onClick={() => set("categories", r.categories.includes(c) ? r.categories.filter((x) => x !== c) : [...r.categories, c])}
              >
                {c}
              </Chip>
            ))}
          </div>
        </div>
      </Card>

      <Card title={`Ingrédients · ${r.servings} pers.`} hint="⋯ pour le rayon">
        <ul className="space-y-2">
          {r.ingredients.map((ing, i) => (
            <li key={keys[i]} className="rounded-xl bg-paper p-1.5">
              <div className="flex gap-1.5">
                <QtyInput value={ing.quantity} onChange={(q) => setIng(i, { quantity: q })} />
                <input
                  aria-label="Unité"
                  placeholder="unité"
                  className="w-20 rounded-lg bg-card px-2 py-2 outline-none placeholder:text-muted/60"
                  value={ing.unit ?? ""}
                  onChange={(e) => setIng(i, { unit: e.target.value || null })}
                />
                <input
                  aria-label="Ingrédient"
                  placeholder="ingrédient"
                  className="min-w-0 flex-1 rounded-lg bg-card px-2 py-2 outline-none"
                  value={ing.name}
                  onChange={(e) => setIng(i, { name: e.target.value })}
                />
                <button
                  type="button"
                  aria-label="Détails"
                  className="rounded-lg px-2 font-bold text-muted active:bg-mist"
                  onClick={() => setOpenIng(openIng === i ? null : i)}
                >
                  ⋯
                </button>
              </div>
              {openIng === i && (
                <div className="mt-2 space-y-2.5 border-t border-line px-1.5 pb-1 pt-2.5 text-sm">
                  <label className="flex items-center justify-between gap-2">
                    Rayon
                    <select
                      className="rounded-lg bg-card px-2 py-1.5"
                      value={ing.rayon}
                      onChange={(e) => setIng(i, { rayon: e.target.value as Ingredient["rayon"] })}
                    >
                      {RAYONS.map((ry) => (
                        <option key={ry}>{ry}</option>
                      ))}
                    </select>
                  </label>
                  <label className="flex items-center justify-between gap-2">
                    Nom commun (pour croiser les recettes)
                    <input
                      className="w-40 rounded-lg bg-card px-2 py-1.5"
                      value={ing.canonical}
                      onChange={(e) => setIng(i, { canonical: e.target.value })}
                    />
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-leaf"
                      checked={ing.perishable}
                      onChange={(e) => setIng(i, { perishable: e.target.checked })}
                    />
                    Frais / se gâte vite
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-leaf"
                      checked={ing.staple}
                      onChange={(e) => setIng(i, { staple: e.target.checked })}
                    />
                    Basique du placard (sel, huile…)
                  </label>
                  <button
                    type="button"
                    className="font-semibold text-red-700"
                    onClick={() => {
                      set(
                        "ingredients",
                        r.ingredients.filter((_, j) => j !== i),
                      );
                      setKeys((k) => k.filter((_, j) => j !== i));
                      setOpenIng(null);
                    }}
                  >
                    Supprimer l&apos;ingrédient
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
        <Button
          variant="ghost"
          className="mt-2 w-full text-leaf"
          onClick={() => {
            set("ingredients", [...r.ingredients, emptyIngredient()]);
            setKeys((k) => [...k, nextKey()]);
            setOpenIng(null);
          }}
        >
          <IconPlus size={18} /> Ajouter un ingrédient
        </Button>
      </Card>

      <Card title="Étapes" hint="une étape par ligne">
        <textarea id="steps" aria-label="Étapes" rows={8} className={input} value={stepsText} onChange={(e) => setStepsText(e.target.value)} />
      </Card>

      <Card title="Infos">
        <label className={label} htmlFor="url">
          Lien d&apos;origine (Instagram…)
        </label>
        <input
          id="url"
          type="url"
          inputMode="url"
          className={input}
          placeholder="https://www.instagram.com/…"
          value={r.source_url ?? ""}
          onChange={(e) => set("source_url", e.target.value || null)}
        />
        <label className={`${label} mt-4`} htmlFor="notes">
          Notes
        </label>
        <textarea
          id="notes"
          rows={3}
          className={input}
          placeholder="Astuces, variantes, ce qu'on a changé…"
          value={r.notes ?? ""}
          onChange={(e) => set("notes", e.target.value || null)}
        />
      </Card>

      <div className="sticky bottom-24 z-10 pt-2">
        <Button type="submit" className="w-full shadow-lg shadow-leaf/25" disabled={saving || uploading || !r.title.trim()}>
          {saving ? "Enregistrement…" : uploading ? "Envoi de la photo…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}
