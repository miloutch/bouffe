"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { EMPTY_RECIPE, RecipeForm } from "@/components/RecipeForm";
import { CoverPicker, type CoverSuggestion } from "@/components/CoverPicker";
import { IconBack, IconImages, IconPlus, IconSparkle, IconX } from "@/components/icons";
import { Button, ErrorBox, PageHeader, fieldInput, fieldLabel } from "@/components/ui";
import { api, resizeImage, uploadPhoto } from "@/lib/client";
import { findUrl } from "@/lib/links";
import type { LinkPreview } from "@/lib/link-preview";
import type { Extraction } from "@/lib/schema";
import type { Recipe, RecipeInput } from "@/lib/types";

type Shot = { id: number; url: string; file: File; payload: { mediaType: "image/jpeg"; data: string } };
type LinkState = { status: "idle" | "loading" | "done" | "error"; message?: string };

const SOURCE_NAME: Record<LinkPreview["source"], string> = { instagram: "Instagram", youtube: "YouTube", web: "le site" };

/** Lien partagé (raccourci iOS ou partage Android) : soit dans ?url=, soit au milieu de ?text=. */
function readShared(params: URLSearchParams) {
  const rawUrl = params.get("url");
  const rawText = params.get("text") ?? "";
  const url = findUrl(rawUrl) ?? rawUrl?.trim() ?? findUrl(rawText) ?? "";
  const rest = rawText.replace(url, "").trim();
  return { url, text: rest.length > 10 ? rest : "" };
}

function composeText(p: LinkPreview): string {
  const head = [p.source === "youtube" ? p.title : null, p.author ? `Par ${p.source === "instagram" ? "@" : ""}${p.author}` : null].filter(Boolean);
  return [...head, head.length ? "" : null, p.text].filter((x) => x !== null).join("\n");
}

let shotSeq = 0;

export default function Page() {
  return (
    <Suspense>
      <AddPage />
    </Suspense>
  );
}

function AddPage() {
  const router = useRouter();
  // Lien partagé via le raccourci iOS : /ajouter?url=...&text=...
  const params = useSearchParams();
  const fileRef = useRef<HTMLInputElement>(null);
  const [shots, setShots] = useState<Shot[]>([]);
  const [shared] = useState(() => readShared(params));
  const [text, setText] = useState(shared.text);
  const [url, setUrl] = useState(shared.url);
  const [link, setLink] = useState<LinkState>({ status: shared.url ? "loading" : "idle" });
  const [linkImage, setLinkImage] = useState<CoverSuggestion | null>(null);
  const [fetchedFor, setFetchedFor] = useState<string | null>(shared.url || null);
  const [busy, setBusy] = useState<null | "resize" | "read" | "save">(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ recipe: RecipeInput; note: string | null } | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [cover, setCover] = useState<string | null>(null);
  const [coverBusy, setCoverBusy] = useState(false);
  const coverSuggestions: CoverSuggestion[] = [
    ...(linkImage ? [linkImage] : []),
    ...shots.map((s) => ({ id: s.id, url: s.url, file: s.file })),
  ];

  /** Va chercher la légende et la photo du post, puis pré-remplit le formulaire. */
  const importLink = async (target: string) => {
    setFetchedFor(target);
    setLink({ status: "loading" });
    try {
      const p = await api<LinkPreview>("/api/link-preview", { method: "POST", json: { url: target } });
      setFetchedFor(p.url);
      setUrl(p.url);
      if (p.text) setText((t) => (t.trim() ? t : composeText(p)));
      if (p.image) {
        const blob = await (await fetch(`data:${p.image.mediaType};base64,${p.image.data}`)).blob();
        setLinkImage({ id: ++shotSeq, url: URL.createObjectURL(blob), file: blob });
        setCoverBusy(true);
        try {
          const uploaded = await uploadPhoto(await resizeImage(blob, 1400, 0.82));
          setCover((c) => c ?? uploaded);
        } catch {
          // La photo reste proposée en suggestion.
        } finally {
          setCoverBusy(false);
        }
      }
      const from = SOURCE_NAME[p.source];
      setLink(
        p.text
          ? { status: "done", message: `${p.image ? "Légende et photo récupérées" : "Légende récupérée"} depuis ${from}. Vérifie le texte puis « Lire la recette ».` }
          : {
              status: "error",
              message: p.image
                ? `Photo récupérée, mais pas de texte lisible sur ${from} : ajoute des captures d'écran de la recette.`
                : `Rien de lisible sur ${from} : ajoute des captures d'écran de la recette.`,
            },
      );
    } catch (e) {
      setLink({ status: "error", message: (e as Error).message || "Impossible de lire ce lien." });
    }
  };

  // Arrivée depuis « Partager » : on lit le lien tout de suite.
  const autoStarted = useRef(false);
  useEffect(() => {
    if (autoStarted.current || !shared.url) return;
    autoStarted.current = true;
    importLink(shared.url);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setError(null);
    setBusy("resize");
    try {
      const added: Shot[] = [];
      for (const f of Array.from(files).slice(0, 6 - shots.length)) {
        added.push({ id: ++shotSeq, url: URL.createObjectURL(f), file: f, payload: await resizeImage(f) });
      }
      setShots((s) => [...s, ...added]);
    } catch {
      setError("Impossible de lire cette image.");
    } finally {
      setBusy(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const read = async () => {
    setError(null);
    setBusy("read");
    try {
      const x = await api<Extraction>("/api/extract", {
        method: "POST",
        json: { images: shots.map((s) => s.payload), text: text.trim() || null, url: url.trim() || null },
      });
      setDraft({
        recipe: {
          title: x.title,
          emoji: x.emoji || "🍽️",
          source_url: url.trim() || null,
          photo_url: cover,
          servings: 2,
          categories: x.categories,
          temperature: x.temperature,
          prep_minutes: x.prep_minutes != null ? Math.round(x.prep_minutes) : null,
          ingredients: x.ingredients,
          steps: x.steps,
          notes: x.notes,
        },
        note: !x.is_recipe
          ? "Claude n'a pas trouvé de recette claire dans ce contenu. Vérifie ou complète à la main."
          : x.original_servings && x.original_servings !== 2
            ? `Recette d'origine pour ${x.original_servings} personnes, quantités recalculées pour 2.`
            : null,
      });
      setFormKey((k) => k + 1);
      window.scrollTo({ top: 0 });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const save = async (recipe: RecipeInput, again = false) => {
    setBusy("save");
    setError(null);
    try {
      const created = await api<Recipe>("/api/recipes", { method: "POST", json: recipe });
      if (again) {
        setDraft(null);
        setShots([]);
        setText("");
        setUrl("");
        setCover(null);
        setLinkImage(null);
        setLink({ status: "idle" });
        setFetchedFor(null);
        window.scrollTo({ top: 0 });
      } else {
        router.push(`/recette/${created.id}`);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  if (draft) {
    return (
      <main>
        <Steps current={2} />
        <PageHeader title="Vérifie la recette" subtitle="Corrige ce qui doit l'être, choisis une belle photo, puis enregistre." />
        {draft.note && <p className="mx-5 mb-4 rounded-2xl bg-sun px-4 py-3 text-sm font-medium">{draft.note}</p>}
        {error && <ErrorBox message={error} />}
        <RecipeForm
          key={formKey}
          initial={draft.recipe}
          submitLabel="Enregistrer la recette"
          saving={busy === "save"}
          onSubmit={(r) => save(r)}
          coverSuggestions={coverSuggestions}
        />
        <div className="px-5 pt-3">
          <Button variant="ghost" className="w-full text-muted" onClick={() => setDraft(null)}>
            <IconBack size={18} /> Revenir aux captures
          </Button>
        </div>
      </main>
    );
  }

  const canRead = shots.length > 0 || text.trim().length > 10;
  const card = "rounded-2xl bg-card p-4 shadow-[0_1px_3px_rgba(28,42,30,0.06)]";

  return (
    <main>
      <Steps current={1} />
      <PageHeader
        title="Ajouter une recette"
        subtitle="Partage un post Instagram ou YouTube vers Bouffe, colle son lien, ou ajoute des captures. Claude s'occupe du reste."
      />
      {error && <ErrorBox message={error} />}

      <div className="space-y-3 px-5">
        <section className={`${card} space-y-4`}>
          <div>
            <label htmlFor="url" className={fieldLabel}>
              Lien du post <span className="font-normal text-muted">(Instagram, YouTube, blog…)</span>
            </label>
            <input
              id="url"
              type="url"
              inputMode="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onPaste={(e) => {
                const pasted = findUrl(e.clipboardData.getData("text"));
                if (pasted && !url.trim()) {
                  e.preventDefault();
                  setUrl(pasted);
                  importLink(pasted);
                }
              }}
              placeholder="https://www.instagram.com/reel/…"
              className={fieldInput}
            />
            {link.status === "loading" ? (
              <p className="mt-2 flex items-center gap-2 text-sm font-medium text-muted">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-lime/40 border-t-leaf" />
                Je récupère la légende et la photo…
              </p>
            ) : findUrl(url) && findUrl(url) !== fetchedFor ? (
              <Button variant="secondary" className="mt-2 w-full py-2.5" onClick={() => importLink(findUrl(url)!)}>
                <IconSparkle size={17} /> Récupérer la légende et la photo
              </Button>
            ) : link.message ? (
              <p
                className={`mt-2 rounded-xl px-3 py-2 text-sm font-medium ${link.status === "done" ? "bg-lime-soft text-ink" : "bg-sun text-ink"}`}
              >
                {link.status === "done" ? "✓ " : ""}
                {link.message}
              </p>
            ) : null}
          </div>
          <div>
            <label htmlFor="text" className={fieldLabel}>
              Texte de la recette <span className="font-normal text-muted">(optionnel)</span>
            </label>
            <textarea
              id="text"
              rows={text.length > 200 ? 10 : 4}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Ingrédients, étapes…"
              className={fieldInput}
            />
          </div>
        </section>
        <section className={card}>
          <h2 className="mb-3 flex items-center gap-2 text-base font-extrabold">
            <IconImages size={19} className="text-leaf" /> Les captures
          </h2>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => addFiles(e.target.files)}
          />
          {shots.length === 0 ? (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex w-full flex-col items-center gap-2 rounded-xl border-2 border-dashed border-line bg-paper px-6 py-8 text-center active:bg-mist"
            >
              <span className="text-4xl">📸</span>
              <span className="text-base font-extrabold">Choisir des captures d&apos;écran</span>
              <span className="text-sm text-muted">La description du post, la liste d&apos;ingrédients… jusqu&apos;à 6 images</span>
            </button>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {shots.map((s) => (
                <div key={s.id} className="relative aspect-[9/16] overflow-hidden rounded-xl bg-mist">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.url} alt="" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    aria-label="Retirer"
                    onClick={() => setShots((all) => all.filter((x) => x.id !== s.id))}
                    className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-ink/70 text-white"
                  >
                    <IconX size={14} />
                  </button>
                </div>
              ))}
              {shots.length < 6 && (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="flex aspect-[9/16] items-center justify-center rounded-xl border-2 border-dashed border-line text-muted active:bg-mist"
                  aria-label="Ajouter une capture"
                >
                  <IconPlus size={28} />
                </button>
              )}
            </div>
          )}
          {busy === "resize" && <p className="mt-2 text-sm text-muted">Préparation des images…</p>}
        </section>

        <section className={card}>
          <h2 className="mb-1 text-base font-extrabold">
            Photo de couverture <span className="text-sm font-medium text-muted">(optionnel)</span>
          </h2>
          <p className="mb-3 text-sm text-muted">Une photo du plat pour le reconnaître d&apos;un coup d&apos;œil.</p>
          <CoverPicker value={cover} onChange={setCover} onBusyChange={setCoverBusy} suggestions={coverSuggestions} />
        </section>

      </div>

      <div className="mt-5 space-y-1 px-5">
        <Button
          className="w-full py-4 text-base"
          disabled={!canRead || busy !== null || coverBusy || link.status === "loading"}
          onClick={read}
        >
          {busy === "read" ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              Claude lit la recette… (20-40 s)
            </>
          ) : (
            <>
              <IconSparkle size={19} /> Lire la recette
            </>
          )}
        </Button>
        <Button
          variant="ghost"
          className="w-full text-muted"
          disabled={busy !== null || coverBusy}
          onClick={() => {
            setDraft({ recipe: { ...EMPTY_RECIPE, source_url: url.trim() || null, photo_url: cover }, note: null });
            setFormKey((k) => k + 1);
          }}
        >
          Saisir à la main
        </Button>
      </div>
    </main>
  );
}

function Steps({ current }: { current: 1 | 2 }) {
  const steps = ["Importer", "Vérifier"];
  return (
    <ol className="flex items-center gap-2 px-5 pt-6 text-xs font-bold">
      {steps.map((label, i) => {
        const n = i + 1;
        const on = n <= current;
        return (
          <li key={label} className="flex items-center gap-2">
            {i > 0 && <span className={`h-0.5 w-6 rounded-full ${on ? "bg-leaf" : "bg-line"}`} />}
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full ${on ? "bg-leaf text-white" : "bg-mist text-muted"}`}
            >
              {n}
            </span>
            <span className={on ? "text-ink" : "text-muted"}>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}
