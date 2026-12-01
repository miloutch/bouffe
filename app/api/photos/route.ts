import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { badRequest, readJson, serverError } from "@/lib/api-utils";
import { store } from "@/lib/store";

const PhotoRequest = z.object({
  mediaType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  // ~3 Mo une fois décodé : la photo est déjà réduite côté téléphone.
  data: z.string().min(100).max(4_000_000),
});

/** Reçoit une photo de couverture (base64) et renvoie son URL. */
export async function POST(request: Request) {
  const denied = await requireAuth(request);
  if (denied) return denied;
  let input;
  try {
    input = PhotoRequest.parse(await readJson(request));
  } catch (e) {
    return badRequest(e);
  }
  try {
    const url = await store().uploadPhoto(Buffer.from(input.data, "base64"), input.mediaType);
    return Response.json({ url }, { status: 201 });
  } catch (e) {
    return serverError(e);
  }
}
