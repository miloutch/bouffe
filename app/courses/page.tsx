"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { IconCheck, IconPlus, IconShare } from "@/components/icons";
import { Button, Empty, ErrorBox, PageHeader, Spinner } from "@/components/ui";
import { api } from "@/lib/client";
import { formatQty } from "@/lib/shopping";
import { RAYONS, type ShoppingItem } from "@/lib/types";

export default function ShoppingPage() {
  const [items, setItems] = useState<ShoppingItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [newItem, setNewItem] = useState("");
  const pending = useRef(0);

  const load = useCallback(async () => {
    if (pending.current > 0) return; // ne pas écraser une modification en cours
    try {
      setItems(await api<ShoppingItem[]>("/api/shopping"));
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  // Synchronisation entre les deux téléphones : rafraîchit toutes les 5 s quand la page est visible.
  useEffect(() => {
    const first = setTimeout(load, 0);
    const t = setInterval(() => document.visibilityState === "visible" && load(), 5000);
    const onVis = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearTimeout(first);
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [load]);

  const mutate = async (fn: () => Promise<unknown>) => {
    pending.current++;
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      pending.current--;
      load();
    }
  };

  const toggle = (it: ShoppingItem) => {
    setItems((all) => all?.map((x) => (x.id === it.id ? { ...x, checked: !x.checked } : x)) ?? null);
    mutate(() => api("/api/shopping", { method: "PATCH", json: { id: it.id, checked: !it.checked } }));
  };

  const add = () => {
    const label = newItem.trim();
    if (!label) return;
    setNewItem("");
    mutate(() =>
      api("/api/shopping", {
        method: "POST",
        json: { items: [{ label, canonical: label.toLowerCase(), quantity: null, unit: null, extra: null, rayon: "Autre", recipes: [] }] },
      }),
    );
  };

  const clear = (onlyChecked: boolean) => {
    if (!items) return;
    const ids = items.filter((i) => !onlyChecked || i.checked).map((i) => i.id);
    if (!ids.length) return;
    if (!onlyChecked && !confirm("Vider toute la liste ?")) return;
    setItems(items.filter((i) => !ids.includes(i.id)));
    mutate(() => api("/api/shopping", { method: "DELETE", json: { ids } }));
  };

  const groups = useMemo(() => {
    const todo = (items ?? []).filter((i) => !i.checked);
    return RAYONS.map((r) => ({
      rayon: r,
      items: todo.filter((i) => i.rayon === r).sort((a, b) => a.label.localeCompare(b.label, "fr")),
    })).filter((g) => g.items.length);
  }, [items]);
  const done = (items ?? []).filter((i) => i.checked);

  const share = async () => {
    const text = groups
      .map((g) => `${g.rayon}\n${g.items.map((i) => `- ${i.label}${i.quantity != null || i.unit ? ` (${formatQty(i.quantity, i.unit)})` : ""}`).join("\n")}`)
      .join("\n\n");
    if (navigator.share) await navigator.share({ title: "Liste de courses", text }).catch(() => undefined);
    else await navigator.clipboard.writeText(text);
  };

  return (
    <main>
      <PageHeader
        eyebrow="Liste partagée"
        title="Courses"
        subtitle="Synchronisée entre vos deux téléphones."
        right={
          groups.length > 0 ? (
            <button
              type="button"
              onClick={share}
              className="inline-flex items-center gap-1.5 rounded-full bg-card px-3.5 py-2 text-sm font-bold text-leaf shadow-[0_1px_3px_rgba(28,42,30,0.08)] active:bg-mist"
            >
              <IconShare size={16} /> Partager
            </button>
          ) : undefined
        }
      />
      {error && <ErrorBox message={error} />}

      <form
        className="flex gap-2 px-5 pb-4"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <input
          value={newItem}
          onChange={(e) => setNewItem(e.target.value)}
          placeholder="Ajouter un article (ex. PQ, café…)"
          className="min-w-0 flex-1 rounded-full bg-card px-4 py-3 shadow-[0_1px_3px_rgba(28,42,30,0.08)] outline-none placeholder:text-muted focus:ring-2 focus:ring-leaf/30"
        />
        <Button type="submit" className="h-12 w-12 !rounded-full !p-0" disabled={!newItem.trim()} aria-label="Ajouter">
          <IconPlus size={22} strokeWidth={2.6} />
        </Button>
      </form>

      {!items && !error && <Spinner />}
      {items && items.length === 0 && (
        <Empty icon="🧺" title="La liste est vide">
          Ajoute les ingrédients d&apos;une recette ou d&apos;un menu de la semaine.
        </Empty>
      )}

      <div className="space-y-5 px-5">
        {groups.map((g) => (
          <section key={g.rayon}>
            <h2 className="pb-2 text-xs font-extrabold uppercase tracking-[0.1em] text-leaf">{g.rayon}</h2>
            <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-card shadow-[0_1px_3px_rgba(28,42,30,0.06)]">
              {g.items.map((it) => (
                <li key={it.id}>
                  <button type="button" onClick={() => toggle(it)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left active:bg-mist">
                    <span className="h-6 w-6 shrink-0 rounded-full border-2 border-line" />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{it.label}</span>
                      {it.recipes.length > 0 && <span className="block truncate text-xs text-muted">{it.recipes.join(" · ")}</span>}
                    </span>
                    <span className="shrink-0 text-sm font-bold text-muted">{formatQty(it.quantity, it.unit)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}

        {done.length > 0 && (
          <section>
            <div className="flex items-center justify-between pb-1.5">
              <h2 className="text-xs font-extrabold uppercase tracking-[0.1em] text-muted">Dans le panier ({done.length})</h2>
              <button type="button" className="text-xs font-bold text-leaf" onClick={() => clear(true)}>
                Retirer les cochés
              </button>
            </div>
            <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-card/60">
              {done.map((it) => (
                <li key={it.id}>
                  <button type="button" onClick={() => toggle(it)} className="flex w-full items-center gap-3 px-4 py-3 text-left text-muted">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-leaf text-white">
                      <IconCheck size={14} strokeWidth={3} />
                    </span>
                    <span className="flex-1 line-through">{it.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {items && items.length > 0 && (
          <Button variant="ghost" className="w-full text-muted" onClick={() => clear(false)}>
            Vider toute la liste
          </Button>
        )}
      </div>
    </main>
  );
}
