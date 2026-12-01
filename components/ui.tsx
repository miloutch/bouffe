"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { IconX } from "./icons";

export function PageHeader({
  title,
  subtitle,
  eyebrow,
  right,
}: {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  right?: ReactNode;
}) {
  return (
    <header className="flex items-end justify-between gap-3 px-5 pb-4 pt-7">
      <div className="min-w-0">
        {eyebrow && <p className="mb-1 text-xs font-bold uppercase tracking-[0.12em] text-leaf">{eyebrow}</p>}
        <h1 className="text-[28px] font-extrabold leading-[1.1] tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1.5 text-[15px] leading-snug text-muted">{subtitle}</p>}
      </div>
      {right}
    </header>
  );
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h2 className="text-xl font-extrabold tracking-tight">{children}</h2>
      {right}
    </div>
  );
}

export function Chip({
  active,
  children,
  onClick,
}: {
  active?: boolean;
  children: ReactNode;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors ${
        active ? "border-leaf bg-leaf text-white" : "border-line bg-card text-ink active:bg-mist"
      }`}
    >
      {children}
    </button>
  );
}

/** Petit badge posé sur une photo ou dans une ligne d'infos. */
export function Badge({ tone = "lime", children }: { tone?: "lime" | "tangerine" | "white" | "leaf"; children: ReactNode }) {
  const tones = {
    lime: "bg-lime-soft text-leaf",
    tangerine: "bg-tangerine-soft text-tangerine",
    white: "bg-white/95 text-ink shadow-sm",
    leaf: "bg-leaf text-white",
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold leading-none ${tones[tone]}`}>
      {children}
    </span>
  );
}

type Variant = "primary" | "secondary" | "ghost" | "danger";

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  const styles: Record<Variant, string> = {
    primary: "bg-leaf text-white active:bg-leaf-dark disabled:bg-leaf/40",
    secondary: "border-2 border-leaf bg-card text-leaf active:bg-lime-soft disabled:opacity-40",
    ghost: "text-ink active:bg-mist disabled:opacity-40",
    danger: "border border-red-200 bg-card text-red-700 active:bg-red-50",
  };
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-[15px] font-bold transition-colors ${styles[variant]} ${className}`}
    />
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-12 text-muted">
      <span className="h-6 w-6 animate-spin rounded-full border-[3px] border-line border-t-leaf" />
      {label}
    </div>
  );
}

export function Empty({ icon, title, children }: { icon: string; title: string; children?: ReactNode }) {
  return (
    <div className="mx-5 rounded-3xl bg-card px-6 py-12 text-center shadow-[0_1px_3px_rgba(28,42,30,0.06)]">
      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-lime-soft text-4xl">{icon}</div>
      <p className="mt-4 text-lg font-extrabold">{title}</p>
      {children && <div className="mt-1.5 text-[15px] text-muted">{children}</div>}
    </div>
  );
}

export function ErrorBox({ message }: { message: string }) {
  return <div className="mx-5 my-3 rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-800">{message}</div>;
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45" onClick={onClose}>
      <div
        className="pb-safe max-h-[88dvh] w-full max-w-xl overflow-y-auto rounded-t-[28px] bg-paper px-5 pt-3"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={title}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line" />
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-extrabold tracking-tight">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-card text-muted active:bg-mist"
            aria-label="Fermer"
          >
            <IconX size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

const FALLBACKS = ["#edf6da", "#fdeee3", "#fff4cf", "#e4f0f4", "#f1e9f4", "#e9f3ec"];

/** Photo de couverture, ou à défaut l'emoji sur un fond pastel stable (choisi d'après l'id). */
export function RecipeImage({
  recipe,
  className = "",
  emojiSize = "text-5xl",
}: {
  recipe: { id?: string; emoji: string; photo_url: string | null; title: string };
  className?: string;
  emojiSize?: string;
}) {
  if (recipe.photo_url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={recipe.photo_url} alt={recipe.title} loading="lazy" className={`object-cover ${className}`} />
    );
  }
  const key = recipe.id ?? recipe.title;
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return (
    <div className={`flex items-center justify-center ${className}`} style={{ background: FALLBACKS[h % FALLBACKS.length] }}>
      <span className={`${emojiSize} drop-shadow-sm`}>{recipe.emoji}</span>
    </div>
  );
}

export const fieldLabel = "mb-1.5 block text-sm font-bold";
export const fieldInput =
  "w-full rounded-xl border border-line bg-card px-3.5 py-3 outline-none transition-colors placeholder:text-muted/70 focus:border-leaf focus:ring-2 focus:ring-leaf/15";
