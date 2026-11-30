-- =============================================================================
--  C'est dit. — Migration 0002
--  Camps (axe gauche -> droite), partis, sources RSS, mots-clés, réglages du flux
--
--  À coller dans Supabase > SQL Editor > Run, APRÈS la migration 0001.
--  Relançable sans casse : chaque insertion ignore ce qui existe déjà.
--
--  Neutralité : aucune couleur ici. Le classement en camps sert UNIQUEMENT à
--  mesurer l'équilibre du baromètre de pluralisme. Tout est modifiable ensuite
--  depuis le module « Baromètre de pluralisme ».
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Camps, du plus à gauche au plus à droite
-- -----------------------------------------------------------------------------

alter table public.camps add column if not exists ordre smallint not null default 0;

insert into public.camps (nom, ordre) values
  ('Extrême gauche',  1),
  ('Gauche',          2),
  ('Écologistes',     3),
  ('Centre',          4),
  ('Droite',          5),
  ('Extrême droite',  6),
  ('Autres',          7)
on conflict (nom) do update set ordre = excluded.ordre;

-- Une dépêche dont on a changé le format à la main ne doit plus être « re-suggérée ».
alter table public.depeches add column if not exists format_manuel boolean not null default false;

-- -----------------------------------------------------------------------------
-- 2. Partis
-- -----------------------------------------------------------------------------

insert into public.acteurs_politiques (nom, type, camp_id)
select p.nom, 'parti'::type_acteur, c.id
from (values
  -- Extrême gauche
  ('Nouveau Parti anticapitaliste – l''Anticapitaliste (NPA)', 'Extrême gauche'),
  ('Nouveau Parti anticapitaliste – Révolutionnaires (NPA-R)', 'Extrême gauche'),
  ('Lutte ouvrière (LO)',                                      'Extrême gauche'),
  ('Parti ouvrier indépendant (POI)',                          'Extrême gauche'),
  -- Gauche
  ('La France insoumise (LFI)',                                'Gauche'),
  ('Parti communiste français (PCF)',                          'Gauche'),
  ('Parti socialiste (PS)',                                    'Gauche'),
  ('Place publique',                                           'Gauche'),
  ('Génération.s',                                             'Gauche'),
  ('Parti radical de gauche (PRG)',                            'Gauche'),
  -- Écologistes
  ('Les Écologistes',                                          'Écologistes'),
  ('Parti animaliste',                                         'Écologistes'),
  ('Génération écologie',                                      'Écologistes'),
  -- Centre
  ('Renaissance',                                              'Centre'),
  ('Mouvement démocrate (MoDem)',                              'Centre'),
  ('Horizons',                                                 'Centre'),
  ('Union des démocrates et indépendants (UDI)',               'Centre'),
  ('Les Centristes',                                           'Centre'),
  -- Droite
  ('Les Républicains (LR)',                                    'Droite'),
  ('Nouvelle Énergie',                                         'Droite'),
  ('Union des droites pour la République (UDR)',               'Droite'),
  ('Centre national des indépendants et paysans (CNIP)',       'Droite'),
  -- Extrême droite
  ('Rassemblement national (RN)',                              'Extrême droite'),
  ('Reconquête',                                               'Extrême droite'),
  -- Autres
  ('Debout la France (DLF)',                                   'Autres'),
  ('Les Patriotes',                                            'Autres'),
  ('Résistons !',                                              'Autres')
) as p (nom, camp)
join public.camps c on c.nom = p.camp
on conflict (nom, type) do nothing;

-- -----------------------------------------------------------------------------
-- 3. Réglages du flux (modifiables par les admins)
-- -----------------------------------------------------------------------------

insert into public.parametres (cle, valeur, description) values
  ('flux_points_chaud',        '15',  'Points ajoutés pour chaque source supplémentaire qui reprend la même info (« sujet chaud »).'),
  ('flux_fraicheur_max',       '20',  'Points maximum donnés à une dépêche toute fraîche.'),
  ('flux_fraicheur_heures',    '48',  'Au bout de combien d''heures le bonus de fraîcheur tombe à zéro.'),
  ('flux_titre_en_plus',       '2',   'Un mot-clé trouvé dans le titre compte ce nombre de fois plus que dans le résumé.'),
  ('flux_seuil_chaud',         '2',   'Nombre de sources à partir duquel une dépêche est marquée « sujet chaud ».'),
  ('flux_fenetre_jours',       '7',   'On ignore les dépêches plus vieilles que ça au moment de les récupérer.'),
  ('flux_purge_jours',         '30',  'Les dépêches non traitées plus vieilles que ça sont supprimées.')
on conflict (cle) do nothing;

-- -----------------------------------------------------------------------------
-- 4. Mots-clés : bonus pour les jeunes, bonus institutionnel, suggestion de format
--    (accents et majuscules sont ignorés à la lecture ; un « s » final est toléré)
-- -----------------------------------------------------------------------------

insert into public.mots_cles (mot, categorie, poids) values
  -- Sujets qui touchent les 16-30 ans : bonus fort
  ('jeune', 'jeunes', 10), ('étudiant', 'jeunes', 10), ('lycéen', 'jeunes', 10),
  ('bac', 'jeunes', 10), ('Parcoursup', 'jeunes', 10), ('logement', 'jeunes', 10),
  ('emploi', 'jeunes', 10), ('apprentissage', 'jeunes', 10), ('alternance', 'jeunes', 10),
  ('climat', 'jeunes', 10), ('réseaux sociaux', 'jeunes', 10), ('TikTok', 'jeunes', 10),
  ('vote', 'jeunes', 10), ('majorité', 'jeunes', 10), ('service civique', 'jeunes', 10),
  ('service national', 'jeunes', 10), ('université', 'jeunes', 8), ('bourse', 'jeunes', 8),
  ('précarité', 'jeunes', 8), ('stage', 'jeunes', 8), ('santé mentale', 'jeunes', 8),
  ('harcèlement', 'jeunes', 8), ('abstention', 'jeunes', 8), ('mineur', 'jeunes', 8),
  ('génération', 'jeunes', 6), ('écologie', 'jeunes', 6),
  -- Vie institutionnelle : bonus
  ('loi', 'institutionnel', 4), ('projet de loi', 'institutionnel', 5),
  ('proposition de loi', 'institutionnel', 5), ('vote', 'institutionnel', 4),
  ('Assemblée', 'institutionnel', 4), ('Sénat', 'institutionnel', 4),
  ('49.3', 'institutionnel', 6), ('réforme', 'institutionnel', 4),
  ('budget', 'institutionnel', 4), ('gouvernement', 'institutionnel', 3),
  ('élection', 'institutionnel', 4), ('sondage', 'institutionnel', 3),
  ('motion de censure', 'institutionnel', 6), ('Conseil constitutionnel', 'institutionnel', 5),
  ('Parlement', 'institutionnel', 3), ('député', 'institutionnel', 3),
  ('sénateur', 'institutionnel', 3), ('référendum', 'institutionnel', 5),
  ('dissolution', 'institutionnel', 5), ('amendement', 'institutionnel', 3),
  ('présidentielle', 'institutionnel', 4), ('municipales', 'institutionnel', 4),
  ('législatives', 'institutionnel', 4), ('européennes', 'institutionnel', 4)
on conflict (mot, categorie) do nothing;

-- Suggestion de format : le format qui récolte le plus de points l'emporte.
insert into public.mots_cles (mot, categorie, poids, format) values
  ('décryptage', 'format', 2, 'cestdit'), ('comprendre', 'format', 1, 'cestdit'),
  ('explique', 'format', 1, 'cestdit'), ('pourquoi', 'format', 1, 'cestdit'),
  ('polémique', 'format', 2, 'contredit'), ('débat', 'format', 2, 'contredit'),
  ('controverse', 'format', 2, 'contredit'), ('divise', 'format', 2, 'contredit'),
  ('opposition', 'format', 1, 'contredit'), ('critique', 'format', 1, 'contredit'),
  ('désaccord', 'format', 2, 'contredit'), ('clash', 'format', 2, 'contredit'),
  ('coulisses', 'format', 3, 'non_dit'), ('confidences', 'format', 2, 'non_dit'),
  ('tractations', 'format', 3, 'non_dit'), ('négociations', 'format', 1, 'non_dit'),
  ('en off', 'format', 2, 'non_dit'), ('révèle', 'format', 1, 'non_dit'),
  ('fake news', 'format', 3, 'oui_dit'), ('intox', 'format', 3, 'oui_dit'),
  ('infox', 'format', 3, 'oui_dit'), ('rumeur', 'format', 2, 'oui_dit'),
  ('désinformation', 'format', 3, 'oui_dit'), ('démenti', 'format', 2, 'oui_dit'),
  ('vrai ou faux', 'format', 3, 'oui_dit'), ('fausse information', 'format', 3, 'oui_dit'),
  ('interdit', 'format', 3, 'interdit'), ('interdiction', 'format', 3, 'interdit'),
  ('autorisé', 'format', 2, 'interdit'), ('illégal', 'format', 3, 'interdit'),
  ('amende', 'format', 2, 'interdit'), ('sanction', 'format', 1, 'interdit'),
  ('décret', 'format', 2, 'interdit'), ('loi', 'format', 1, 'interdit'),
  ('promesse', 'format', 3, 'predit'), ('promis', 'format', 3, 'predit'),
  ('engagement', 'format', 2, 'predit'), ('programme', 'format', 1, 'predit'),
  ('bilan', 'format', 2, 'predit'), ('quinquennat', 'format', 2, 'predit'),
  ('témoignage', 'format', 3, 'cest_toi_qui_ldis'), ('jeune', 'format', 1, 'cest_toi_qui_ldis'),
  ('génération', 'format', 2, 'cest_toi_qui_ldis'), ('étudiant', 'format', 1, 'cest_toi_qui_ldis'),
  ('lycéen', 'format', 1, 'cest_toi_qui_ldis')
on conflict (mot, categorie) do nothing;

-- -----------------------------------------------------------------------------
-- 5. Sources RSS (adresses testées le 30/11/2026)
--    Les 3 dernières sont désactivées : à toi de décider (voir le message du projet).
-- -----------------------------------------------------------------------------

insert into public.sources_flux (nom, url_flux, url_site, note, actif) values
  ('franceinfo — Politique',   'https://www.francetvinfo.fr/politique.rss',                                         'https://www.francetvinfo.fr/politique/', 'Service public', true),
  ('Le Monde — Politique',     'https://www.lemonde.fr/politique/rss_full.xml',                                     'https://www.lemonde.fr/politique/',      null, true),
  ('Libération — Politique',   'https://www.liberation.fr/arc/outboundfeeds/rss-all/category/politique/?outputType=xml', 'https://www.liberation.fr/politique/', null, true),
  ('Le Figaro — Politique',    'https://www.lefigaro.fr/rss/figaro_politique.xml',                                  'https://www.lefigaro.fr/politique',      null, true),
  ('Le Parisien — Politique',  'https://feeds.leparisien.fr/leparisien/rss/politique',                              'https://www.leparisien.fr/politique/',   null, true),
  ('20 Minutes — À la une',    'https://www.20minutes.fr/feeds/rss-une.xml',                                        'https://www.20minutes.fr/',              'Flux général (pas de flux politique public) : le score trie.', true),
  ('Ouest-France — En continu','https://www.ouest-france.fr/rss-en-continu.xml',                                    'https://www.ouest-france.fr/',           'Flux général (pas de flux politique public) : le score trie.', true),
  ('Public Sénat',             'https://www.publicsenat.fr/rss',                                                    'https://www.publicsenat.fr/',            'Chaîne parlementaire', true),
  ('LCP — Assemblée nationale','https://lcp.fr/rss.xml',                                                            'https://lcp.fr/',                        'Chaîne parlementaire', true),
  ('vie-publique.fr — Actualités', 'https://www.vie-publique.fr/actualites-feeds.xml',                              'https://www.vie-publique.fr/',           'Service de l''État (DILA)', true),
  ('vie-publique.fr — Lois',   'https://www.vie-publique.fr/lois-feeds.xml',                                        'https://www.vie-publique.fr/lois',       'Service de l''État (DILA)', true),
  ('Sénat — Communiqués',      'https://www.senat.fr/rss/presse.rss',                                               'https://www.senat.fr/',                  'Institution', true),
  ('Sénat — Textes',           'https://www.senat.fr/rss/textes.rss',                                               'https://www.senat.fr/',                  'Institution', true),
  -- Désactivées par défaut
  ('L''Humanité',              'https://www.humanite.fr/rss/actu.rss',                                              'https://www.humanite.fr/',               'Flux général. Désactivé : à activer si tu veux élargir le spectre.', false),
  ('La Croix',                 'https://www.la-croix.com/RSS',                                                      'https://www.la-croix.com/',              'Flux général. Désactivé : à activer si tu veux élargir le spectre.', false),
  ('L''Express — À la une',    'https://www.lexpress.fr/arc/outboundfeeds/rss/alaune.xml',                          'https://www.lexpress.fr/',               'Flux général. Désactivé : à activer si tu veux élargir le spectre.', false)
on conflict (url_flux) do nothing;
