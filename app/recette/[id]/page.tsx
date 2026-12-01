"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ShoppingPreview } from "@/components/ShoppingPreview";
import { IconBack, IconCart, IconCheck, IconClock, IconFlame, IconPencil, IconPlay, IconSnow, IconTrash, IconUsers } from "@/components/icons";
import { Badge, Button, ErrorBox, RecipeImage, SectionTitle, Sheet, Spinner } from "@/components/ui";
import { api, formatDateFr, todayISO } from "@/lib/client";
import { reasonFor } from "@/lib/planner";
import { formatQty } from "@/lib/shopping";
import type { CookLog, RecipeWithStats } from "@/lib/types";

export default function RecipePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [data, setData] = useState<{ recipe: RecipeWithStats; cooks: CookLog[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cookOpen, setCookOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [cookDate, setCookDate] = useState(todayISO());
  const [rating, setRating] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [checked, setChecked] = useState<Set<number>>(new Set());

  const load = useCallback(() => {
    api<{ recipe: RecipeWithStats; cooks: CookLog[] }>(`/api/recipes/${id}`)
      .then(setData)
      .catch((e: Error) => setError(e.message));
  }, [id]);
  useEffect(load, [load]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  const saveCook = async () => {
    setSaving(true);
    try {
      await api(`/api/recipes/${id}/cooks`, { method: "POST", json: { cooked_on: cookDate, rating } });
      setCookOpen(false);
      setRating(null);
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const removeCook = async (cookId: string) => {
    if (!confirm("Supprimer cette date ?")) return;
    await api(`/api/cooks/${cookId}`, { method: "DELETE" }).catch((e: Error) => setError(e.message));
    load();
  };

  const remove = async () => {
    if (!confirm("Supprimer définitivement cette recette et son historique ?")) return;
    try {
      await api(`/api/recipes/${id}`, { method: "DELETE" });
      router.push("/");
    } catch (e) {
      setError((e as Error).message);
    }
  };

  if (error && !data) return <ErrorBox message={error} />;
  if (!data) return <Spinner />;
  const { recipe: r, cooks } = data;

  const never = !r.last_cooked_on;
  const roundBtn =
    "flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-ink shadow-md backdrop-blur active:bg-white";

  return (
    <main className="pb-6">
      <div className="relative">
        <RecipeImage recipe={r} className="aspect-[4/3] w-full" emojiSize="text-8xl" />
        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4">
          <button type="button" className={roundBtn} onClick={() => router.back()} aria-label="Retour">
            <IconBack size={20} />
          </button>
          <Link href={`/recette/${r.id}/modifier`} className={roundBtn} aria-label="Modifier">
            <IconPencil size={18} />
          </Link>
        </div>
      </div>

      <div className="relative -mt-6 rounded-t-[28px] bg-paper px-5 pt-6">
        <div className="flex flex-wrap gap-1.5">
          {never ? <Badge tone="tangerine">Jamais testée</Badge> : <Badge tone="lime">{reasonFor(r)}</Badge>}
          {r.cook_count > 0 && <Badge tone="white">Faite {r.cook_count} fois</Badge>}
          {r.avg_rating != null && (
            <Badge tone="white">
              <span className="text-tangerine">★</span> {r.avg_rating.toFixed(1).replace(".", ",")}
            </Badge>
          )}
        </div>
        <h1 className="mt-3 text-[28px] font-extrabold leading-[1.12] tracking-tight">{r.title}</h1>
        {r.categories.length > 0 && <p className="mt-1 text-[15px] font-medium text-muted">{r.categories.join(" · ")}</p>}

        <dl className="mt-5 grid grid-cols-3 divide-x divide-line rounded-2xl bg-card py-3 text-center shadow-[0_1px_3px_rgba(28,42,30,0.06)]">
          <div className="px-2">
            <dt className="flex justify-center text-leaf">
              <IconClock size={20} />
            </dt>
            <dd className="mt-1 text-sm font-bold">{r.prep_minutes != null ? `${r.prep_minutes} min` : "—"}</dd>
            <dd className="text-[11px] text-muted">Temps total</dd>
          </div>
          <div className="px-2">
            <dt className="flex justify-center text-leaf">{r.temperature === "froid" ? <IconSnow size={20} /> : <IconFlame size={20} />}</dt>
            <dd className="mt-1 text-sm font-bold">{r.temperature === "froid" ? "Froid" : "Chaud"}</dd>
            <dd className="text-[11px] text-muted">Servi</dd>
          </div>
          <div className="px-2">
            <dt className="flex justify-center text-leaf">
              <IconUsers size={20} />
            </dt>
            <dd className="mt-1 text-sm font-bold">{r.servings} pers.</dd>
            <dd className="text-[11px] text-muted">Portions</dd>
          </div>
        </dl>

        {error && <ErrorBox message={error} />}

        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button onClick={() => setCookOpen(true)}>
            <IconCheck size={18} strokeWidth={2.6} /> On l&apos;a fait
          </Button>
          <Button variant="secondary" onClick={() => setShopOpen(true)} disabled={r.ingredients.length === 0}>
            <IconCart size={18} /> Aux courses
          </Button>
        </div>
        {r.source_url?.startsWith("http") && (
          <a
            href={r.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 flex items-center justify-center gap-2 rounded-xl py-3 text-[15px] font-bold text-leaf active:bg-mist"
          >
            <IconPlay size={18} /> Voir la recette d&apos;origine
          </a>
        )}

        <section className="mt-7">
          <SectionTitle right={<span className="text-sm font-semibold text-muted">{r.servings} personnes</span>}>Ingrédients</SectionTitle>
          <ul className="overflow-hidden rounded-2xl bg-card shadow-[0_1px_3px_rgba(28,42,30,0.06)]">
            {r.ingredients.map((ing, i) => (
              <li key={i} className={i > 0 ? "border-t border-line" : ""}>
                <label className="flex items-center gap-3 px-4 py-3">
                  <input
                    type="checkbox"
                    className="peer sr-only"
                    checked={checked.has(i)}
                    onChange={() => {
                      const n = new Set(checked);
                      if (n.has(i)) n.delete(i);
                      else n.add(i);
                      setChecked(n);
                    }}
                  />
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                      checked.has(i) ? "border-leaf bg-leaf text-white" : "border-line"
                    }`}
                  >
                    {checked.has(i) && <IconCheck size={14} strokeWidth={3} />}
                  </span>
                  <span className={`flex-1 ${checked.has(i) ? "text-muted line-through" : "font-medium"}`}>{ing.name}</span>
                  <span className="text-sm font-bold text-muted">{formatQty(ing.quantity, ing.unit)}</span>
                </label>
              </li>
            ))}
          </ul>
        </section>

        {r.steps.length > 0 && (
          <section className="mt-8">
            <SectionTitle>Préparation</SectionTitle>
            <ol className="space-y-2.5">
              {r.steps.map((s, i) => (
                <li key={i} className="flex gap-3.5 rounded-2xl bg-card p-4 shadow-[0_1px_3px_rgba(28,42,30,0.06)]">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-leaf text-sm font-extrabold text-white">
                    {i + 1}
                  </span>
                  <p className="pt-1 leading-relaxed">{s}</p>
                </li>
              ))}
            </ol>
          </section>
        )}

        {r.notes && (
          <section className="mt-6 rounded-2xl bg-sun px-4 py-3.5">
            <h2 className="text-sm font-extrabold">💡 Notes</h2>
            <p className="mt-1 whitespace-pre-line text-sm leading-relaxed">{r.notes}</p>
          </section>
        )}

        <section className="mt-8">
          <SectionTitle>Historique</SectionTitle>
          {cooks.length === 0 ? (
            <p className="text-sm text-muted">Pas encore testée.</p>
          ) : (
            <ul className="overflow-hidden rounded-2xl bg-card shadow-[0_1px_3px_rgba(28,42,30,0.06)]">
              {cooks.map((c, i) => (
                <li key={c.id} className={`flex items-center justify-between px-4 py-3 text-sm ${i > 0 ? "border-t border-line" : ""}`}>
                  <span className="font-medium capitalize">{formatDateFr(c.cooked_on)}</span>
                  <span className="flex items-center gap-3">
                    {c.rating && <span className="text-tangerine">{"★".repeat(c.rating)}</span>}
                    <button type="button" className="text-muted" aria-label="Supprimer" onClick={() => removeCook(c.id)}>
                      <IconTrash size={16} />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="mt-10">
          <Button variant="danger" className="w-full" onClick={remove}>
            Supprimer la recette
          </Button>
        </div>
      </div>

      <Sheet open={cookOpen} onClose={() => setCookOpen(false)} title="On l'a fait !">
        <label className="block text-sm font-bold" htmlFor="date">
          Quand ?
        </label>
        <input
          id="date"
          type="date"
          value={cookDate}
          max={todayISO()}
          onChange={(e) => setCookDate(e.target.value)}
          className="mt-1.5 w-full rounded-xl border border-line bg-card px-3.5 py-3"
        />
        <p className="mt-5 text-sm font-bold">C&apos;était comment ? <span className="font-normal text-muted">(optionnel)</span></p>
        <div className="mt-2 flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              aria-label={`${n} étoiles`}
              onClick={() => setRating(rating === n ? null : n)}
              className={`text-4xl ${rating && n <= rating ? "text-tangerine" : "text-line"}`}
            >
              ★
            </button>
          ))}
        </div>
        <div className="py-5">
          <Button className="w-full" onClick={saveCook} disabled={saving || !cookDate}>
            {saving ? "…" : "Enregistrer"}
          </Button>
        </div>
      </Sheet>

      {shopOpen && <ShoppingPreview recipes={[r]} open={shopOpen} onClose={() => setShopOpen(false)} />}
    </main>
  );
}
