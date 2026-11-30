# C'est dit. — back-office

- **Source de vérité visuelle : `CHARTE-GRAPHIQUE.md`.** La relire avant de créer ou modifier un écran. En cas de doute : l'option la plus sobre, et demander.
- Cahier des charges complet : `docs/BRIEF.md`.
- Logos et stickers : uniquement les SVG de `public/brand/`, jamais redessinés (composant `components/Marque.tsx`).
- Couleurs : palette fermée dans `app/globals.css` (`bg-encre`, `text-papier`, `bg-bleu-direct`…). Pas de couleur Tailwind par défaut, pas de dégradé, pas d'emoji.
- Textes d'interface : tutoiement, phrases courtes, didascalies (`components/Didascalie.tsx`) pour les états vides.
- Base de données : `supabase/migrations/`. RLS activée partout. La clé `service_role` reste côté serveur (`lib/supabase/admin.ts`).
- Les variables `NEXT_PUBLIC_*` sont figées au build : relancer `next build` après les avoir changées.
- Tout est gratuit : n'ajouter aucun service payant.
