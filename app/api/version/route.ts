/** Version actuellement en ligne (pas de connexion requise : ce n'est qu'un numéro). */
export function GET() {
  return Response.json({ version: process.env.BUILD_ID }, { headers: { "Cache-Control": "no-store" } });
}
