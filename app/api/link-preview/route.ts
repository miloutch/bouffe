import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { badRequest, readJson, serverError } from "@/lib/api-utils";
import { fetchLinkPreview, LinkPreviewError } from "@/lib/link-preview";

export const maxDuration = 30;

const LinkRequest = z.object({ url: z.string().trim().min(8).max(2000) });

/** Récupère la légende et la photo d'un lien Instagram / YouTube / blog. */
export async function POST(request: Request) {
  const denied = await requireAuth(request);
  if (denied) return denied;
  let input;
  try {
    input = LinkRequest.parse(await readJson(request));
  } catch (e) {
    return badRequest(e);
  }
  try {
    return Response.json(await fetchLinkPreview(input.url));
  } catch (e) {
    if (e instanceof LinkPreviewError) return Response.json({ error: e.message }, { status: 422 });
    return serverError(e);
  }
}
