import { SESSION_COOKIE, sessionToken } from "@/lib/auth";

export async function POST(request: Request) {
  const password = process.env.APP_PASSWORD;
  const body = (await request.json().catch(() => ({}))) as { password?: string };
  if (!password) return Response.json({ ok: true });
  if (typeof body.password !== "string" || body.password !== password) {
    await new Promise((r) => setTimeout(r, 800)); // ralentit les essais au hasard
    return Response.json({ error: "Mauvais mot de passe" }, { status: 401 });
  }
  const token = await sessionToken(password);
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return new Response(JSON.stringify({ ok: true }), {
    headers: {
      "Content-Type": "application/json",
      "Set-Cookie": `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 400}${secure}`,
    },
  });
}
