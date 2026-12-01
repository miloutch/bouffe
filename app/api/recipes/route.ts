import { requireAuth } from "@/lib/auth";
import { badRequest, readJson, serverError } from "@/lib/api-utils";
import { RecipeInputSchema } from "@/lib/schema";
import { listRecipesWithStats, store } from "@/lib/store";
import { z } from "zod";

export async function GET(request: Request) {
  const denied = await requireAuth(request);
  if (denied) return denied;
  try {
    return Response.json(await listRecipesWithStats());
  } catch (e) {
    return serverError(e);
  }
}

export async function POST(request: Request) {
  const denied = await requireAuth(request);
  if (denied) return denied;
  let input;
  try {
    input = RecipeInputSchema.parse(await readJson(request));
  } catch (e) {
    return badRequest(e instanceof z.ZodError ? e : null);
  }
  try {
    return Response.json(await store().createRecipe(input), { status: 201 });
  } catch (e) {
    return serverError(e);
  }
}
