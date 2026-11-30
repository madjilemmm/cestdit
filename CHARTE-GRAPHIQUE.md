# Charte graphique « C'est dit. » — référence pour le back-office

Ce fichier est la **source de vérité visuelle** du projet. Toute décision de design (couleur, police, logo, forme, texte d'interface) doit s'y conformer. Relis-le avant de créer ou modifier un écran. Si une situation n'est pas couverte, choisis l'option la plus sobre et demande-moi.

Fichiers associés :
- `public/brand/` : les SVG officiels (logos, icônes, avatars, stickers). **Ne jamais les redessiner ni les imiter.**
- `styles/tokens.css` : toutes les variables CSS de la charte, à importer dans `app/globals.css`.

---

## 1. La marque en bref

« C'est dit. » est un média de vulgarisation politique pour les 16-30 ans. Pluraliste et indépendant. Fil en trois temps :
- **Ils l'ont dit** : la parole politique, exacte et sourcée
- **On t'explique** : on traduit
- **C'est dit.** : le dernier mot revient aux jeunes

Signature : **« Le dernier mot, c'est toi. »**

La marque est à la fois **crédible** (sources, citations exactes), **insolente** (ton, annotations, stickers) et **chaleureuse** (couleurs pop, visages des jeunes). L'interface doit dégager les trois : sérieuse dans l'information, vivante dans les détails.

---

## 2. Le logo

**La Tribune** : un pupitre, son micro, et le nom « c'est dit. » sur la face. Le **point final** de « dit. » est la signature de toute l'identité.

### Fichiers (dans `public/brand/`)
| Fichier | Quoi | Où l'utiliser |
| --- | --- | --- |
| `cestdit-logo-encre.svg` | Logo principal, encre | Sur `papier` et fonds clairs |
| `cestdit-logo-papier.svg` | Logo principal, papier | Sur `encre` et `bleu-direct` |
| `cestdit-logo-couleur.svg` | Pupitre papier, lettres rose et jaune | Seulement sur `encre`, `bleu-direct`, `rose-bulle`, et en grand |
| `cestdit-horizontal-encre.svg` | Icône + nom en ligne | En-têtes, barre latérale, tout espace en longueur, sur fond clair |
| `cestdit-horizontal-papier.svg` | Icône + nom en ligne | Idem, sur fond sombre ou bleu |
| `cestdit-nom-encre.svg` / `cestdit-nom-papier.svg` | Nom seul | Quand l'icône est déjà visible ailleurs sur le même écran |
| `cestdit-icone-encre.svg` / `-papier.svg` / `-couleur.svg` | La Tribune sans texte, point final en bas à droite | Sous 48 px : favicon, onglet, filigrane, petits boutons |
| `cestdit-avatar-jaune.svg` | Avatar officiel (fond jaune, pupitre encre, lettres jaunes) | Photo de profil du média, compte « C'est dit. » dans l'app |
| `cestdit-avatar-bleu.svg`, `-rose.svg`, `-menthe.svg` | Avatars d'opérations spéciales | Ponctuellement uniquement, jamais par défaut |

### Règles
- **Zone de protection** : autour du logo, un espace vide égal à la hauteur du micro. Autour du logo horizontal, un espace égal à la hauteur du « c ».
- **Tailles minimales** : logo principal 64 px, logo horizontal 24 px de haut, icône 16 px.
- Sous 48 px, le texte ne se lit plus : **icône seule**.
- Les avatars sont des carrés pleins ; on peut les afficher recadrés en rond, le logo reste entier.
- **Interdits** : déformer, étirer, ajouter un contour ou une ombre, faire pivoter, changer les couleurs, poser sur une photo chargée sans aplat, recréer le logo en code.

### Dans le back-office
- **Écran de connexion** : fond `bleu-direct`, `cestdit-logo-papier.svg` en grand au centre (≈ 160-200 px), formulaire dans une carte `papier` en dessous, signature « Le dernier mot, c'est toi. » en Inter.
- **Barre latérale** : `cestdit-horizontal-encre.svg` sur fond `papier` (ou `-papier.svg` si la barre est `encre`), 28-32 px de haut.
- **Favicon** : `cestdit-icone-couleur.svg`.
- **Barre latérale repliée / mobile** : icône seule.

---

## 3. Les couleurs

Sept couleurs de marque + trois neutres utilitaires. Rien d'autre. **Aucun dégradé.**

| Token | Hex | Rôle | Texte posé dessus |
| --- | --- | --- | --- |
| `encre` | `#14121A` | Texte principal, fond sombre, barre latérale sombre | `papier` |
| `papier` | `#F5F1E8` | **Fond principal** de l'interface | `encre` |
| `bleu-direct` | `#2D4BFF` | Action principale : boutons primaires, liens, écran de connexion | `papier` uniquement |
| `rose-bulle` | `#FF7AB6` | Post-it « Traduction », bulles, accents, messages d'erreur doux | `encre` |
| `jaune-signal` | `#FFD23F` | Surligneur, chiffre clé dans un point, éléments à remarquer | `encre` |
| `vert-menthe` | `#3DDC97` | Positif : « Publié », « tenue », « vrai », succès | `encre` |
| `orange-tampon` | `#FF5A1F` | Tampons et alertes : « faux », « abandonnée », « bloqué » | `encre` |
| `encre-douce` | `#3A3644` | Éléments inactifs sur fond `encre` (points, sièges éteints) | **jamais de texte** |
| `gris-note` | `#BDB8AE` | Texte secondaire **sur fond `encre` uniquement** | — |
| `trait-papier` | `#DAD3C4` | Bordures, séparateurs, lignes grisées sur `papier` | **jamais de texte** |

### Contrastes (obligatoires)
- Sur `papier` → texte `encre` (16,5:1).
- Sur `encre` → texte `papier`. Texte secondaire en `gris-note` (9,4:1).
- Sur `bleu-direct` → texte `papier` (5,2:1). `encre` sur bleu seulement pour un titre de 24 px et plus.
- Sur `rose-bulle`, `jaune-signal`, `vert-menthe`, `orange-tampon` → texte `encre`. **Jamais de texte `papier` sur ces quatre couleurs.**
- Texte secondaire sur `papier` : `encre` avec opacité 70 %, **pas** `gris-note`.

### Le trio interdit
**Jamais `bleu-direct`, `papier` et `orange-tampon` côte à côte** dans un même bloc visuel (effet drapeau tricolore).
Conséquences concrètes dans l'interface :
- Pas d'erreur en orange sur l'écran de connexion bleu → utiliser une pastille `rose-bulle` + texte `encre`.
- Pas de badge orange collé à un bouton bleu sur fond papier.
- Les alertes orange vivent dans des zones sans bleu (ou sur fond `encre`).

### Neutralité politique (non négociable)
Toutes les couleurs des partis existent dans la palette : **aucune ne représente un parti, un camp ou une personnalité**.
- Dans les graphiques (baromètre de pluralisme, stats, sondages) : couleurs attribuées **par ordre d'affichage**, en tournant dans la palette, jamais par affinité partisane. La légende porte les noms.
- Hémicycle : sièges colorés **siège par siège** ou en **anneaux depuis le centre**. Jamais en blocs gauche/droite, sauf vrai résultat de vote par groupe, avec légende.
- Personnalités : toutes traitées pareil (même taille de photo, même cadre, même style).
- Fais tourner les couleurs d'accent : aucune ne domine l'interface hors `papier`, `encre` et `bleu-direct` (action).

---

## 4. La typographie

Deux familles, deux voix :
- **Titan One** = la voix de la marque (titres, chiffres clés, stickers, annotations)
- **Inter** = l'information (texte, formulaires, tableaux, sources)

Chargement : `next/font/google` (Titan One 400 ; Inter 500, 600, 700, 800, et 500 italique).

### Règles
- Titan One : **jamais plus de cinq lignes d'affilée**, jamais pour du texte courant, jamais en dessous de 16 px.
- Capitales **réservées au style `bandeau`** (Inter 800, espacement 3 px). Pas de titres en majuscules.
- Guillemets français « » avec espaces insécables pour toute citation.

### Échelle pour l'interface
(La charte d'origine est pensée pour des posts 1080 px ; voici l'adaptation écran.)

| Style | Police | Taille / interligne | Graisse | Usage dans l'app |
| --- | --- | --- | --- | --- |
| `titre-page` | Titan One | 40 / 1.05 | 400 | Titre de chaque page |
| `titre-section` | Titan One | 28 / 1.1 | 400 | Sections, titres de modales |
| `titre-carte` | Titan One | 20 / 1.15 | 400 | Titres de cartes, colonnes du calendrier |
| `chiffre-cle` | Titan One | 48 / 1 | 400 | Chiffres du tableau de bord (dans un point) |
| `citation` | Titan One | 22 / 1.2 | 400 | Citations dans « Voix des jeunes », scripts |
| `sticker` | Titan One | 15 / 1.1 | 400 | Post-it, annotations |
| `texte-fort` | Inter | 16 / 1.35 | 800 | Phrase qui accompagne un chiffre |
| `corps` | Inter | 15 / 1.5 | 500 | Texte courant, formulaires |
| `corps-fort` | Inter | 15 / 1.5 | 600 | Libellés, éléments de navigation |
| `compte-rendu` | Inter | 15 / 1.7 | 500 | Texte de document officiel cité, à surligner |
| `didascalie` | Inter italique | 14 / 1.4 | 500 | États vides, confirmations « (Brouhaha.) » |
| `secondaire` | Inter | 13 / 1.4 | 500 | Métadonnées, dates |
| `source` | Inter | 12 / 1.4 | 600 | « Source : … », toujours en bas des cartes |
| `bandeau` | Inter | 11 / 1.2 | 800, capitales, espacement 3 px | En-têtes de colonnes, petits labels, bandeau du compte rendu |

---

## 5. Les formats « -dit » et leurs stickers

Chaque format a **son sticker officiel** (mini-tribune + nom du format dans une pastille). Dans l'app, on affiche le **SVG**, on ne recrée pas un badge.

| Format | Fichier | Couleur | Sens |
| --- | --- | --- | --- |
| `c'est dit.` | `format-cestdit.svg` | bleu | Le décryptage |
| `contredit.` | `format-contredit.svg` | rose | Le débat, deux avis |
| `non-dit.` | `format-non-dit.svg` | encre | Les coulisses |
| `ouï-dit.` | `format-oui-dit.svg` | menthe | Le vrai ou faux |
| `interdit.` | `format-interdit.svg` | orange | Ce que la loi permet ou non |
| `prédit.` | `format-predit.svg` | jaune | Le suivi des promesses |
| `c'est toi qui l'dis.` | `format-cest-toi-qui-ldis.svg` | papier | Le micro tendu aux 16-30 ans |
| `monde-dit.` | `format-monde-dit.svg` | papier, contour bleu-direct | L'actu internationale (ajouté par l'équipe) |

- **Un seul sticker par élément** (carte, ligne, sujet).
- **Jamais un sticker sur un fond de sa propre couleur** (ex. pas `prédit.` sur une carte jaune).
- Les stickers sont légèrement **inclinés** : alterner `-2deg` et `2deg` d'un élément à l'autre.
- Dans les menus déroulants et filtres où le SVG serait trop petit (< 20 px de haut) : pastille Inter 600 13 px aux couleurs du format, droite, rayon 999 px.

---

## 6. Les trois concepts graphiques, traduits en interface

Le logo est toujours la Tribune. Les écrans, eux, puisent dans trois concepts selon ce qu'ils montrent.

### A · La Tribune — *qui parle*
Pour : citations, « Voix des jeunes », débats (`contredit.`), questions de l'audience.
- La citation est posée sur la **face d'un pupitre** (bloc à base plus étroite que le haut, ou carte avec un petit pied).
- Pupitre `encre` (texte `papier`) pour une parole politique, pupitre **de couleur** (rose, menthe, jaune) pour la parole d'un·e jeune.
- **Carton nominatif** à côté : nom, fonction ou âge + ville, rayon 20 px, fond `encre`, texte `papier`.

### B · Le Point — *on compte*
Pour : tableau de bord, stats, baromètre de pluralisme, tracker de promesses, sondages.
- Le **point final devient l'unité** : un point = un siège = une voix = un contenu.
- Chiffre clé dans un **grand cercle `jaune-signal`** (texte `encre`, Titan One).
- Progressions (étapes du pipeline, objectifs) en **arc ou rangée de points** : point plein = fait, point vide (contour) = à faire.
- Fond `encre` possible pour les blocs de chiffres, avec points inactifs en `encre-douce`.

### C · Le Compte rendu — *on décode*
Pour : scripts, sources & fact-checking, registre des corrections, agenda politique, flux de dépêches.
- **Bandeau** en capitales (style `bandeau`) posé sur une **double règle** (deux traits `encre` de 1 px espacés de 3 px).
- **Surligneur** `jaune-signal` derrière les passages importants (légèrement incliné `-3deg` sur un chiffre mis en avant).
- **Post-it « Traduction : »** `rose-bulle`, texte `encre` en style `sticker`, incliné ±2°.
- **Tampons de verdict** : rectangle à coins arrondis 28 px, bordure épaisse, incliné `-8deg`, Titan One — `vert-menthe` pour « Vrai » / « Tenue » / « Vérifié », `orange-tampon` pour « Faux » / « Abandonnée ».
- Lignes de texte coupé (« […] ») en barres `trait-papier`.
- Clin d'œil assumé : le bandeau peut dire « COMPTE RENDU (PAS TRÈS) INTÉGRAL ». **Ne jamais reproduire l'en-tête officiel de l'Assemblée nationale** (ni logo, ni Marianne).

---

## 7. Formes, espacements, inclinaisons

### Rayons
| Token | Valeur | Usage |
| --- | --- | --- |
| `rayon-pastille` | 999px | Boutons, stickers, pastilles, points, avatars |
| `rayon-bulle` | 40px | Bulles d'argument (Contredit), grands panneaux |
| `rayon-tampon` | 28px | Tampons de verdict |
| `rayon-carte` | 20px | Cartes, carton nominatif, modales |

Les champs de formulaire : rayon 14 px. Pas d'angles vifs à 0 px sauf la double règle.

### Inclinaisons
| Token | Valeur | Usage |
| --- | --- | --- |
| `rotation-sticker` | -2deg (alterner avec 2deg) | Stickers, étiquettes, post-it |
| `rotation-surligneur` | -3deg | Chiffre surligné en jaune |
| `rotation-tampon` | -8deg | Tampons de verdict |

**Les blocs d'information restent droits** : cartes, tableaux, formulaires, boutons, navigation. Seuls les éléments « posés comme des autocollants » s'inclinent.

### Espacements (interface)
Échelle de 4 px : 4, 8, 12, 16, 24, 32, 48, 64. Marges de page : 32 px sur ordinateur, 16 px sur mobile. Cartes : padding 20-24 px.

### Ombres
Pas d'ombres floues. Si un relief est nécessaire (carte déplaçable du kanban, sticker), ombre portée **nette** : `3px 3px 0 var(--encre)`, comme un autocollant découpé.

---

## 8. Pictos, photos, visages

- **Pictos** : au trait, épaisseur 2,4 sur une grille de 24, bouts et angles arrondis, dans la couleur du texte. → Lucide React avec `strokeWidth={2.4}`. Les seuls pleins autorisés : le point, le pupitre, le micro.
- **Aucun emoji** dans l'interface.
- **Visages** : toujours dans un **point** (cercle) avec un **anneau de couleur** de 3-4 px en interface (12-16 px en post). Couleur de l'anneau qui tourne, jamais liée à un parti.
- Jamais déformer, détourer pour se moquer, ni monter une photo de façon à ridiculiser.
- Jeunes : photo nette, nom, âge et ville en carton `encre`.

---

## 9. Le ton de l'interface

- **Tutoiement** partout : « Ajoute un sujet », « On t'explique », « Ton fil est à jour ».
- Phrases courtes. Tout terme technique suivi de sa traduction simple (« RLS — qui a le droit de voir quoi »).
- Jamais de qualificatif sur un camp politique (« les extrêmes », « les irresponsables »).
- Citations : mot pour mot entre « », avec nom, fonction, date et source. Sans la phrase exacte, pas de guillemets.

### Didascalies (gimmick de la marque)
En style `didascalie` (Inter italique), entre parenthèses, comme dans le compte rendu de séance :
| Situation | Texte |
| --- | --- |
| Liste vide | (Silence dans l'hémicycle.) |
| Aucune dépêche nouvelle | (L'hémicycle est désert.) |
| Contenu publié | (Applaudissements sur tous les bancs.) |
| Erreur | (Brouhaha.) |
| Chargement | (Murmures.) |
| Désaccord / conflit d'édition | (Exclamations sur de nombreux bancs.) |
| Enregistrement réussi | Tampon « Inscrit au compte rendu » |

---

## 10. Mouvement

Animation signature : **le point final tombe comme un tampon**, avec un petit rebond.
- À la connexion réussie, à la validation d'un contenu, au passage en « Publié ».
- Le pupitre peut monter du bas sur l'écran de connexion, le texte apparaître par lignes.
- Courtes (200-400 ms), discrètes, et désactivées si `prefers-reduced-motion`.

---

## 11. Composants de base (à créer en premier)

- **Bouton primaire** : fond `bleu-direct`, texte `papier` Inter 700 15 px, rayon 999 px, hauteur 44 px.
- **Bouton secondaire** : fond transparent, bordure 2 px `encre`, texte `encre`.
- **Bouton danger** : fond `encre`, texte `papier` ; confirmation par tampon `orange-tampon` dans la modale (jamais à côté d'un bouton bleu).
- **Champ** : fond blanc cassé `papier`, bordure 2 px `trait-papier`, focus bordure `encre` + anneau `jaune-signal` 3 px. Libellé Inter 600 13 px.
- **Carte** : fond `papier` (ou blanc pur #FFFFFF sur fond papier pour détacher), bordure 2 px `encre`, rayon 20 px, pas d'ombre floue.
- **Pastille de statut** : rayon 999 px, Inter 600 12 px. Idée → `papier` bordée, Recherche → `rose-bulle`, Script → `jaune-signal`, Visuel/Montage → `rose-bulle`, Relecture → `jaune-signal`, Validé → `encre` texte `papier`, Publié → `vert-menthe`, Bloqué → `orange-tampon`.
- **Barre latérale** : fond `encre`, texte `papier`, élément actif marqué d'un **point `jaune-signal`** à gauche (le point final), logo horizontal papier en haut.
- **Point de chiffre** : cercle `jaune-signal`, chiffre Titan One `encre`, libellé `texte-fort` dessous.

---

## 12. Checklist avant de livrer un écran

- [ ] Logo : bon fichier selon le fond, jamais recréé, zone de protection et taille minimale respectées
- [ ] Favicon = icône couleur
- [ ] Uniquement les couleurs de la palette, aucun dégradé
- [ ] Aucun texte `papier` sur rose, jaune, menthe ou orange
- [ ] Pas de trio bleu-direct + papier + orange-tampon côte à côte
- [ ] Aucune couleur associée à un parti ou une personnalité
- [ ] Titan One limité aux titres, chiffres et stickers, ≤ 5 lignes
- [ ] Capitales uniquement en style bandeau
- [ ] Stickers de formats = SVG officiels, un seul par élément, inclinés, jamais sur leur propre couleur
- [ ] Pictos au trait 2,4, aucun emoji
- [ ] Tutoiement, phrases courtes, didascalies pour les états vides
- [ ] Animations respectent `prefers-reduced-motion`
- [ ] Lisible sur mobile
