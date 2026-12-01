-- À coller dans Supabase → SQL Editor → New query → Run.

create table if not exists recipes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  emoji text not null default '🍽️',
  source_url text,
  photo_url text,
  servings int not null default 2,
  categories text[] not null default '{}',
  temperature text not null default 'chaud' check (temperature in ('chaud', 'froid')),
  prep_minutes int,
  ingredients jsonb not null default '[]',
  steps jsonb not null default '[]',
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists cook_log (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references recipes(id) on delete cascade,
  cooked_on date not null,
  rating smallint check (rating between 1 and 5),
  created_at timestamptz not null default now()
);
create index if not exists cook_log_recipe_idx on cook_log(recipe_id);

create table if not exists shopping_items (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  canonical text not null default '',
  quantity double precision,
  unit text,
  extra text,
  rayon text not null default 'Autre',
  checked boolean not null default false,
  recipes text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- L'app passe uniquement par son serveur (clé "service_role"), jamais directement depuis le téléphone.
-- On active la sécurité au niveau des lignes sans aucune règle : la clé publique n'a accès à rien.
alter table recipes enable row level security;
alter table cook_log enable row level security;
alter table shopping_items enable row level security;

-- Accès pour le serveur de l'app (clé secrète). Les nouveaux projets ne l'accordent plus automatiquement.
grant usage on schema public to service_role;
grant select, insert, update, delete on recipes, cook_log, shopping_items to service_role;

-- Photos de couverture (ajouté le 29/11/2026). Sans risque si déjà fait.
alter table recipes add column if not exists photo_url text;
insert into storage.buckets (id, name, public) values ('photos', 'photos', true) on conflict (id) do nothing;
