import type { NextRequest } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { badRequest, readJson, serverError } from "@/lib/api-utils";
import { store } from "@/lib/store";

const CookSchema = z.object({
  cooked_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  rating: z.number().int().min(1).max(5).nullable().default(null),
});

export async function POST(request: NextRequest, ctx: RouteContext<"/api/recipes/[id]/cooks">) {
  const denied = await requireAuth(request);
  if (denied) return denied;
  const { id } = await ctx.params;
  let input;
  try {
    input = CookSchema.parse(await readJson(request));
  } catch (e) {
    return badRequest(e);
  }
  try {
    if (!(await store().getRecipe(id))) return Response.json({ error: "Recette introuvable" }, { status: 404 });
    return Response.json(await store().addCook(id, input.cooked_on, input.rating), { status: 201 });
  } catch (e) {
    return serverError(e);
  }
}
