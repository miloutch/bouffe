import type { NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth";
import { badRequest, readJson, serverError } from "@/lib/api-utils";
import { RecipeInputSchema } from "@/lib/schema";
import { store, withStats } from "@/lib/store";

export async function GET(request: NextRequest, ctx: RouteContext<"/api/recipes/[id]">) {
  const denied = await requireAuth(request);
  if (denied) return denied;
  const { id } = await ctx.params;
  try {
    const [recipe, cooks] = await Promise.all([store().getRecipe(id), store().listCooks(id)]);
    if (!recipe) return Response.json({ error: "Recette introuvable" }, { status: 404 });
    return Response.json({ recipe: withStats(recipe, cooks), cooks });
  } catch (e) {
    return serverError(e);
  }
}

export async function PUT(request: NextRequest, ctx: RouteContext<"/api/recipes/[id]">) {
  const denied = await requireAuth(request);
  if (denied) return denied;
  const { id } = await ctx.params;
  let input;
  try {
    input = RecipeInputSchema.parse(await readJson(request));
  } catch (e) {
    return badRequest(e);
  }
  try {
    const before = await store().getRecipe(id);
    const updated = await store().updateRecipe(id, input);
    if (!updated) return Response.json({ error: "Recette introuvable" }, { status: 404 });
    if (before?.photo_url && before.photo_url !== updated.photo_url) {
      await store().deletePhoto(before.photo_url).catch(console.error);
    }
    return Response.json(updated);
  } catch (e) {
    return serverError(e);
  }
}

export async function DELETE(request: NextRequest, ctx: RouteContext<"/api/recipes/[id]">) {
  const denied = await requireAuth(request);
  if (denied) return denied;
  const { id } = await ctx.params;
  try {
    const recipe = await store().getRecipe(id);
    await store().deleteRecipe(id);
    if (recipe?.photo_url) await store().deletePhoto(recipe.photo_url).catch(console.error);
    return Response.json({ ok: true });
  } catch (e) {
    return serverError(e);
  }
}
