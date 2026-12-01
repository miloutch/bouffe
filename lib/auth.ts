/**
 * Protection simple par mot de passe partagé (APP_PASSWORD).
 * Le cookie contient un HMAC du mot de passe : changer le mot de passe déconnecte tout le monde.
 * Sans APP_PASSWORD (dev local), l'app est ouverte.
 */
export const SESSION_COOKIE = "bouffe_session";

export async function sessionToken(password: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(password), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
  ]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode("bouffe-session-v1"));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function isAuthed(cookieValue: string | undefined): Promise<boolean> {
  const password = process.env.APP_PASSWORD;
  if (!password) return true;
  if (!cookieValue) return false;
  return cookieValue === (await sessionToken(password));
}

/** À appeler en tête de chaque route API. Renvoie une réponse 401 si besoin. */
export async function requireAuth(request: Request): Promise<Response | null> {
  const cookie = request.headers
    .get("cookie")
    ?.split(/;\s*/)
    .find((c) => c.startsWith(SESSION_COOKIE + "="))
    ?.slice(SESSION_COOKIE.length + 1);
  if (await isAuthed(cookie)) return null;
  return Response.json({ error: "Non connecté" }, { status: 401 });
}
