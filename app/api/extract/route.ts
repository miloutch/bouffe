import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { badRequest, readJson, serverError } from "@/lib/api-utils";
import { extractRecipe, ExtractionError } from "@/lib/extract";
import { store } from "@/lib/store";

export const maxDuration = 120;

const ExtractRequest = z
  .object({
    images: z
      .array(
        z.object({
          mediaType: z.enum(["image/jpeg", "image/png", "image/webp", "image/gif"]),
          data: z.string().min(10),
        }),
      )
      .max(6)
      .default([]),
    text: z.string().trim().max(20000).nullable().default(null),
    url: z.string().trim().max(2000).nullable().default(null),
  })
  .refine((v) => v.images.length > 0 || (v.text && v.text.length > 10), {
    message: "Ajoute au moins une capture ou le texte de la recette.",
  });

export async function POST(request: Request) {
  const denied = await requireAuth(request);
  if (denied) return denied;
  let input;
  try {
    input = ExtractRequest.parse(await readJson(request));
  } catch (e) {
    return badRequest(e);
  }
  try {
    const recipes = await store().listRecipes();
    const knownCanonicals = [...new Set(recipes.flatMap((r) => r.ingredients.map((i) => i.canonical)))]
      .filter(Boolean)
      .slice(0, 400);
    const extraction = await extractRecipe({
      images: input.images,
      text: input.text || null,
      url: input.url || null,
      knownCanonicals,
    });
    return Response.json(extraction);
  } catch (e) {
    if (e instanceof ExtractionError) return Response.json({ error: e.message }, { status: 422 });
    return serverError(e);
  }
}
