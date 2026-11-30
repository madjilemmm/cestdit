-- =============================================================================
--  C'est dit. — Migration 0005 : mots-clés qui suggèrent le format « monde-dit. »
--  À lancer APRÈS 0004 (la base veut que la nouvelle valeur soit enregistrée d'abord).
--  Relançable sans casse. Tout reste modifiable dans Paramètres.
-- =============================================================================

insert into public.mots_cles (mot, categorie, poids, format) values
  ('international', 'format', 3, 'monde_dit'), ('diplomatie', 'format', 3, 'monde_dit'),
  ('ONU', 'format', 3, 'monde_dit'), ('OTAN', 'format', 3, 'monde_dit'),
  ('G7', 'format', 3, 'monde_dit'), ('G20', 'format', 3, 'monde_dit'),
  ('Moyen-Orient', 'format', 3, 'monde_dit'), ('Union européenne', 'format', 2, 'monde_dit'),
  ('Commission européenne', 'format', 2, 'monde_dit'), ('Parlement européen', 'format', 2, 'monde_dit'),
  ('Ukraine', 'format', 2, 'monde_dit'), ('Russie', 'format', 2, 'monde_dit'),
  ('Gaza', 'format', 2, 'monde_dit'), ('Israël', 'format', 2, 'monde_dit'),
  ('Chine', 'format', 2, 'monde_dit'), ('États-Unis', 'format', 2, 'monde_dit'),
  ('Afrique', 'format', 2, 'monde_dit'), ('ambassadeur', 'format', 2, 'monde_dit'),
  ('COP', 'format', 2, 'monde_dit'), ('étranger', 'format', 2, 'monde_dit'),
  ('sommet', 'format', 1, 'monde_dit'), ('guerre', 'format', 1, 'monde_dit'),
  ('traité', 'format', 1, 'monde_dit')
on conflict (mot, categorie) do nothing;
