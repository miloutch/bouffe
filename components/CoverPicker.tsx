"use client";

import { useRef, useState } from "react";
import { resizeImage, uploadPhoto } from "@/lib/client";
import { IconCamera, IconImages, IconTrash } from "./icons";

export type CoverSuggestion = { id: number; url: string; file: Blob };

/**
 * Choix de la photo de couverture : depuis la galerie / l'appareil photo,
 * ou en reprenant une des captures importées.
 */
export function CoverPicker({
  value,
  onChange,
  onBusyChange,
  suggestions = [],
}: {
  value: string | null;
  onChange: (url: string | null) => void;
  onBusyChange?: (busy: boolean) => void;
  suggestions?: CoverSuggestion[];
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const use = async (file: Blob) => {
    setError(null);
    setBusy(true);
    onBusyChange?.(true);
    try {
      onChange(await uploadPhoto(await resizeImage(file, 1400, 0.82)));
    } catch (e) {
      setError((e as Error).message || "Impossible d'envoyer la photo.");
    } finally {
      setBusy(false);
      onBusyChange?.(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => e.target.files?.[0] && use(e.target.files[0])}
      />
      {value ? (
        <div className="relative overflow-hidden rounded-2xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt="Photo de couverture" className="aspect-[4/3] w-full object-cover" />
          <div className="absolute inset-x-0 bottom-0 flex justify-end gap-2 bg-gradient-to-t from-black/50 to-transparent p-3 pt-10">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3.5 py-2 text-sm font-bold text-ink active:bg-white"
            >
              <IconCamera size={16} /> {busy ? "Envoi…" : "Changer"}
            </button>
            <button
              type="button"
              onClick={() => onChange(null)}
              disabled={busy}
              aria-label="Retirer la photo"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-red-700 active:bg-white"
            >
              <IconTrash size={16} />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={busy}
          className="flex aspect-[16/9] w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-lime bg-lime-soft/60 px-6 text-center active:bg-lime-soft"
        >
          {busy ? (
            <span className="h-7 w-7 animate-spin rounded-full border-[3px] border-lime/40 border-t-leaf" />
          ) : (
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-leaf shadow-sm">
              <IconCamera size={26} />
            </span>
          )}
          <span className="text-base font-extrabold text-ink">{busy ? "Envoi de la photo…" : "Ajouter une photo du plat"}</span>
          <span className="text-sm text-muted">Galerie ou appareil photo — elle servira de couverture</span>
        </button>
      )}

      {suggestions.length > 0 && (
        <div className="mt-3">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-muted">
            <IconImages size={14} /> Ou reprendre une capture :
          </p>
          <div className="no-scrollbar flex gap-2 overflow-x-auto">
            {suggestions.map((s) => (
              <button
                key={s.id}
                type="button"
                disabled={busy}
                onClick={() => use(s.file)}
                className="h-20 w-16 shrink-0 overflow-hidden rounded-xl border-2 border-transparent active:border-leaf"
                aria-label="Utiliser cette capture comme couverture"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.url} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}
      {error && <p className="mt-2 text-sm font-medium text-red-700">{error}</p>}
    </div>
  );
}
