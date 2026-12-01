import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { badRequest, readJson, serverError } from "@/lib/api-utils";
import { store } from "@/lib/store";
import { RAYONS } from "@/lib/types";

const ItemSchema = z.object({
  label: z.string().trim().min(1).max(200),
  canonical: z.string().trim().max(200),
  quantity: z.number().nullable(),
  unit: z.string().max(50).nullable(),
  extra: z.string().max(200).nullable().default(null),
  rayon: z.enum(RAYONS),
  recipes: z.array(z.string().max(200)).max(20).default([]),
});

export async function GET(request: Request) {
  const denied = await requireAuth(request);
  if (denied) return denied;
  try {
    return Response.json(await store().listShopping());
  } catch (e) {
    return serverError(e);
  }
}

/** Ajoute des articles ; fusionne avec un article non coché identique (même ingrédient, même unité). */
export async function POST(request: Request) {
  const denied = await requireAuth(request);
  if (denied) return denied;
  let items;
  try {
    items = z.object({ items: z.array(ItemSchema).max(200) }).parse(await readJson(request)).items;
  } catch (e) {
    return badRequest(e);
  }
  try {
    const existing = (await store().listShopping()).filter((s) => !s.checked);
    const toAdd = [];
    for (const it of items) {
      const canonical = (it.canonical || it.label).toLowerCase();
      const match = existing.find(
        (s) =>
          s.canonical === canonical &&
          (s.unit ?? null) === (it.unit ?? null) &&
          (s.quantity == null) === (it.quantity == null),
      );
      if (match) {
        await store().updateShopping(match.id, {
          quantity: match.quantity != null && it.quantity != null ? match.quantity + it.quantity : match.quantity,
          recipes: [...new Set([...match.recipes, ...it.recipes])],
        });
      } else {
        toAdd.push({ ...it, canonical });
      }
    }
    await store().addShopping(toAdd);
    return Response.json(await store().listShopping());
  } catch (e) {
    return serverError(e);
  }
}

export async function PATCH(request: Request) {
  const denied = await requireAuth(request);
  if (denied) return denied;
  let input;
  try {
    input = z
      .object({ id: z.string().min(1), checked: z.boolean().optional(), label: z.string().trim().min(1).max(200).optional() })
      .parse(await readJson(request));
  } catch (e) {
    return badRequest(e);
  }
  try {
    const { id, ...patch } = input;
    await store().updateShopping(id, patch);
    return Response.json({ ok: true });
  } catch (e) {
    return serverError(e);
  }
}

export async function DELETE(request: Request) {
  const denied = await requireAuth(request);
  if (denied) return denied;
  let ids;
  try {
    ids = z.object({ ids: z.array(z.string()).max(500) }).parse(await readJson(request)).ids;
  } catch (e) {
    return badRequest(e);
  }
  try {
    await store().deleteShopping(ids);
    return Response.json({ ok: true });
  } catch (e) {
    return serverError(e);
  }
}
