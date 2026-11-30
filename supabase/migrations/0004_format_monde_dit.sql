-- =============================================================================
--  C'est dit. — Migration 0004 : nouveau format « monde-dit. » (l'actu internationale)
--  À coller dans Supabase > SQL Editor > Run. PUIS lance 0005 (dans une 2e exécution).
--  Relançable sans casse.
-- =============================================================================

alter type public.format_dit add value if not exists 'monde_dit';
