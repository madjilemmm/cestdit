-- =============================================================================
--  C'est dit. — back-office interne
--  Migration 0001 : schéma complet + sécurité (RLS)
--
--  À coller dans Supabase > SQL Editor > New query > Run (une seule fois).
--
--  Règle d'or de ce fichier :
--    * personne n'a accès sans être connecté·e (le rôle « anon » n'a aucun droit) ;
--    * toute personne connectée = membre de l'équipe : elle lit et écrit les contenus ;
--    * seuls les admins touchent aux paramètres, aux mots-clés et aux rôles.
--  Rappel : « RLS » = Row Level Security = c'est la base de données elle-même
--  qui décide qui a le droit de voir ou modifier chaque ligne.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Types (listes de valeurs autorisées)
-- -----------------------------------------------------------------------------

create type role_equipe as enum ('admin', 'membre');

-- Les 7 formats « -dit »
create type format_dit as enum (
  'cestdit',               -- c'est dit.   : le décryptage
  'contredit',             -- contredit.   : le débat, deux avis
  'non_dit',               -- non-dit.     : les coulisses
  'oui_dit',               -- ouï-dit.     : le vrai ou faux
  'interdit',              -- interdit.    : ce que la loi permet ou non
  'predit',                -- prédit.      : le suivi des promesses
  'cest_toi_qui_ldis'      -- c'est toi qui l'dis. : le micro tendu aux 16-30 ans
);

-- Les 3 concepts graphiques : A La Tribune, B Le Point, C Le Compte rendu
create type concept_graphique as enum ('A', 'B', 'C');

create type priorite as enum ('basse', 'normale', 'haute');

-- Colonnes du kanban (« Bloqué » est un drapeau à part, voir sujets.bloque)
create type statut_pipeline as enum (
  'idee', 'recherche', 'script', 'visuel_montage', 'relecture', 'valide', 'publie'
);

create type plateforme as enum ('instagram', 'tiktok', 'youtube');

create type statut_depeche as enum ('nouvelle', 'ignoree', 'veille', 'transformee');

create type categorie_mot_cle as enum ('jeunes', 'institutionnel', 'format');

create type type_source as enum ('article', 'document_officiel', 'video', 'sondage', 'autre');

create type type_agenda as enum ('vote', 'debat', 'election', 'echeance', 'autre');

create type statut_promesse as enum ('tenue', 'en_cours', 'abandonnee', 'non_tenue');

create type type_voix as enum ('temoignage', 'micro_trottoir');

create type statut_question as enum ('nouvelle', 'traitee', 'ecartee');

create type type_contact as enum ('elu', 'expert', 'journaliste', 'partenaire', 'autre');

create type type_acteur as enum ('parti', 'personnalite');

-- -----------------------------------------------------------------------------
-- 2. Fonctions utilitaires
-- -----------------------------------------------------------------------------

-- Met à jour la colonne « modifie_le » à chaque modification.
create or replace function public.touch_modifie_le()
returns trigger language plpgsql as $$
begin
  new.modifie_le = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 3. Équipe : profils (un profil par compte de connexion)
-- -----------------------------------------------------------------------------

create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null,
  nom         text,
  role        role_equipe not null default 'membre',
  created_at  timestamptz not null default now()
);

-- « Cette personne est-elle admin ? » — security definer : la fonction lit la table
-- avec ses propres droits, ce qui évite qu'une règle RLS se rappelle elle-même.
create or replace function public.est_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- À chaque nouveau compte (invitation), on crée son profil.
-- La toute première personne devient admin (ça sert pour créer le premier compte).
-- Tous les autres comptes démarrent « membre » : on ne fait JAMAIS confiance aux
-- métadonnées envoyées par la personne pour le rôle.
create or replace function public.creer_profil()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, nom, role)
  values (
    new.id,
    new.email,
    nullif(btrim(new.raw_user_meta_data ->> 'nom'), ''),
    case when exists (select 1 from public.profiles) then 'membre'::role_equipe else 'admin'::role_equipe end
  );
  return new;
end;
$$;

create trigger sur_nouveau_compte
  after insert on auth.users
  for each row execute function public.creer_profil();

-- Garde-fou : seul un admin peut changer un rôle ou un email de profil.
create or replace function public.proteger_profil()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (new.role is distinct from old.role or new.email is distinct from old.email)
     and not public.est_admin()
     and auth.uid() is not null then   -- auth.uid() null = appel serveur (service role)
    raise exception 'Seul un admin peut changer un rôle.';
  end if;
  return new;
end;
$$;

create trigger proteger_profil
  before update on public.profiles
  for each row execute function public.proteger_profil();

-- -----------------------------------------------------------------------------
-- 4. Paramètres et mots-clés (réservés aux admins en écriture)
-- -----------------------------------------------------------------------------

-- Réglages libres : poids du score, durée de purge, seuils du baromètre, etc.
create table public.parametres (
  cle         text primary key,
  valeur      jsonb not null,
  description text,
  modifie_le  timestamptz not null default now()
);
create trigger parametres_touch before update on public.parametres
  for each row execute function public.touch_modifie_le();

-- Mots-clés du score de pertinence et de la suggestion de format.
--   categorie 'jeunes'         -> bonus fort
--   categorie 'institutionnel' -> bonus
--   categorie 'format'         -> suggère le format indiqué dans la colonne « format »
create table public.mots_cles (
  id         uuid primary key default gen_random_uuid(),
  mot        text not null,
  categorie  categorie_mot_cle not null,
  poids      integer not null default 1,
  format     format_dit,
  actif      boolean not null default true,
  created_at timestamptz not null default now(),
  constraint mots_cles_format_coherent check ((categorie = 'format') = (format is not null)),
  unique (mot, categorie)
);

-- -----------------------------------------------------------------------------
-- 5. Flux d'actualité
-- -----------------------------------------------------------------------------

create table public.sources_flux (
  id               uuid primary key default gen_random_uuid(),
  nom              text not null,
  url_flux         text not null unique,   -- l'adresse du flux RSS
  url_site         text,
  note             text,
  actif            boolean not null default true,
  derniere_maj     timestamptz,
  derniere_erreur  text,
  created_at       timestamptz not null default now()
);

create table public.depeches (
  id               uuid primary key default gen_random_uuid(),
  source_id        uuid references public.sources_flux (id) on delete set null,
  titre            text not null,
  titre_normalise  text not null,          -- pour repérer les titres très proches
  resume           text,
  lien             text not null unique,   -- même lien = même dépêche (anti-doublon)
  image_url        text,
  publiee_le       timestamptz,
  score            numeric not null default 0,
  detail_score     jsonb,                  -- pourquoi ce score (mots trouvés, bonus…)
  nb_sources       integer not null default 1,   -- « sujet chaud » si repris ailleurs
  format_suggere   format_dit,
  statut           statut_depeche not null default 'nouvelle',
  sujet_id         uuid,                   -- rempli quand on la transforme en sujet
  created_at       timestamptz not null default now()
);
create index depeches_score_idx   on public.depeches (score desc);
create index depeches_publiee_idx on public.depeches (publiee_le desc);
create index depeches_statut_idx  on public.depeches (statut, created_at);

-- Purge : supprime les dépêches « nouvelles » (non traitées) de plus de 30 jours.
-- Appelée par la route /api/flux/refresh.
create or replace function public.purger_depeches(jours integer default 30)
returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  delete from public.depeches
   where statut = 'nouvelle' and created_at < now() - make_interval(days => jours);
  get diagnostics n = row_count;
  return n;
end;
$$;
revoke execute on function public.purger_depeches(integer) from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- 6. Sujets (= contenus, de l'idée à la publication) et pipeline
-- -----------------------------------------------------------------------------

create table public.sujets (
  id               uuid primary key default gen_random_uuid(),
  titre            text not null,
  angle            text,
  format           format_dit,
  concept          concept_graphique,
  priorite         priorite not null default 'normale',
  statut           statut_pipeline not null default 'idee',
  bloque           boolean not null default false,
  motif_blocage    text,
  responsable_id   uuid references public.profiles (id) on delete set null,
  date_prevue      date,
  ordre            integer not null default 0,         -- position dans la colonne du kanban
  depeche_id       uuid references public.depeches (id) on delete set null,
  verifie_par      uuid references public.profiles (id) on delete set null,
  verifie_le       timestamptz,
  cree_par         uuid references public.profiles (id) on delete set null,
  created_at       timestamptz not null default now(),
  modifie_le       timestamptz not null default now()
);
create index sujets_statut_idx on public.sujets (statut, ordre);
create trigger sujets_touch before update on public.sujets
  for each row execute function public.touch_modifie_le();

alter table public.depeches
  add constraint depeches_sujet_fk foreign key (sujet_id) references public.sujets (id) on delete set null;

-- Sources attachées à un contenu (et citations exactes).
create table public.sources_contenu (
  id               uuid primary key default gen_random_uuid(),
  sujet_id         uuid not null references public.sujets (id) on delete cascade,
  type             type_source not null default 'article',
  titre            text not null,
  url              text,
  -- Pour une citation : mot pour mot, avec nom, fonction, date et source.
  citation         text,
  auteur_citation  text,
  fonction_auteur  text,
  date_citation    date,
  note             text,
  created_at       timestamptz not null default now(),
  constraint citation_complete check (
    citation is null
    or (auteur_citation is not null and fonction_auteur is not null and date_citation is not null)
  )
);
create index sources_contenu_sujet_idx on public.sources_contenu (sujet_id);

-- Règle de la charte : on ne passe pas en « Validé » (ni « Publié ») sans
-- au moins une source ET la case « Vérifié par [membre] » cochée.
create or replace function public.verifier_validation()
returns trigger language plpgsql as $$
declare doit_verifier boolean;
begin
  if new.statut not in ('valide', 'publie') then
    return new;
  end if;

  if tg_op = 'INSERT' then
    doit_verifier := true;
  else
    doit_verifier := new.statut is distinct from old.statut;
  end if;

  if doit_verifier then
    if new.verifie_par is null then
      raise exception 'Impossible de valider : personne n''a coché « Vérifié par ».';
    end if;
    if not exists (select 1 from public.sources_contenu where sujet_id = new.id) then
      raise exception 'Impossible de valider : ajoute au moins une source.';
    end if;
  end if;
  return new;
end;
$$;
create trigger sujets_verifier_validation
  before insert or update on public.sujets
  for each row execute function public.verifier_validation();

-- Scripts : trois blocs fixes.
create table public.scripts (
  id            uuid primary key default gen_random_uuid(),
  sujet_id      uuid not null unique references public.sujets (id) on delete cascade,
  ils_lont_dit  text not null default '',
  on_texplique  text not null default '',
  cest_dit      text not null default '',
  modifie_par   uuid references public.profiles (id) on delete set null,
  modifie_le    timestamptz not null default now()
);
create trigger scripts_touch before update on public.scripts
  for each row execute function public.touch_modifie_le();

-- -----------------------------------------------------------------------------
-- 7. Calendrier éditorial
-- -----------------------------------------------------------------------------

create table public.publications (
  id                uuid primary key default gen_random_uuid(),
  sujet_id          uuid not null references public.sujets (id) on delete cascade,
  plateforme        plateforme not null,
  publie_le         timestamptz not null,
  est_couverture    boolean not null default true,   -- la règle « pas 3 fois le même concept » compte les couvertures
  url_publication   text,
  effectuee         boolean not null default false,
  created_at        timestamptz not null default now()
);
create index publications_date_idx on public.publications (publie_le);

-- -----------------------------------------------------------------------------
-- 8. Baromètre de pluralisme
--    Aucune colonne « couleur » : aucune couleur n'est associée à un parti.
-- -----------------------------------------------------------------------------

create table public.camps (
  id    uuid primary key default gen_random_uuid(),
  nom   text not null unique
);

create table public.acteurs_politiques (
  id        uuid primary key default gen_random_uuid(),
  nom       text not null,
  type      type_acteur not null,
  camp_id   uuid references public.camps (id) on delete set null,
  photo_url text,
  created_at timestamptz not null default now(),
  unique (nom, type)
);

create table public.contenu_acteurs (
  sujet_id   uuid not null references public.sujets (id) on delete cascade,
  acteur_id  uuid not null references public.acteurs_politiques (id) on delete cascade,
  primary key (sujet_id, acteur_id)
);

-- -----------------------------------------------------------------------------
-- 9. Registre des corrections
-- -----------------------------------------------------------------------------

create table public.corrections (
  id            uuid primary key default gen_random_uuid(),
  sujet_id      uuid references public.sujets (id) on delete set null,
  contenu_titre text,                      -- titre gardé même si le sujet disparaît
  erreur        text not null,
  date_erreur   date not null default current_date,
  correction    text not null,
  corrigee_par  uuid references public.profiles (id) on delete set null,
  created_at    timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 10. Agenda politique
-- -----------------------------------------------------------------------------

create table public.agenda (
  id            uuid primary key default gen_random_uuid(),
  titre         text not null,
  type          type_agenda not null default 'autre',
  date_debut    timestamptz not null,
  date_fin      timestamptz,
  lieu          text,
  lien          text,
  description   text,
  origine       text not null default 'manuel',     -- 'manuel' ou nom de la source d'import
  id_externe    text,                               -- pour ne pas importer deux fois
  created_by    uuid references public.profiles (id) on delete set null,
  created_at    timestamptz not null default now(),
  unique (origine, id_externe)
);
create index agenda_date_idx on public.agenda (date_debut);

-- -----------------------------------------------------------------------------
-- 11. Tracker de promesses
-- -----------------------------------------------------------------------------

create table public.promesses (
  id              uuid primary key default gen_random_uuid(),
  promesse        text not null,
  auteur          text not null,
  fonction_auteur text,
  date_promesse   date not null,
  statut          statut_promesse not null default 'en_cours',
  sources         jsonb not null default '[]'::jsonb,   -- [{ "titre": "...", "url": "..." }]
  notes           text,
  created_at      timestamptz not null default now(),
  modifie_le      timestamptz not null default now()
);
create trigger promesses_touch before update on public.promesses
  for each row execute function public.touch_modifie_le();

-- -----------------------------------------------------------------------------
-- 12. Voix des jeunes
-- -----------------------------------------------------------------------------

create table public.voix_jeunes (
  id            uuid primary key default gen_random_uuid(),
  type          type_voix not null default 'temoignage',
  prenom        text not null,
  age           integer not null check (age between 10 and 99),
  ville         text not null,
  texte         text not null,
  sujet_id      uuid references public.sujets (id) on delete set null,
  -- Case obligatoire : sans autorisation de publication, la ligne n'est pas enregistrée.
  autorisation_publication boolean not null check (autorisation_publication = true),
  created_by    uuid references public.profiles (id) on delete set null,
  created_at    timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 13. Questions de l'audience
-- -----------------------------------------------------------------------------

create table public.questions_audience (
  id            uuid primary key default gen_random_uuid(),
  texte         text not null,
  plateforme    plateforme,
  pseudo        text,
  lien          text,
  statut        statut_question not null default 'nouvelle',
  sujet_id      uuid references public.sujets (id) on delete set null,
  created_by    uuid references public.profiles (id) on delete set null,
  created_at    timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 14. Stats (saisie hebdomadaire manuelle)
-- -----------------------------------------------------------------------------

create table public.stats_hebdo (
  id           uuid primary key default gen_random_uuid(),
  semaine      date not null,                     -- le lundi de la semaine
  plateforme   plateforme not null,
  format       format_dit,                        -- null = toutes formats confondus
  vues         integer not null default 0 check (vues >= 0),
  abonnes      integer not null default 0 check (abonnes >= 0),
  engagement   numeric not null default 0 check (engagement >= 0),   -- likes + commentaires + partages
  saisi_par    uuid references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now()
);
-- Une seule ligne par semaine + plateforme + format (et une pour « tous formats »).
create unique index stats_hebdo_unique_format
  on public.stats_hebdo (semaine, plateforme, format) where format is not null;
create unique index stats_hebdo_unique_global
  on public.stats_hebdo (semaine, plateforme) where format is null;

-- -----------------------------------------------------------------------------
-- 15. Contacts
-- -----------------------------------------------------------------------------

create table public.contacts (
  id            uuid primary key default gen_random_uuid(),
  nom           text not null,
  type          type_contact not null default 'autre',
  organisation  text,
  fonction      text,
  email         text,
  telephone     text,
  tags          text[] not null default '{}',
  notes         text,
  created_at    timestamptz not null default now(),
  modifie_le    timestamptz not null default now()
);
create trigger contacts_touch before update on public.contacts
  for each row execute function public.touch_modifie_le();

-- =============================================================================
-- 16. SÉCURITÉ : Row Level Security
-- =============================================================================

-- 16.1 Plus aucun droit par défaut pour les visiteurs non connectés.
revoke all on all tables    in schema public from anon;
revoke all on all sequences in schema public from anon;
revoke all on all functions in schema public from anon;
alter default privileges in schema public revoke all on tables    from anon;
alter default privileges in schema public revoke all on sequences from anon;
alter default privileges in schema public revoke all on functions from anon;

-- 16.2 Active la RLS sur TOUTES les tables (sans règle, personne ne passe).
alter table public.profiles            enable row level security;
alter table public.parametres          enable row level security;
alter table public.mots_cles           enable row level security;
alter table public.sources_flux        enable row level security;
alter table public.depeches            enable row level security;
alter table public.sujets              enable row level security;
alter table public.sources_contenu     enable row level security;
alter table public.scripts             enable row level security;
alter table public.publications        enable row level security;
alter table public.camps               enable row level security;
alter table public.acteurs_politiques  enable row level security;
alter table public.contenu_acteurs     enable row level security;
alter table public.corrections         enable row level security;
alter table public.agenda              enable row level security;
alter table public.promesses           enable row level security;
alter table public.voix_jeunes         enable row level security;
alter table public.questions_audience  enable row level security;
alter table public.stats_hebdo         enable row level security;
alter table public.contacts            enable row level security;

-- 16.3 Profils : tout le monde (connecté) voit l'équipe ; seul un admin modifie.
--      Les profils se créent par le déclencheur et se suppriment avec le compte.
create policy "profils_lecture" on public.profiles
  for select to authenticated using (true);

create policy "profils_modif_admin" on public.profiles
  for update to authenticated using (public.est_admin()) with check (public.est_admin());

-- Chacun·e peut corriger son propre nom (le déclencheur bloque rôle et email).
create policy "profils_modif_soi" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- 16.4 Paramètres et mots-clés : lecture pour toute l'équipe, écriture admin.
create policy "parametres_lecture" on public.parametres
  for select to authenticated using (true);
create policy "parametres_ecriture_admin" on public.parametres
  for all to authenticated using (public.est_admin()) with check (public.est_admin());

create policy "mots_cles_lecture" on public.mots_cles
  for select to authenticated using (true);
create policy "mots_cles_ecriture_admin" on public.mots_cles
  for all to authenticated using (public.est_admin()) with check (public.est_admin());

-- 16.5 Tout le reste : toute personne connectée lit et écrit.
do $$
declare t text;
begin
  foreach t in array array[
    'sources_flux', 'depeches', 'sujets', 'sources_contenu', 'scripts', 'publications',
    'camps', 'acteurs_politiques', 'contenu_acteurs', 'corrections', 'agenda',
    'promesses', 'voix_jeunes', 'questions_audience', 'stats_hebdo', 'contacts'
  ] loop
    execute format(
      'create policy %I on public.%I for all to authenticated using (true) with check (true)',
      t || '_equipe', t
    );
  end loop;
end $$;

-- 16.6 Droits de base pour les personnes connectées (la RLS fait le tri ensuite).
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
-- Les profils ne s'insèrent ni ne se suppriment à la main.
revoke insert, delete on public.profiles from authenticated;
