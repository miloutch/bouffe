# Bouffe 🍝

Le carnet de recettes de la maison : on ajoute une recette depuis une capture d'écran Instagram, Claude la lit et la met au propre pour 2, et l'app propose quoi manger et compose des menus de la semaine qui partagent leurs ingrédients frais.

## Ce que fait l'app

| Écran | Ce qu'on y fait |
|---|---|
| **Recettes** | Toutes les recettes, avec recherche (par plat ou ingrédient), filtres chaud/froid/rapide/catégorie, tri « pas faites depuis longtemps ». |
| **Ajouter (+)** | 1 à 6 captures d'écran d'une même recette (et/ou le texte collé, le lien). Claude extrait titre, ingrédients pour 2, étapes, catégories, rayons. On vérifie, on enregistre. |
| **Fiche recette** | « On l'a fait » (date + note), « Aux courses », lien vers la vidéo d'origine, historique. |
| **Ce soir** | 3 idées tirées au sort, en favorisant ce qu'on n'a pas mangé depuis longtemps et ce qu'on a bien noté. |
| **Semaine** | Choisir 2 à 6 repas (et éventuellement un plat imposé) → l'app propose les menus qui réutilisent le plus d'ingrédients frais, et montre ce qui ne servira qu'une fois. |
| **Courses** | Liste partagée en direct entre les deux téléphones, rangée par rayon, quantités additionnées. Bouton « Partager » pour l'envoyer par message. |

## Tester sur le Mac

```bash
cd "APP BOUFFE/bouffe"
cp .env.example .env.local   # puis colle ta clé ANTHROPIC_API_KEY dedans
npm run dev
```

Ouvre http://localhost:3000. Sans Supabase, les données sont dans `.data/db.json`.

## Mise en ligne (gratuit)

### 1. Supabase (la base de données)
1. Crée un projet sur [supabase.com](https://supabase.com) (région Europe, offre gratuite).
2. **SQL Editor → New query** : colle le contenu de [`supabase/schema.sql`](supabase/schema.sql), puis **Run**.
3. **Project Settings → API** : note l'**URL** du projet et la clé **service_role** (secrète).

> L'offre gratuite met le projet en pause après 7 jours sans aucune utilisation. Il suffit de le réactiver depuis le tableau de bord.

### 2. Vercel (l'hébergement)
```bash
cd "APP BOUFFE/bouffe"
npx vercel          # connexion + création du projet (accepter les réglages proposés)
```
Puis sur vercel.com → ton projet → **Settings → Environment Variables**, ajoute :

| Nom | Valeur |
|---|---|
| `ANTHROPIC_API_KEY` | ta clé Claude |
| `SUPABASE_URL` | l'URL Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | la clé service_role |
| `APP_PASSWORD` | un mot de passe à partager avec ceux qui utiliseront l’app |

Et enfin :
```bash
npx vercel --prod
```

### 3. Sur les iPhone
Ouvre l'adresse `https://….vercel.app` dans **Safari** → bouton Partager → **Sur l'écran d'accueil**. L'app s'ouvre ensuite en plein écran comme une vraie app.

### 4. (Bonus) Envoyer un post Instagram en 2 touches
Dans l'app **Raccourcis** : nouveau raccourci →
1. Réglages (ⓘ) → activer **Afficher dans la feuille de partage**, types acceptés : URL et Texte.
2. Action **Encoder en URL** (entrée : *Entrée du raccourci*).
3. Action **URL** : `https://TON-APP.vercel.app/ajouter?url=` suivi de *Texte encodé en URL*.
4. Action **Ouvrir les URL**.

Depuis Instagram ou YouTube : Partager → Bouffe. La page « Ajouter » s'ouvre et va chercher toute seule la légende du post (ou la description de la vidéo) et la photo, qui devient la couverture. Il reste à vérifier le texte puis « Lire la recette ». Si la recette n'est pas dans la légende (souvent le cas sur YouTube), ajouter des captures.

Ça marche aussi en collant un lien dans le champ « Lien du post », et avec les blogs de cuisine (Marmiton, etc.) qui décrivent leurs recettes en données structurées.

Sur Android, l'app installée apparaît directement dans le menu Partager (pas besoin de raccourci).

## Coût
Seule la lecture des recettes par Claude est payante. Avec `claude-opus-5-5` (réglage par défaut, effort « low »), compter **environ 5 à 10 centimes par recette** selon le nombre de captures : 24 $ de crédit ≈ 250-400 recettes. Pour diviser par ~40, mettre `CLAUDE_MODEL=claude-haiku-5-5` dans les variables d'environnement (lecture un peu moins fine). Tout le reste (planning, courses, propositions) tourne sans IA, donc gratuitement.

## Structure du code
- `lib/extract.ts` — appel à Claude (sortie structurée validée par zod)
- `lib/planner.ts` — propositions du soir et algorithme des menus anti-gaspi
- `lib/shopping.ts` — fusion des ingrédients en liste de courses
- `lib/store.ts` — Supabase en ligne, fichier JSON en local
- `app/` — écrans et routes API, `proxy.ts` — protection par mot de passe
