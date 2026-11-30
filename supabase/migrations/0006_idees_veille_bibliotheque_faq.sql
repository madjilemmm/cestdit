-- =============================================================================
--  C'est dit. — Migration 0006 : idées du jour (IA), veille réseaux sociaux, bibliothèque, FAQ
--  À coller dans Supabase > SQL Editor > Run, APRÈS 0001 à 0005. Relançable sans casse.
-- =============================================================================

-- ---------- Idées de sujets proposées chaque matin ----------
create table if not exists public.idees_ia (
  id          uuid primary key default gen_random_uuid(),
  jour        date not null,
  titre       text not null,
  angle       text,
  format      format_dit,
  pourquoi    text,                                   -- pourquoi maintenant / pourquoi ça peut marcher
  urgence     text not null default 'semaine' check (urgence in ('aujourdhui', 'semaine')),
  sources     jsonb not null default '[]'::jsonb,     -- [{ "titre": "...", "url": "..." }]
  methode     text not null default 'ia' check (methode in ('ia', 'regles')),
  statut      text not null default 'proposee' check (statut in ('proposee', 'retenue', 'ecartee')),
  sujet_id    uuid references public.sujets (id) on delete set null,
  created_at  timestamptz not null default now()
);
create index if not exists idees_ia_jour_idx on public.idees_ia (jour desc);

-- ---------- Veille réseaux sociaux : ce qui est tendance ----------
create table if not exists public.tendances (
  id           uuid primary key default gen_random_uuid(),
  plateforme   text not null check (plateforme in ('google', 'fediverse', 'tiktok', 'instagram', 'youtube', 'x', 'autre')),
  libelle      text not null,
  url          text,
  detail       text,
  rang         integer,                               -- 1 = tout en haut de la plateforme
  volume       text,                                  -- ex. « 2 000+ recherches »
  origine      text not null default 'auto' check (origine in ('auto', 'manuel')),
  jour         date not null default current_date,
  recupere_le  timestamptz not null default now(),
  ajoute_par   uuid references public.profiles (id) on delete set null,
  unique (plateforme, libelle, jour)
);
create index if not exists tendances_jour_idx on public.tendances (jour desc);

-- ---------- Bibliothèque : articles fiables à garder, seuls ou croisés en « dossier » ----------
create table if not exists public.bibliotheque (
  id          uuid primary key default gen_random_uuid(),
  groupe      uuid,                                   -- même valeur = articles d'un même dossier croisé
  titre       text not null,
  url         text not null unique,
  media       text,
  resume      text,
  pourquoi    text,                                   -- pourquoi c'est utile pour le média
  tags        text[] not null default '{}',
  depeche_id  uuid references public.depeches (id) on delete set null,
  ajoute_par  uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now()
);
create index if not exists bibliotheque_groupe_idx on public.bibliotheque (groupe);

-- ---------- FAQ : éléments de langage ----------
create table if not exists public.faq (
  id           uuid primary key default gen_random_uuid(),
  question     text not null,
  reponse      text not null,                         -- « ce qu'on dit » : court, prêt à répéter
  argumentaire text,                                  -- les faits et arguments derrière
  a_eviter     text,                                  -- les formules à ne pas employer
  categorie    text,
  sources      jsonb not null default '[]'::jsonb,
  verifie_par  uuid references public.profiles (id) on delete set null,
  verifie_le   timestamptz,
  created_by   uuid references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now(),
  modifie_le   timestamptz not null default now()
);
drop trigger if exists faq_touch on public.faq;
create trigger faq_touch before update on public.faq
  for each row execute function public.touch_modifie_le();

-- ---------- Sécurité : mêmes règles que le reste (équipe connectée seulement) ----------
alter table public.idees_ia     enable row level security;
alter table public.tendances    enable row level security;
alter table public.bibliotheque enable row level security;
alter table public.faq          enable row level security;

do $$
declare t text;
begin
  foreach t in array array['idees_ia', 'tendances', 'bibliotheque', 'faq'] loop
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = t and policyname = t || '_equipe') then
      execute format('create policy %I on public.%I for all to authenticated using (true) with check (true)', t || '_equipe', t);
    end if;
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('revoke all on public.%I from anon', t);
  end loop;
end $$;
