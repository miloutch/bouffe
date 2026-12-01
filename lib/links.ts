/** Petits outils sur les liens, utilisables côté téléphone comme côté serveur. */

/** Trouve le premier lien http(s) dans un texte partagé (« Regarde ça https://… »). */
export function findUrl(text: string | null | undefined): string | null {
  const m = text?.match(/https?:\/\/[^\s<>"']+/i);
  return m ? m[0].replace(/[).,;!?]+$/, "") : null;
}

export function instagramCode(url: string): string | null {
  return /instagram\.com\/(?:[\w.]+\/)?(?:p|reels?|tv)\/([\w-]+)/i.exec(url)?.[1] ?? null;
}

export function youtubeId(url: string): string | null {
  return (
    /(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/i.exec(url)?.[1] ?? null
  );
}
