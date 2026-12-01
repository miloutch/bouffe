import { z } from "zod";
import { CATEGORIES, RAYONS } from "./types";

export const IngredientSchema = z.object({
  quantity: z.number().nullable(),
  unit: z.string().nullable(),
  name: z.string(),
  canonical: z.string(),
  rayon: z.enum(RAYONS),
  perishable: z.boolean(),
  staple: z.boolean(),
});

/** Validation d'une recette envoyée par l'app (création / modification). */
export const RecipeInputSchema = z.object({
  title: z.string().trim().min(1).max(200),
  emoji: z.string().max(16).default("🍽️"),
  source_url: z.string().trim().max(2000).nullable().default(null),
  photo_url: z
    .string()
    .trim()
    .max(2000)
    .regex(/^(https:\/\/|\/api\/photos\/)/)
    .nullable()
    .default(null),
  servings: z.number().int().min(1).max(20).default(2),
  categories: z.array(z.enum(CATEGORIES)).default([]),
  temperature: z.enum(["chaud", "froid"]).default("chaud"),
  prep_minutes: z.number().int().min(0).max(2000).nullable().default(null),
  ingredients: z.array(IngredientSchema).max(80).default([]),
  steps: z.array(z.string()).max(60).default([]),
  notes: z.string().max(5000).nullable().default(null),
});

/** Ce que Claude renvoie quand il lit une recette. */
export const ExtractionSchema = z.object({
  is_recipe: z.boolean(),
  title: z.string(),
  emoji: z.string(),
  original_servings: z.number().nullable(),
  categories: z.array(z.enum(CATEGORIES)),
  temperature: z.enum(["chaud", "froid"]),
  prep_minutes: z.number().nullable(),
  ingredients: z.array(IngredientSchema),
  steps: z.array(z.string()),
  notes: z.string().nullable(),
});
export type Extraction = z.infer<typeof ExtractionSchema>;
