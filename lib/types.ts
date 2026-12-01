/** Style du plat : chaque recette est soit l'un, soit l'autre. */
export const STYLES = ["Healthy", "Gourmand"] as const;

export const CATEGORIES = [
  ...STYLES,
  "Pâtes",
  "Riz & céréales",
  "Salade",
  "Soupe",
  "Viande",
  "Poisson",
  "Végé",
  "Tarte & quiche",
  "Mijoté",
  "Street food",
  "Brunch",
  "Apéro",
  "Dessert",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const RAYONS = [
  "Fruits & légumes",
  "Boucherie & poisson",
  "Crèmerie & œufs",
  "Épicerie",
  "Épices & condiments",
  "Boulangerie",
  "Surgelés",
  "Boissons",
  "Autre",
] as const;
export type Rayon = (typeof RAYONS)[number];

export type Temperature = "chaud" | "froid";

export interface Ingredient {
  quantity: number | null;
  unit: string | null;
  /** Nom affiché, ex. "crème fraîche épaisse" */
  name: string;
  /** Nom normalisé partagé entre recettes, ex. "crème fraîche" */
  canonical: string;
  rayon: Rayon;
  /** Se gâte vite (frais, herbes, légumes, viande…) */
  perishable: boolean;
  /** Basique qu'on a presque toujours (sel, poivre, huile…) */
  staple: boolean;
}

export interface RecipeInput {
  title: string;
  emoji: string;
  source_url: string | null;
  /** Photo de couverture (URL publique), ou null → on affiche l'emoji */
  photo_url: string | null;
  servings: number;
  categories: Category[];
  temperature: Temperature;
  prep_minutes: number | null;
  ingredients: Ingredient[];
  steps: string[];
  notes: string | null;
}

export interface Recipe extends RecipeInput {
  id: string;
  created_at: string;
}

export interface RecipeWithStats extends Recipe {
  last_cooked_on: string | null;
  cook_count: number;
  avg_rating: number | null;
}

export interface CookLog {
  id: string;
  recipe_id: string;
  cooked_on: string; // YYYY-MM-DD
  rating: number | null;
  created_at: string;
}

export interface ShoppingItem {
  id: string;
  label: string;
  canonical: string;
  quantity: number | null;
  unit: string | null;
  extra: string | null;
  rayon: Rayon;
  checked: boolean;
  recipes: string[];
  created_at: string;
}

export type ShoppingItemInput = Omit<ShoppingItem, "id" | "created_at" | "checked">;
