# Projet : « C'est dit. » — Back-office interne

## Contexte
« C'est dit. » est un média d'information politique pour les 16-30 ans, pluraliste et indépendant, natif des réseaux (Instagram, TikTok, YouTube). Trois piliers : compréhension, expression, confiance. Fil éditorial en trois temps : « Ils l'ont dit » (la parole politique, exacte et sourcée) / « On t'explique » (on traduit) / « C'est dit. » (le dernier mot revient aux jeunes). Signature : « Le dernier mot, c'est toi. »

Je veux un site de gestion interne, privé, réservé à l'équipe (2 à 5 personnes au début), pour piloter toute la production du média.

**Contrainte absolue : 100 % gratuit.** Aucun service payant, aucune API payante, uniquement des offres gratuites.

## Stack
- Next.js (App Router) + TypeScript + Tailwind
- Supabase (offre gratuite) : base de données Postgres + authentification
- Déploiement sur Vercel (offre Hobby gratuite)
- Rafraîchissement automatique du flux via GitHub Actions (cron gratuit, toutes les 30 min) qui appelle une route API protégée par un secret. (Sur l'offre gratuite de Vercel, les tâches planifiées sont limitées à une fois par jour, d'où GitHub Actions.)

---

## 1. Authentification (priorité n°1)
- Écran de connexion au lancement du site : email + mot de passe, conforme à la section 4 (identité visuelle).
- Aucune page accessible sans être connecté : middleware Next.js qui redirige vers /login. Les routes API sont aussi protégées.
- **Pas d'inscription publique.** Les comptes sont créés uniquement par un admin (invitation par email via Supabase).
- Rôles : `admin` (gère l'équipe et les paramètres), `membre` (tout le reste).
- Mot de passe oublié par email, déconnexion, session persistante.
- Row Level Security activée sur toutes les tables Supabase : seuls les utilisateurs authentifiés lisent/écrivent.
- Les clés secrètes restent côté serveur, jamais exposées au client.

---

## 2. Flux d'actualité (dépêches)
Objectif : faire remonter automatiquement les dépêches politiques intéressantes, gratuitement.

**Sources** : uniquement des flux RSS gratuits et publics. Trouve et vérifie les URLs RSS actuelles et fonctionnelles de :
- Rubriques politique de franceinfo, Le Monde, Libération, Le Figaro, 20 Minutes, Ouest-France, Le Parisien
- Public Sénat, LCP
- vie-publique.fr (actualités et lois)
- Les flux de l'Assemblée nationale et du Sénat s'ils existent

Les sources doivent couvrir un spectre politique équilibré. Elles sont stockées en base et modifiables depuis l'interface (ajouter / désactiver une source).

**Récupération** : route API `/api/flux/refresh` (protégée par un secret) qui lit les flux avec `rss-parser`, ignore les doublons (même URL ou titre très proche) et enregistre : titre, résumé, lien, source, date, image si dispo. Bouton « Actualiser » dans l'interface pour lancer à la main.

**Faire remonter l'intéressant (sans IA payante)** : score de pertinence calculé par règles :
- mots-clés liés aux jeunes (jeunes, étudiants, bac, Parcoursup, logement, emploi, apprentissage, climat, réseaux sociaux, vote, majorité, service civique…) → bonus fort
- mots-clés institutionnels (loi, vote, Assemblée, Sénat, 49.3, réforme, budget, gouvernement, élection, sondage…) → bonus
- même info reprise par plusieurs sources → bonus « sujet chaud »
- fraîcheur → bonus décroissant avec le temps

Les mots-clés et leurs poids sont éditables dans une page Paramètres.

**Suggestion de format** : chaque dépêche reçoit un format « -dit » suggéré selon des mots-clés, modifiable à la main :
- `c'est dit.` (décryptage), `contredit.` (débat), `non-dit.` (coulisses), `ouï-dit.` (vrai ou faux), `interdit.` (la loi), `prédit.` (promesses), `c'est toi qui l'dis.` (parole aux jeunes)

**Interface** : liste triée par score (ou par date), filtres par source / format / période, recherche texte. Sur chaque dépêche : « Transformer en sujet » (crée un sujet pré-rempli avec le lien en source), « Ignorer », « À garder en veille ». Purge automatique des dépêches non traitées de plus de 30 jours.

---

## 3. Modules
Navigation latérale avec ces sections :

1. **Tableau de bord** : dépêches les plus chaudes du jour, publications prévues cette semaine, contenus bloqués dans le pipeline, prochaines dates de l'agenda politique.
2. **Flux d'actualité** (voir section 2).
3. **Banque de sujets** : idées avec titre, angle, format « -dit », concept graphique (A « La Tribune » / B « Le Point » / C « Le Compte rendu »), priorité, statut, sources.
4. **Pipeline de production** : vue kanban, colonnes Idée → Recherche → Script → Visuel / Montage → Relecture → Validé → Publié. Chaque carte a un responsable et une date.
5. **Calendrier éditorial** : vue semaine / mois des publications par plateforme (Instagram, TikTok, YouTube), avec le format et le concept graphique affichés. Alerte si plus de deux couvertures du même concept d'affilée (règle de la charte).
6. **Scripts** : éditeur de texte structuré en trois blocs fixes : « Ils l'ont dit » / « On t'explique » / « C'est dit. ».
7. **Sources & fact-checking** : chaque contenu doit avoir au moins une source attachée et une case « Vérifié par [membre] » cochée pour pouvoir passer en « Validé ». Rappel dans l'interface : une citation entre guillemets doit être mot pour mot, avec nom, fonction, date et source.
8. **Baromètre de pluralisme** : on tague les partis et personnalités cités dans chaque contenu publié ; graphique de répartition sur le dernier mois avec alerte si un camp est sur- ou sous-représenté.
9. **Registre des corrections** : erreur, date, contenu concerné, correction apportée.
10. **Agenda politique** : votes, débats, élections, échéances clés (saisie manuelle + dates importées si une source gratuite existe).
11. **Tracker de promesses** : promesse, auteur, date, statut (tenue / en cours / abandonnée / non tenue), sources — sert au format « prédit. ».
12. **Voix des jeunes** : témoignages et réponses de micros-trottoirs, avec prénom, âge, ville, et case obligatoire « autorisation de publication obtenue ».
13. **Questions de l'audience** : questions reçues en commentaires / DM, bouton « Transformer en sujet ».
14. **Stats** : saisie manuelle hebdo (vues, abonnés, engagement par plateforme et par format) + graphiques d'évolution.
15. **Contacts** : élus, experts, journalistes, partenaires, avec tags et notes.
16. **Ressources de marque** : liens vers la charte et les modèles, téléchargement des logos et stickers depuis `/public/brand/`.
17. **Équipe** (admin seulement) : inviter / retirer un membre, attribuer les rôles.

---

## 4. Identité visuelle — respect strict de la charte « C'est dit. »

**La référence complète est `CHARTE-GRAPHIQUE.md` (à la racine du projet) et les variables sont dans `styles/tokens.css`. Lis-les avant tout écran. Ce qui suit en est le résumé ; en cas de différence, `CHARTE-GRAPHIQUE.md` fait foi.**

L'interface applique la charte graphique officielle du média. Aucune couleur, police ou forme de logo en dehors de ce qui suit. En cas de doute, choisis l'option la plus sobre et demande-moi.

### Fichiers du logo
Les SVG officiels sont déjà dans `/public/brand/`. **Ne redessine jamais le logo, ne le recrée pas en CSS ou en SVG fait main** : utilise uniquement ces fichiers.
- `cestdit-logo-encre.svg`, `cestdit-logo-papier.svg`, `cestdit-logo-couleur.svg` (logo principal : la Tribune, un pupitre avec micro et « c'est dit. » sur la face)
- `cestdit-horizontal-encre.svg`, `cestdit-horizontal-papier.svg` (icône + nom)
- `cestdit-nom-encre.svg`, `cestdit-nom-papier.svg` (nom seul)
- `cestdit-icone-encre.svg`, `cestdit-icone-papier.svg`, `cestdit-icone-couleur.svg` (la Tribune sans texte, point final en bas à droite)
- `cestdit-avatar-jaune.svg` (avatar officiel)
- Stickers de formats : `format-cestdit.svg`, `format-contredit.svg`, `format-non-dit.svg`, `format-oui-dit.svg`, `format-interdit.svg`, `format-predit.svg`, `format-cest-toi-qui-ldis.svg`

Si un fichier manque, laisse un emplacement vide et signale-le-moi, ne le remplace pas par une imitation.

### Usage du logo dans l'interface
- **Écran de connexion** : fond `bleu-direct`, logo principal `cestdit-logo-papier.svg` en grand au centre, sous lui le formulaire dans une carte `papier`. Signature en dessous : « Le dernier mot, c'est toi. »
- **Barre latérale** : logo horizontal en haut (`encre` sur fond `papier`, `papier` sur fond `encre`).
- **Favicon et onglet** : `cestdit-icone-couleur.svg` (sous 48 px, jamais le logo avec texte).
- **Avatar du compte média** : `cestdit-avatar-jaune.svg`.
- Logo `encre` sur fonds clairs, logo `papier` sur `encre` et `bleu-direct`. Le logo `couleur` uniquement sur `encre`, `bleu-direct` ou `rose-bulle`, et en grand.
- Zone de protection : espace vide autour du logo égal à la hauteur du micro (logo horizontal : hauteur du « c »).
- Tailles minimales : logo principal 64 px, logo horizontal 24 px de haut, icône 16 px.
- Interdits : déformer, ajouter contour ou ombre, faire pivoter, changer les couleurs, poser sur une image chargée.

### Couleurs (tokens à déclarer en variables CSS / thème Tailwind, avec ces noms exacts)
- `encre` #14121A — texte principal, fond sombre
- `papier` #F5F1E8 — fond principal de l'interface
- `bleu-direct` #2D4BFF — couleur d'action principale (boutons primaires, liens), texte dessus en `papier` uniquement
- `rose-bulle` #FF7AB6 — texte dessus en `encre`
- `jaune-signal` #FFD23F — surligneur, mise en avant d'un chiffre, texte dessus en `encre`
- `vert-menthe` #3DDC97 — statut positif (« publié », « tenue », « vrai »), texte dessus en `encre`
- `orange-tampon` #FF5A1F — alertes, statut négatif (« faux », « abandonnée »), texte dessus en `encre`
- `encre-douce` #3A3644 — éléments inactifs sur fond encre, **jamais du texte**
- `gris-note` #BDB8AE — texte secondaire **uniquement sur fond encre**, jamais sur papier
- `trait-papier` #DAD3C4 — séparateurs et bordures sur papier, **jamais du texte**

Règles de contraste et d'association :
- Sur `papier` : texte `encre`. Sur `encre` et `bleu-direct` : texte `papier`. Sur rose, jaune, menthe et orange : texte `encre`.
- **Jamais `bleu-direct`, `papier` et `orange-tampon` côte à côte** (effet drapeau). Concrètement : pas de message d'erreur orange sur l'écran de connexion bleu (utilise une pastille `rose-bulle` avec texte `encre`), pas de bouton bleu collé à un badge orange.
- Aucun dégradé, aucune couleur en dehors de la palette.

### Neutralité politique (non négociable)
- Aucune couleur n'est associée à un parti, un camp ou une personnalité, nulle part dans l'interface.
- Dans le baromètre de pluralisme et tout graphique : les couleurs tournent dans la palette, attribuées par ordre d'affichage, jamais par parti. La légende porte les noms.
- Hémicycle : sièges colorés siège par siège ou en anneaux depuis le centre, jamais en blocs gauche/droite (sauf vrai résultat de vote par groupe, avec légende).
- Photos de personnalités : toutes traitées de la même façon, dans un cercle avec anneau de couleur, jamais déformées ni détourées.

### Typographie
- **Titan One** (voix de la marque) : titres de pages, noms de sections, étiquettes de formats, chiffres clés du tableau de bord. Jamais plus de cinq lignes d'affilée, jamais pour du texte courant.
- **Inter** (information) : tout le reste. Graisses utilisées : 500, 600, 700, 800 (+ 500 italique pour les didascalies).
- Les deux via Google Fonts (`next/font/google`).
- Capitales réservées au style « bandeau » : Inter 800, espacement 3 px (ex. en-têtes de colonnes du kanban, petits labels).
- Échelle pour l'interface : titre de page 40 px, titre de section 28 px, titre de carte 20 px (Titan One) ; texte 15 px, secondaire 13 px, bandeau 11 px (Inter).
- Sources affichées en style « source » (Inter 600, petit, en bas des cartes).

### Formats « -dit » dans l'interface
- Chaque format est affiché avec **son sticker SVG officiel**, pas un badge recréé : `c'est dit.` (bleu), `contredit.` (rose), `non-dit.` (encre), `ouï-dit.` (menthe), `interdit.` (orange), `prédit.` (jaune), `c'est toi qui l'dis.` (papier).
- Un seul sticker par élément. Ne pose jamais un sticker sur un fond de sa propre couleur.
- Les stickers, post-it et étiquettes sont légèrement inclinés, en alternant -2° et 2°. Les blocs d'information (cartes, tableaux, formulaires) restent droits.

### Les trois concepts graphiques, appliqués aux écrans
- **A · La Tribune** (qui parle) : citations et « Voix des jeunes » affichées comme posées sur un pupitre, carton nominatif à côté (rayon 20 px).
- **B · Le Point** (on compte) : stats, baromètre, tableau de bord. Le point est l'unité visuelle : chiffre clé dans un grand point `jaune-signal`, progressions en arcs de points.
- **C · Le Compte rendu** (on décode) : scripts, sources, fact-checking. Bandeau en capitales sur double règle, surligneur `jaune-signal` (incliné -3°), post-it « Traduction : » `rose-bulle`, tampons de verdict `orange-tampon` / `vert-menthe` (inclinés -8°, rayon 28 px). Ne jamais reproduire l'en-tête officiel de l'Assemblée nationale.

### Formes
- Rayons : 999 px (pastilles, boutons, points), 40 px (bulles), 28 px (tampons), 20 px (cartes).
- Pictos : au trait, épaisseur 2,4 sur grille de 24, bouts et angles arrondis, dans la couleur du texte (Lucide avec `strokeWidth={2.4}` convient). **Aucun emoji** dans l'interface.

### Ton de l'interface
- Tutoiement partout : « Ajoute un sujet », « On t'explique », « À toi de jouer ».
- Phrases courtes. Tout terme technique est suivi de sa traduction simple.
- Les états vides et messages de confirmation utilisent les didascalies du compte rendu, en Inter italique : « (Silence dans l'hémicycle.) » quand une liste est vide, « (Applaudissements sur tous les bancs.) » après une publication, « (Brouhaha.) » sur une erreur. Le tampon « Inscrit au compte rendu » confirme un enregistrement.
- Jamais de qualificatif sur un camp politique dans les textes de l'interface.

### Mouvement
- Animation signature du « point final » qui tombe comme un tampon avec un petit rebond : à la validation d'un contenu, à la connexion et au passage en « Publié ». Discrète et rapide, respecte `prefers-reduced-motion`.

### Avant de livrer chaque écran
Vérifie : bon fichier de logo selon le fond, zone de protection respectée, aucun texte `papier` sur rose/jaune/menthe/orange, pas de trio bleu-papier-orange, aucune couleur liée à un parti, pas d'emoji, Titan One limité aux titres.

---

## 5. Méthode de travail
1. Commence par lire `CHARTE-GRAPHIQUE.md`, importer `styles/tokens.css` et créer les composants de base (section 11 de la charte). Puis l'authentification + l'écran de connexion + la structure de navigation + le schéma Supabase complet (fichier SQL de migration avec les politiques RLS).
2. Ensuite le flux d'actualité, puis la banque de sujets et le pipeline.
3. Puis les autres modules, un par un.
4. Fournis un README en français avec : création du projet Supabase, variables d'environnement, création du premier compte admin, déploiement Vercel, configuration du cron GitHub Actions.

Explique-moi chaque étape simplement et demande-moi avant tout choix important.
