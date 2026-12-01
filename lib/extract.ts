import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { ExtractionSchema, type Extraction } from "./schema";
import { CATEGORIES, RAYONS, STYLES } from "./types";

const MODEL = process.env.CLAUDE_MODEL || "claude-opus-5-5";

// Les modèles Haiku n'ont pas de repli côté serveur en cas de refus.
const SUPPORTS_FALLBACK = /^claude-(opus|sonnet|fable)/.test(MODEL);

const SYSTEM = `Tu lis des recettes de cuisine (captures d'écran de posts Instagram/TikTok, pages de blog, texte copié) et tu les transformes en données structurées, en français.

Règles :
- Recalcule TOUTES les quantités pour 2 personnes. Indique dans original_servings le nombre de personnes de la recette d'origine (null si inconnu ; dans ce cas, suppose que la recette est pour 4 si les quantités paraissent familiales, sinon garde-les).
- Arrondis les quantités de façon pratique (ex. 0,5 oignon, 1 gousse d'ail, 150 g). Garde les unités françaises courantes : g, kg, ml, cl, l, c. à soupe, c. à café, pincée, botte, tranche, gousse, boîte. unit = null pour des pièces (ex. 2 œufs → quantity 2, unit null).
- name : le nom affiché, précis (ex. "crème fraîche épaisse", "coriandre fraîche").
- canonical : le nom normalisé de l'ingrédient, au singulier, en minuscules, sans adjectif inutile, pour reconnaître le même produit dans d'autres recettes (ex. "crème fraîche", "coriandre", "oignon rouge", "parmesan", "lait de coco"). Si un nom de la liste "ingrédients déjà connus" correspond au même produit, réutilise-le exactement.
- perishable : true si l'ingrédient se gâte en moins d'une semaine environ une fois acheté ou ouvert (légumes frais, herbes fraîches, viande, poisson, crème, fromage frais, lait de coco ouvert…). false pour le sec, les conserves fermées, les épices.
- staple : true pour les basiques qu'on a presque toujours dans la cuisine (sel, poivre, huile d'olive, huile neutre, beurre, sucre, farine, vinaigre, eau).
- rayon : le rayon du supermarché.
- categories : TOUJOURS exactement un style parmi ${STYLES.join(" ou ")} (Healthy = plat léger, équilibré, plein de légumes ; Gourmand = plat riche, réconfortant, fromage/crème/friture/sucre), puis 1 à 3 types de plat parmi : ${CATEGORIES.filter((c) => !(STYLES as readonly string[]).includes(c)).join(", ")}.
- temperature : "froid" pour un plat servi froid (salade, poke, gaspacho…), sinon "chaud".
- prep_minutes : temps total estimé (préparation + cuisson), en minutes.
- steps : étapes courtes et claires, adaptées à 2 personnes, sans numérotation.
- emoji : un seul emoji qui représente le plat.
- notes : astuces utiles de l'auteur (variantes, conservation), sinon null.
- Si le contenu ne contient pas de recette, mets is_recipe à false et remplis le reste au mieux (listes vides).
- N'invente pas d'ingrédients absents de la source, sauf le sel et le poivre s'ils sont implicites.

Rayons possibles : ${RAYONS.join(", ")}.`;

export interface ExtractInput {
  images: { mediaType: "image/jpeg" | "image/png" | "image/webp" | "image/gif"; data: string }[];
  text: string | null;
  url: string | null;
  knownCanonicals: string[];
}

export class ExtractionError extends Error {}

let client: Anthropic | null = null;

export async function extractRecipe(input: ExtractInput): Promise<Extraction> {
  if (!process.env.ANTHROPIC_API_KEY) throw new ExtractionError("Clé API Claude manquante (ANTHROPIC_API_KEY).");
  client ??= new Anthropic();
  const content: Anthropic.Beta.BetaContentBlockParam[] = input.images.map((img) => ({
    type: "image",
    source: { type: "base64", media_type: img.mediaType, data: img.data },
  }));
  const parts: string[] = [];
  if (input.url) parts.push(`Lien d'origine : ${input.url}`);
  if (input.text) parts.push(`Texte de la recette :\n${input.text}`);
  if (input.knownCanonicals.length)
    parts.push(`Ingrédients déjà connus dans notre carnet : ${input.knownCanonicals.join(", ")}`);
  parts.push(
    input.images.length > 1
      ? "Les captures ci-dessus font partie de la même recette. Extrais-la."
      : "Extrais la recette.",
  );
  content.push({ type: "text", text: parts.join("\n\n") });

  try {
    const response = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      system: SYSTEM,
      messages: [{ role: "user", content }],
      output_config: { effort: "low", format: betaZodOutputFormat(ExtractionSchema) },
      ...(SUPPORTS_FALLBACK ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
    });
    if (response.stop_reason === "refusal") throw new ExtractionError("Claude a refusé de lire ce contenu.");
    if (response.stop_reason === "max_tokens") throw new ExtractionError("La recette est trop longue à lire.");
    if (!response.parsed_output) throw new ExtractionError("Impossible de lire la réponse de Claude.");
    return response.parsed_output;
  } catch (error) {
    if (error instanceof ExtractionError) throw error;
    if (error instanceof Anthropic.AuthenticationError)
      throw new ExtractionError("Clé API Claude invalide ou manquante (ANTHROPIC_API_KEY).");
    if (error instanceof Anthropic.RateLimitError)
      throw new ExtractionError("Trop de demandes d'un coup, réessaie dans une minute.");
    if (error instanceof Anthropic.BadRequestError) {
      const msg = error.message.toLowerCase();
      if (msg.includes("credit")) throw new ExtractionError("Plus de crédit sur le compte Claude API.");
      throw new ExtractionError(`Requête refusée par Claude : ${error.message}`);
    }
    if (error instanceof Anthropic.APIConnectionError)
      throw new ExtractionError("Impossible de joindre Claude. Vérifie la connexion.");
    if (error instanceof Anthropic.APIError) throw new ExtractionError(`Erreur Claude (${error.status}).`);
    throw error;
  }
}
