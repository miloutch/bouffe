# Bouffe : installer ta propre copie

Bouffe est un carnet de recettes pour iPhone/Android. Tu ajoutes une recette depuis une capture d'écran ou un lien Instagram/YouTube, Claude la lit et la met au propre pour 2 personnes. L'app te propose ensuite quoi manger ce soir, compose des menus de la semaine qui partagent les ingrédients frais (moins de gaspi) et tient une liste de courses partagée entre vos téléphones.

Ce dossier contient tout le code. Tu auras ta propre base de données, ton propre hébergement et ta propre clé Claude : rien n'est partagé avec l'app de ton frère.

---

## Ce qu'il te faut (tout est gratuit sauf Claude)

| Quoi | Pourquoi | Coût |
|---|---|---|
| Un **Mac** (ou PC) avec **Node.js 20+** ([nodejs.org](https://nodejs.org), version LTS) | pour lancer et mettre en ligne l'app | gratuit |
| **Claude Code** (app Claude sur ordi → onglet Code, ou `claude` dans le terminal) | il fait l'installation à ta place | inclus dans ton abonnement Claude |
| Un compte **[platform.claude.com](https://platform.claude.com)** + une clé API, avec un peu de crédit (5 à 10 $ suffisent) | c'est Claude qui lit les recettes | ~5-10 centimes par recette (ou ~0,2 centime avec Haiku) |
| Un compte **[supabase.com](https://supabase.com)** | la base de données (recettes, courses, photos) | gratuit |
| Un compte **[vercel.com](https://vercel.com)** | l'hébergement de l'app | gratuit |

> ⚠️ L'abonnement Claude (claude.ai) et la clé API sont deux choses différentes : la clé API se crée sur platform.claude.com et se paie à part, au crédit.

---

## La méthode simple : laisser Claude Code faire

1. Dézippe ce dossier où tu veux (ex. `Documents/bouffe`).
2. Ouvre Claude Code **dans ce dossier**.
3. Colle ce message :

```
Ce dossier est une app Next.js de recettes ("Bouffe") que mon frère m'a passée.
Lis A-LIRE-EN-PREMIER.md et README.md, puis aide-moi pas à pas à :
1. installer les dépendances et la tester en local sur mon Mac,
2. créer mon projet Supabase (région Europe) et lancer supabase/schema.sql dedans,
3. la mettre en ligne sur Vercel avec les variables d'environnement,
4. l'installer sur l'écran d'accueil de mon iPhone,
5. créer le raccourci iOS "Partager → Bouffe" pour Instagram.
Je ne suis pas développeur : explique-moi chaque étape simplement et dis-moi
exactement où cliquer quand je dois faire quelque chose moi-même sur un site.
```

Claude te guidera. Les seules choses que tu devras faire toi-même : créer les comptes, copier-coller les clés secrètes dans le fichier `.env.local` et dans Vercel, et choisir un mot de passe.

---

## La méthode manuelle (si tu préfères)

Tout est détaillé dans **README.md**. En résumé :

1. `npm install` dans le dossier.
2. `cp .env.example .env.local` puis remplis `ANTHROPIC_API_KEY` → `npm run dev` → ouvre http://localhost:3000 pour tester (les données restent alors dans un fichier local).
3. **Supabase** : nouveau projet (région Europe) → SQL Editor → colle tout `supabase/schema.sql` → Run. Récupère l'URL du projet et la clé `service_role` (Project Settings → API).
4. **Vercel** : `npx vercel` dans le dossier, puis dans Settings → Environment Variables ajoute :
   - `ANTHROPIC_API_KEY` : ta clé Claude
   - `SUPABASE_URL` : l'URL Supabase
   - `SUPABASE_SERVICE_ROLE_KEY` : la clé service_role
   - `APP_PASSWORD` : le mot de passe pour entrer dans l'app (obligatoire, sinon n'importe qui peut l'utiliser avec ta clé Claude)
   - *(optionnel)* `CLAUDE_MODEL=claude-haiku-5-5` pour payer ~40 fois moins cher
   
   puis `npx vercel --prod`.
5. **iPhone** : ouvre l'adresse `https://….vercel.app` dans Safari → Partager → **Sur l'écran d'accueil**.
6. **Raccourci Instagram** : voir la section « (Bonus) » du README.

Pour mettre à jour l'app après une modif : `npx vercel deploy --prod --yes`, puis bouton ↻ dans l'app.

---

## Bon à savoir

- **Ne partage jamais** ton fichier `.env.local` ni tes clés : elles donnent accès à ta base et à ton crédit Claude.
- Supabase gratuit **met le projet en pause après 7 jours sans utilisation** : il suffit de le relancer depuis le tableau de bord.
- Les recettes sont recalculées **pour 2 personnes**. Pour changer ça (ou n'importe quoi d'autre : catégories, couleurs, nom de l'app), demande simplement à Claude Code : « change l'app pour que les recettes soient pour 4 personnes ».
- Tout le reste (propositions, menus, courses) tourne sans IA : seul l'ajout de recette coûte quelque chose.
