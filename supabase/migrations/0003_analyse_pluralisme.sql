-- =============================================================================
--  C'est dit. — Migration 0003 : analyse automatique du pluralisme
--  À coller dans Supabase > SQL Editor > Run, APRÈS 0001 et 0002. Relançable sans casse.
--
--  Pour chaque sujet traité, l'IA (ou, sans IA, les partis cités) note l'orientation du
--  TRAITEMENT sur une échelle : -2 extrême gauche · -1 gauche · 0 centre · +1 droite · +2 extrême droite.
--  Aucune couleur ici : aucun camp n'est associé à une couleur.
-- =============================================================================

create table if not exists public.analyses_pluralisme (
  sujet_id       uuid primary key references public.sujets (id) on delete cascade,
  score          numeric not null check (score between -2 and 2),
  score_manuel   numeric check (score_manuel between -2 and 2),   -- correction faite par l'équipe : elle prime
  explication    text not null,
  pistes         text,                                             -- comment rééquilibrer
  parties_citees text[] not null default '{}',
  confiance      text,
  methode        text not null check (methode in ('ia', 'regles')),
  modele         text,
  empreinte      text not null,                                    -- empreinte du texte analysé : pas de nouvel appel si rien n'a changé
  analyse_le     timestamptz not null default now()
);

-- D'où vient un tag « parti cité » : saisi à la main, ou repéré par l'IA.
alter table public.contenu_acteurs add column if not exists origine text not null default 'manuel';

alter table public.analyses_pluralisme enable row level security;

do $$ begin
  if not exists (select 1 from pg_policies where tablename = 'analyses_pluralisme' and policyname = 'analyses_pluralisme_equipe') then
    create policy analyses_pluralisme_equipe on public.analyses_pluralisme
      for all to authenticated using (true) with check (true);
  end if;
end $$;

grant select, insert, update, delete on public.analyses_pluralisme to authenticated;
revoke all on public.analyses_pluralisme from anon;
