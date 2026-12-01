import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  CookLog,
  Recipe,
  RecipeInput,
  RecipeWithStats,
  ShoppingItem,
  ShoppingItemInput,
} from "./types";

/**
 * Stockage des données.
 * - En ligne : Supabase (SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY).
 * - En local sans Supabase : un fichier JSON dans .data/ (pratique pour tester).
 */
interface Store {
  listRecipes(): Promise<Recipe[]>;
  getRecipe(id: string): Promise<Recipe | null>;
  createRecipe(input: RecipeInput): Promise<Recipe>;
  updateRecipe(id: string, input: RecipeInput): Promise<Recipe | null>;
  deleteRecipe(id: string): Promise<void>;
  listCooks(recipeId?: string): Promise<CookLog[]>;
  addCook(recipeId: string, cookedOn: string, rating: number | null): Promise<CookLog>;
  deleteCook(id: string): Promise<void>;
  listShopping(): Promise<ShoppingItem[]>;
  addShopping(items: ShoppingItemInput[]): Promise<void>;
  updateShopping(id: string, patch: Partial<ShoppingItem>): Promise<void>;
  deleteShopping(ids: string[]): Promise<void>;
  /** Enregistre une photo et renvoie son URL. */
  uploadPhoto(bytes: Buffer, contentType: PhotoType): Promise<string>;
  /** Supprime une photo si elle vient de chez nous (ignore les autres URL). */
  deletePhoto(url: string): Promise<void>;
}

export type PhotoType = "image/jpeg" | "image/png" | "image/webp";
const EXT: Record<PhotoType, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const BUCKET = "photos";
const photoName = (type: PhotoType) => `${randomUUID()}.${EXT[type]}`;

// ---------- Supabase ----------

/** Les recettes créées avant les photos n'ont pas le champ. */
const norm = (r: Recipe): Recipe => ({ ...r, photo_url: r.photo_url ?? null });

function supabaseStore(client: SupabaseClient): Store {
  const check = <T>(res: { data: T; error: { message: string } | null }): T => {
    if (res.error) throw new Error(res.error.message);
    return res.data;
  };
  return {
    async listRecipes() {
      return (check(await client.from("recipes").select("*").order("created_at", { ascending: false })) as Recipe[]).map(norm);
    },
    async getRecipe(id) {
      const r = check(await client.from("recipes").select("*").eq("id", id).maybeSingle()) as Recipe | null;
      return r && norm(r);
    },
    async createRecipe(input) {
      return check(await client.from("recipes").insert(input).select().single()) as Recipe;
    },
    async updateRecipe(id, input) {
      return check(await client.from("recipes").update(input).eq("id", id).select().maybeSingle()) as Recipe | null;
    },
    async deleteRecipe(id) {
      check(await client.from("recipes").delete().eq("id", id));
    },
    async listCooks(recipeId) {
      let q = client.from("cook_log").select("*").order("cooked_on", { ascending: false });
      if (recipeId) q = q.eq("recipe_id", recipeId);
      return check(await q) as CookLog[];
    },
    async addCook(recipeId, cookedOn, rating) {
      return check(
        await client.from("cook_log").insert({ recipe_id: recipeId, cooked_on: cookedOn, rating }).select().single(),
      ) as CookLog;
    },
    async deleteCook(id) {
      check(await client.from("cook_log").delete().eq("id", id));
    },
    async listShopping() {
      return check(await client.from("shopping_items").select("*").order("created_at")) as ShoppingItem[];
    },
    async addShopping(items) {
      if (items.length) check(await client.from("shopping_items").insert(items));
    },
    async updateShopping(id, patch) {
      check(await client.from("shopping_items").update(patch).eq("id", id));
    },
    async deleteShopping(ids) {
      if (ids.length) check(await client.from("shopping_items").delete().in("id", ids));
    },
    async uploadPhoto(bytes, contentType) {
      const name = photoName(contentType);
      const upload = () =>
        client.storage.from(BUCKET).upload(name, bytes, { contentType, cacheControl: "31536000", upsert: false });
      let res = await upload();
      if (res.error && /bucket not found/i.test(res.error.message)) {
        // Premier envoi : on crée le dossier de photos (public en lecture, noms impossibles à deviner).
        const created = await client.storage.createBucket(BUCKET, { public: true, fileSizeLimit: "8MB" });
        if (created.error && !/already exists/i.test(created.error.message)) throw new Error(created.error.message);
        res = await upload();
      }
      if (res.error) throw new Error(res.error.message);
      return client.storage.from(BUCKET).getPublicUrl(name).data.publicUrl;
    },
    async deletePhoto(url) {
      const marker = `/storage/v1/object/public/${BUCKET}/`;
      const i = url.indexOf(marker);
      if (i < 0 || !url.startsWith(process.env.SUPABASE_URL ?? "\0")) return;
      await client.storage.from(BUCKET).remove([decodeURIComponent(url.slice(i + marker.length))]);
    },
  };
}

// ---------- Fichier JSON local ----------

interface LocalDb {
  recipes: Recipe[];
  cook_log: CookLog[];
  shopping_items: ShoppingItem[];
}

const LOCAL_PATH = path.join(process.cwd(), ".data", "db.json");
export const LOCAL_PHOTOS = path.join(process.cwd(), ".data", "photos");
let queue: Promise<unknown> = Promise.resolve();

async function readLocal(): Promise<LocalDb> {
  try {
    return JSON.parse(await fs.readFile(LOCAL_PATH, "utf8")) as LocalDb;
  } catch {
    return { recipes: [], cook_log: [], shopping_items: [] };
  }
}

/** Sérialise les écritures pour éviter qu'elles se marchent dessus. */
function withLocal<T>(fn: (db: LocalDb) => T | Promise<T>, write = false): Promise<T> {
  const run = queue.then(async () => {
    const db = await readLocal();
    const result = await fn(db);
    if (write) {
      await fs.mkdir(path.dirname(LOCAL_PATH), { recursive: true });
      await fs.writeFile(LOCAL_PATH, JSON.stringify(db, null, 2));
    }
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}

const now = () => new Date().toISOString();

const localStore: Store = {
  listRecipes: () =>
    withLocal((db) => [...db.recipes].sort((a, b) => b.created_at.localeCompare(a.created_at)).map(norm)),
  getRecipe: (id) =>
    withLocal((db) => {
      const r = db.recipes.find((x) => x.id === id);
      return r ? norm(r) : null;
    }),
  createRecipe: (input) =>
    withLocal((db) => {
      const r: Recipe = { ...input, id: randomUUID(), created_at: now() };
      db.recipes.push(r);
      return r;
    }, true),
  updateRecipe: (id, input) =>
    withLocal((db) => {
      const i = db.recipes.findIndex((r) => r.id === id);
      if (i < 0) return null;
      db.recipes[i] = { ...db.recipes[i], ...input };
      return db.recipes[i];
    }, true),
  deleteRecipe: (id) =>
    withLocal((db) => {
      db.recipes = db.recipes.filter((r) => r.id !== id);
      db.cook_log = db.cook_log.filter((c) => c.recipe_id !== id);
    }, true),
  listCooks: (recipeId) =>
    withLocal((db) =>
      db.cook_log
        .filter((c) => !recipeId || c.recipe_id === recipeId)
        .sort((a, b) => b.cooked_on.localeCompare(a.cooked_on)),
    ),
  addCook: (recipeId, cookedOn, rating) =>
    withLocal((db) => {
      const c: CookLog = { id: randomUUID(), recipe_id: recipeId, cooked_on: cookedOn, rating, created_at: now() };
      db.cook_log.push(c);
      return c;
    }, true),
  deleteCook: (id) =>
    withLocal((db) => {
      db.cook_log = db.cook_log.filter((c) => c.id !== id);
    }, true),
  listShopping: () => withLocal((db) => db.shopping_items),
  addShopping: (items) =>
    withLocal((db) => {
      for (const it of items) db.shopping_items.push({ ...it, id: randomUUID(), checked: false, created_at: now() });
    }, true),
  updateShopping: (id, patch) =>
    withLocal((db) => {
      const it = db.shopping_items.find((s) => s.id === id);
      if (it) Object.assign(it, patch, { id });
    }, true),
  deleteShopping: (ids) =>
    withLocal((db) => {
      db.shopping_items = db.shopping_items.filter((s) => !ids.includes(s.id));
    }, true),
  async uploadPhoto(bytes, contentType) {
    const name = photoName(contentType);
    await fs.mkdir(LOCAL_PHOTOS, { recursive: true });
    await fs.writeFile(path.join(LOCAL_PHOTOS, name), bytes);
    return `/api/photos/${name}`;
  },
  async deletePhoto(url) {
    const m = /^\/api\/photos\/([\w-]+\.(?:jpg|png|webp))$/.exec(url);
    if (m) await fs.rm(path.join(LOCAL_PHOTOS, m[1]), { force: true });
  },
};

// ---------- Sélection ----------

let cached: Store | null = null;

export function store(): Store {
  if (cached) return cached;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && key) {
    cached = supabaseStore(createClient(url, key, { auth: { persistSession: false } }));
  } else if (process.env.VERCEL) {
    throw new Error("SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY doivent être configurés sur Vercel.");
  } else {
    cached = localStore;
  }
  return cached;
}

/** Recettes enrichies avec la date de dernière réalisation, le nombre de fois et la note moyenne. */
export async function listRecipesWithStats(): Promise<RecipeWithStats[]> {
  const [recipes, cooks] = await Promise.all([store().listRecipes(), store().listCooks()]);
  return recipes.map((r) => withStats(r, cooks.filter((c) => c.recipe_id === r.id)));
}

export function withStats(r: Recipe, cooks: CookLog[]): RecipeWithStats {
  const ratings = cooks.map((c) => c.rating).filter((x): x is number => x != null);
  return {
    ...r,
    last_cooked_on: cooks.reduce<string | null>((m, c) => (!m || c.cooked_on > m ? c.cooked_on : m), null),
    cook_count: cooks.length,
    avg_rating: ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null,
  };
}
