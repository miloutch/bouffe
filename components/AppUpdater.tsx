"use client";

import { useEffect, useState } from "react";
import { IconRefresh } from "./icons";

const CURRENT = process.env.BUILD_ID;
const PARAM = "maj";

async function latestVersion(): Promise<string | null> {
  try {
    const res = await fetch(`/api/version?t=${Date.now()}`, { cache: "no-store" });
    return ((await res.json()) as { version?: string }).version ?? null;
  } catch {
    return null; // hors connexion : on ne dit rien
  }
}

/**
 * Recharge l'appli depuis le serveur : vide les caches éventuels puis recharge la page
 * avec une adresse unique pour que l'iPhone ne resserve pas l'ancienne version.
 */
export async function reloadApp() {
  try {
    if ("caches" in window) await Promise.all((await caches.keys()).map((k) => caches.delete(k)));
    const regs = (await navigator.serviceWorker?.getRegistrations()) ?? [];
    await Promise.all(regs.map((r) => r.unregister()));
  } catch {
    // pas grave : on recharge quand même
  }
  const url = new URL(window.location.href);
  url.searchParams.set(PARAM, String(Date.now()));
  window.location.replace(url.toString());
}

/** Bouton rond "mettre à jour", à poser dans un en-tête. */
export function UpdateButton() {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        setBusy(true);
        void reloadApp();
      }}
      aria-label="Mettre à jour l'appli"
      title="Mettre à jour l'appli"
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-card text-leaf active:bg-mist"
    >
      <IconRefresh size={19} className={busy ? "animate-spin" : undefined} />
    </button>
  );
}

/**
 * Vérifie en arrière-plan (à l'ouverture et à chaque retour dans l'appli) si une nouvelle
 * version a été mise en ligne, et propose alors de mettre à jour en un geste.
 */
export function AppUpdater() {
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    // Nettoie l'adresse après une mise à jour (?maj=…).
    const url = new URL(window.location.href);
    if (url.searchParams.has(PARAM)) {
      url.searchParams.delete(PARAM);
      window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    }

    const check = async () => {
      const v = await latestVersion();
      if (v && CURRENT && v !== CURRENT) setAvailable(true);
    };
    const onVisible = () => document.visibilityState === "visible" && void check();
    void check();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  if (!available) return null;
  return (
    <div className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] z-40 mx-auto flex max-w-xl justify-center px-4">
      <button
        type="button"
        onClick={() => void reloadApp()}
        className="flex items-center gap-2.5 rounded-full bg-ink px-5 py-3 text-sm font-bold text-white shadow-lg active:scale-[0.98]"
      >
        <IconRefresh size={17} />
        Nouvelle version dispo · Mettre à jour
      </button>
    </div>
  );
}
