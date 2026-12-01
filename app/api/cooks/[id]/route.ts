import type { NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth";
import { serverError } from "@/lib/api-utils";
import { store } from "@/lib/store";

export async function DELETE(request: NextRequest, ctx: RouteContext<"/api/cooks/[id]">) {
  const denied = await requireAuth(request);
  if (denied) return denied;
  const { id } = await ctx.params;
  try {
    await store().deleteCook(id);
    return Response.json({ ok: true });
  } catch (e) {
    return serverError(e);
  }
}
