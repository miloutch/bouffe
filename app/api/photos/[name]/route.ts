import { promises as fs } from "fs";
import path from "path";
import type { NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth";
import { LOCAL_PHOTOS } from "@/lib/store";

const TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

/** Sert les photos en mode local (sans Supabase). En ligne, elles viennent directement de Supabase Storage. */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/photos/[name]">) {
  const denied = await requireAuth(request);
  if (denied) return denied;
  const { name } = await ctx.params;
  const m = /^[\w-]+\.(jpg|png|webp)$/.exec(name);
  if (!m) return new Response("Introuvable", { status: 404 });
  try {
    const bytes = await fs.readFile(path.join(LOCAL_PHOTOS, name));
    return new Response(bytes, {
      headers: { "Content-Type": TYPES[m[1]], "Cache-Control": "private, max-age=31536000, immutable" },
    });
  } catch {
    return new Response("Introuvable", { status: 404 });
  }
}
