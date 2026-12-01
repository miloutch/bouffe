import "server-only";
import { z } from "zod";

export function badRequest(error: unknown): Response {
  if (error instanceof z.ZodError) {
    return Response.json({ error: "Données invalides", details: error.issues.slice(0, 5) }, { status: 400 });
  }
  return Response.json({ error: "Requête invalide" }, { status: 400 });
}

export function serverError(error: unknown): Response {
  console.error(error);
  const message = error instanceof Error ? error.message : "Erreur inattendue";
  return Response.json({ error: message }, { status: 500 });
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new z.ZodError([]);
  }
}
