import "server-only";
import { findUrl, instagramCode, youtubeId } from "./links";

/**
 * Lit un lien partagé (Instagram, YouTube ou blog) et en tire ce qui aide à créer la recette :
 * la légende / description, le titre, l'auteur et une photo de couverture.
 * Tout est « au mieux » : si une plateforme bloque, on renvoie ce qu'on a.
 */

export type LinkImage = { mediaType: "image/jpeg" | "image/png" | "image/webp"; data: string };

export interface LinkPreview {
  source: "instagram" | "youtube" | "web";
  /** Lien nettoyé (sans les paramètres de suivi). */
  url: string;
  title: string | null;
  author: string | null;
  /** Légende du post, description de la vidéo ou recette du blog, en texte brut. */
  text: string | null;
  image: LinkImage | null;
}

export class LinkPreviewError extends Error {}

const TIMEOUT = 8000;
const MAX_IMAGE = 3_000_000;
const SAFARI =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const CRAWLER = "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)";

export async function fetchLinkPreview(raw: string): Promise<LinkPreview> {
  const found = findUrl(raw) ?? raw.trim();
  let url: URL;
  try {
    url = new URL(found);
  } catch {
    throw new LinkPreviewError("Ce lien n'est pas valide.");
  }
  if (!/^https?:$/.test(url.protocol) || isPrivateHost(url.hostname))
    throw new LinkPreviewError("Ce lien n'est pas valide.");

  const ig = instagramCode(url.href);
  if (ig) return instagram(ig);
  const yt = youtubeId(url.href);
  if (yt) return youtube(yt);
  return web(url.href);
}

// ---------- Instagram ----------

async function instagram(code: string): Promise<LinkPreview> {
  const url = `https://www.instagram.com/reel/${code}/`;
  const out: LinkPreview = { source: "instagram", url, title: null, author: null, text: null, image: null };

  // La page « embed » publique contient la légende complète et l'image du post.
  const embed = await getText(`https://www.instagram.com/p/${code}/embed/captioned/`, SAFARI);
  if (embed) {
    const start = embed.indexOf('class="Caption"');
    if (start >= 0) {
      const from = embed.indexOf(">", start) + 1;
      let end = embed.indexOf('<div class="CaptionComments"', from);
      if (end < 0) end = embed.indexOf("</div>", from);
      const block = embed.slice(from, end);
      out.author = clean(/class="CaptionUsername"[^>]*>([^<]+)</.exec(block)?.[1]) || null;
      const caption = htmlToText(block.replace(/<a class="CaptionUsername"[\s\S]*?<\/a>/, ""));
      out.text = stripTrailingHashtags(caption) || null;
    }
    const img = /class="EmbeddedMediaImage"[^>]*\ssrc="([^"]+)"/.exec(embed)?.[1];
    if (img) out.image = await getImage(decodeEntities(img));
  }

  // Sinon, les balises de partage de la page du post (au moins la photo).
  if (!out.image || !out.text) {
    const page = await getText(url, CRAWLER);
    if (page) {
      const meta = readMeta(page);
      if (!out.image && meta.image) out.image = await getImage(meta.image);
      if (!out.text && meta.description) out.text = stripTrailingHashtags(meta.description);
      out.author ??= /\(@([\w.]+)\)/.exec(meta.title ?? "")?.[1] ?? null;
    }
  }
  if (out.author) out.title = `Post de @${out.author}`;
  return out;
}

// ---------- YouTube ----------

async function youtube(id: string): Promise<LinkPreview> {
  const url = `https://www.youtube.com/watch?v=${id}`;
  const out: LinkPreview = { source: "youtube", url, title: null, author: null, text: null, image: null };

  const [oembed, page] = await Promise.all([
    getJson<{ title?: string; author_name?: string }>(
      `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`,
    ),
    // Le cookie évite la page de consentement européenne.
    getText(url, SAFARI, { Cookie: "SOCS=CAI; CONSENT=YES+1", "Accept-Language": "fr-FR,fr;q=0.9" }),
  ]);
  out.title = oembed?.title ?? null;
  out.author = oembed?.author_name ?? null;
  const desc = page && /"shortDescription":("(?:[^"\\]|\\.)*")/.exec(page)?.[1];
  if (desc) {
    try {
      out.text = stripTrailingHashtags(JSON.parse(desc) as string) || null;
    } catch {}
  }
  if (!out.title && page) out.title = readMeta(page).title;

  out.image =
    (await getImage(`https://i.ytimg.com/vi/${id}/maxresdefault.jpg`)) ??
    (await getImage(`https://i.ytimg.com/vi/${id}/hqdefault.jpg`));
  return out;
}

// ---------- Blogs et autres sites ----------

async function web(url: string): Promise<LinkPreview> {
  const page = await getText(url, SAFARI);
  if (!page) throw new LinkPreviewError("Impossible d'ouvrir ce lien.");
  const meta = readMeta(page);
  const recipe = jsonLdRecipe(page);
  const image = recipe?.image ?? meta.image;
  return {
    source: "web",
    url: meta.url && /^https?:/.test(meta.url) ? meta.url : url,
    title: recipe?.title ?? meta.title,
    author: meta.siteName,
    text: recipe?.text ?? meta.description,
    image: image ? await getImage(new URL(image, url).href) : null,
  };
}

/** La plupart des blogs de cuisine décrivent la recette en schema.org/Recipe. */
function jsonLdRecipe(html: string): { title: string | null; text: string; image: string | null } | null {
  const blocks = html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi);
  for (const [, json] of blocks) {
    let data: unknown;
    try {
      data = JSON.parse(json.trim());
    } catch {
      continue;
    }
    const r = findRecipeNode(data);
    if (!r) continue;
    const lines: string[] = [];
    const name = typeof r.name === "string" ? r.name : null;
    if (name) lines.push(name);
    if (r.recipeYield) lines.push(`Pour : ${[r.recipeYield].flat().join(", ")}`);
    const ingredients = [r.recipeIngredient ?? r.ingredients].flat().filter((x): x is string => typeof x === "string");
    if (ingredients.length) lines.push("", "Ingrédients :", ...ingredients.map((i) => `- ${clean(i)}`));
    const steps = flattenSteps(r.recipeInstructions);
    if (steps.length) lines.push("", "Étapes :", ...steps.map((s, i) => `${i + 1}. ${s}`));
    if (!ingredients.length && !steps.length) continue;
    const img = [r.image].flat()[0] as unknown;
    const image =
      typeof img === "string" ? img : img && typeof img === "object" ? ((img as { url?: string }).url ?? null) : null;
    return { title: name, text: lines.join("\n"), image };
  }
  return null;
}

type Node = Record<string, unknown> & {
  name?: unknown;
  recipeYield?: unknown;
  recipeIngredient?: unknown;
  ingredients?: unknown;
  recipeInstructions?: unknown;
  image?: unknown;
};

function findRecipeNode(data: unknown): Node | null {
  if (Array.isArray(data)) {
    for (const d of data) {
      const r = findRecipeNode(d);
      if (r) return r;
    }
    return null;
  }
  if (!data || typeof data !== "object") return null;
  const node = data as Node;
  const type = [node["@type"]].flat();
  if (type.includes("Recipe")) return node;
  return node["@graph"] ? findRecipeNode(node["@graph"]) : null;
}

function flattenSteps(v: unknown): string[] {
  if (typeof v === "string") return htmlToText(v).split(/\n+/).map(clean).filter(Boolean);
  if (Array.isArray(v)) return v.flatMap(flattenSteps);
  if (v && typeof v === "object") {
    const o = v as { text?: unknown; itemListElement?: unknown };
    if (o.itemListElement) return flattenSteps(o.itemListElement);
    if (typeof o.text === "string") return [clean(htmlToText(o.text))];
  }
  return [];
}

// ---------- Outils ----------

function readMeta(html: string) {
  const get = (key: string) => {
    const re = new RegExp(
      `<meta[^>]+(?:property|name)=["']${key}["'][^>]*content=["']([^"']*)["']|<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${key}["']`,
      "i",
    );
    const m = re.exec(html);
    const v = m?.[1] ?? m?.[2];
    return v ? decodeEntities(v).trim() || null : null;
  };
  return {
    title: get("og:title") ?? get("twitter:title"),
    description: get("og:description") ?? get("description"),
    image: get("og:image") ?? get("twitter:image"),
    url: get("og:url"),
    siteName: get("og:site_name"),
  };
}

async function getText(url: string, ua: string, headers: Record<string, string> = {}): Promise<string | null> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": ua, Accept: "text/html,*/*", ...headers },
      redirect: "follow",
      signal: AbortSignal.timeout(TIMEOUT),
      cache: "no-store",
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

async function getJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT), cache: "no-store" });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

/** Télécharge l'image côté serveur : les liens Instagram expirent et ne s'affichent pas ailleurs. */
async function getImage(url: string): Promise<LinkImage | null> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": SAFARI },
      signal: AbortSignal.timeout(TIMEOUT),
      cache: "no-store",
    });
    const type = res.headers.get("content-type")?.split(";")[0].trim();
    if (!res.ok || (type !== "image/jpeg" && type !== "image/png" && type !== "image/webp")) return null;
    const bytes = Buffer.from(await res.arrayBuffer());
    if (bytes.length < 2000 || bytes.length > MAX_IMAGE) return null;
    return { mediaType: type, data: bytes.toString("base64") };
  } catch {
    return null;
  }
}

function isPrivateHost(host: string): boolean {
  const h = host.toLowerCase().replace(/^\[|\]$/g, "");
  return (
    h === "localhost" ||
    h.endsWith(".localhost") ||
    h.endsWith(".internal") ||
    h.endsWith(".local") ||
    /^(127\.|10\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h) ||
    h === "::1" ||
    /^f[cd]/.test(h) ||
    h.startsWith("fe80")
  );
}

function htmlToText(html: string): string {
  return decodeEntities(
    html
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|li|h\d)>/gi, "\n")
      .replace(/<[^>]+>/g, ""),
  )
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function stripTrailingHashtags(text: string): string {
  return text.replace(/(?:\s*[#@][\p{L}\p{N}_.]+)+\s*$/u, "").trim();
}

function clean(s: string | undefined): string {
  return s ? decodeEntities(s).replace(/\s+/g, " ").trim() : "";
}

function decodeEntities(s: string): string {
  const named: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
  return s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const cp = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : m;
    }
    return named[e.toLowerCase()] ?? m;
  });
}
