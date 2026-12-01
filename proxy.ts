import { NextResponse, type NextRequest } from "next/server";
import { isAuthed, SESSION_COOKIE } from "./lib/auth";

export async function proxy(request: NextRequest) {
  if (await isAuthed(request.cookies.get(SESSION_COOKIE)?.value)) return NextResponse.next();
  const url = new URL("/connexion", request.url);
  // Après connexion, on revient là où on allait (ex. un lien partagé vers /ajouter?url=…).
  const next = request.nextUrl.pathname + request.nextUrl.search;
  if (next !== "/") url.searchParams.set("next", next);
  return NextResponse.redirect(url);
}

export const config = {
  // Toutes les pages sauf la connexion, l'API (protégée route par route) et les fichiers statiques.
  matcher: ["/((?!connexion|api|_next|icon|apple-icon|manifest.webmanifest|favicon.ico).*)"],
};
