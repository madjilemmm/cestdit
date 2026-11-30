# C'est dit. — back-office

Site interne, privé, pour piloter la production du média. Gratuit de bout en bout :
Next.js + Supabase (offre gratuite) + Vercel (offre Hobby) + GitHub Actions.

> **Où en est le projet ?** Tous les modules sont là : connexion, équipe, flux d'actualité, sujets, pipeline,
> calendrier, scripts, sources & fact-checking, baromètre de pluralisme, agenda,
> voix des jeunes, questions de l'audience, stats, contacts, ressources de marque, paramètres.

---

## 1. Créer le projet Supabase

Supabase héberge la base de données et les comptes de connexion.

1. Va sur <https://supabase.com>, crée un compte, puis **New project**.
2. Choisis un nom (ex. `cestdit`), un mot de passe de base de données (garde-le dans ton gestionnaire de mots de passe), et la région **West EU (Paris)** si elle est proposée.
3. Attends 1-2 minutes que le projet démarre.

### Créer les tables et les règles de sécurité

1. Menu de gauche : **SQL Editor** → **New query**.
2. Ouvre le fichier `supabase/migrations/0001_schema_initial.sql`, copie tout, colle, clique **Run**.
3. Tu dois voir « Success ». (À ne faire qu'une seule fois.)
4. Recommence avec `supabase/migrations/0002_camps_partis_flux.sql` : elle ajoute les camps (de gauche à droite), 27 partis, les mots-clés du score et les sources RSS.
5. Puis `supabase/migrations/0003_analyse_pluralisme.sql` : elle ajoute l'analyse automatique du pluralisme.
6. Puis `0004_format_monde_dit.sql`, **puis, dans une exécution séparée**, `0005_mots_cles_monde_dit.sql` : elles ajoutent le format « monde-dit. » (actu internationale).
7. Puis `0006_idees_veille_bibliotheque_faq.sql` : elle ajoute les idées du jour, la veille réseaux sociaux, la bibliothèque et la FAQ.

> **RLS**, c'est quoi ? *Row Level Security* : c'est la base de données elle-même qui refuse
> l'accès à quelqu'un qui n'est pas connecté. Même si on se trompait dans le site, la base resterait fermée.

### Régler l'authentification

Dans **Authentication** :

| Où | Réglage |
| --- | --- |
| **Sign In / Providers** → *Email* | Laisse « Confirm email » activé. |
| **Sign In / Providers** → *Allow new users to sign up* | **Désactive-le.** C'est ce qui interdit l'inscription publique : seul un admin invite. |
| **Sign In / Providers** → *Minimum password length* | Mets **10** (le site demande 10 aussi). |
| **URL Configuration** → *Site URL* | L'adresse du site : `http://localhost:3000` pour tester, puis ton adresse Vercel en production. |
| **URL Configuration** → *Redirect URLs* | Ajoute `http://localhost:3000/**` et `https://TON-SITE.vercel.app/**`. |

### Mettre les emails en français et brancher les liens

Dans **Authentication → Email Templates**, modifie deux modèles. Le lien doit passer par le site
(`/auth/confirm`), sinon la connexion par lien ne marchera pas.

**Invite user** — sujet : `Tu es invité·e sur C'est dit.`

```html
<h2>Bienvenue dans l'équipe C'est dit.</h2>
<p>Clique sur le lien pour choisir ton mot de passe :</p>
<p><a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=invite">Choisir mon mot de passe</a></p>
<p>Le dernier mot, c'est toi.</p>
```

**Reset Password** — sujet : `Nouveau mot de passe C'est dit.`

```html
<h2>Mot de passe oublié ?</h2>
<p>Clique sur le lien pour en choisir un nouveau :</p>
<p><a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery">Choisir un nouveau mot de passe</a></p>
<p>Si ce n'est pas toi, ignore cet email.</p>
```

> **Limite de l'offre gratuite** : l'envoi d'emails intégré à Supabase est limité (quelques emails
> par heure). Pour 2 à 5 personnes, ça suffit. Si ça coince un jour, on branchera un SMTP gratuit
> (Brevo, Resend…) : dis-le-moi, je t'expliquerai.

### Récupérer les clés

**Project Settings → API** :

- `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
- `anon public` → `NEXT_PUBLIC_SUPABASE_ANON_KEY` (peut être vue par le navigateur, c'est normal)
- `service_role` → `SUPABASE_SERVICE_ROLE_KEY` (**secrète** : donne tous les droits, ne la partage jamais, ne la mets jamais dans Git)

---

## 2. Variables d'environnement

```bash
cp .env.example .env.local
```

Remplis `.env.local` avec les clés ci-dessus. Ce fichier n'est jamais envoyé sur Git.

| Variable | Rôle | Visible du navigateur ? |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Adresse du projet Supabase | oui |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clé publique | oui |
| `SUPABASE_SERVICE_ROLE_KEY` | Clé secrète (inviter, retirer, flux) | **non** |
| `NEXT_PUBLIC_SITE_URL` | Adresse du site | oui |
| `CRON_SECRET` | Secret du rafraîchissement du flux (étape 2) | **non** |
| `LLM_API_KEY` | Clé de l'IA gratuite (pluralisme), facultative | **non** |

## 3. Lancer le site chez toi

```bash
npm install
npm run dev
```

Ouvre <http://localhost:3000> : tu arrives sur l'écran de connexion.

## 4. Créer le premier compte admin

Personne ne peut s'inscrire seul·e, donc le tout premier compte se crée à la main :

1. Supabase → **Authentication → Users → Add user → Create new user**.
2. Saisis ton email et un mot de passe, **coche « Auto Confirm User »**, valide.
3. Connecte-toi sur le site avec ces identifiants.

Le **premier compte créé devient automatiquement `admin`**. Tous les suivants sont `membre`
(un admin peut les promouvoir dans la page **Équipe**).

## 5. Inviter l'équipe

Connecté·e en admin : **Équipe → Invite quelqu'un**. La personne reçoit un email, clique, choisit
son mot de passe, et entre. Dans la même page, tu peux changer un rôle ou retirer quelqu'un
(son compte est supprimé, plus de connexion possible).

## 6. Déployer sur Vercel (gratuit)

1. Pousse ce dépôt sur GitHub.
2. Sur <https://vercel.com> (offre **Hobby**), **Add New → Project**, choisis le dépôt.
3. Dans **Environment Variables**, ajoute les cinq variables du tableau ci-dessus
   (`NEXT_PUBLIC_SITE_URL` = l'adresse Vercel finale, sans « / » à la fin).
4. **Deploy**.
5. Reviens dans Supabase → **URL Configuration** et mets l'adresse Vercel dans *Site URL* et *Redirect URLs*.

> Si tu changes une variable `NEXT_PUBLIC_…`, il faut **redéployer** : elles sont figées à la construction du site.

## 7. Rafraîchissement automatique du flux (GitHub Actions)

Vercel gratuit ne permet qu'une tâche planifiée par jour. GitHub Actions (gratuit) appelle donc le site toutes les 30 minutes.

1. Choisis un secret : `openssl rand -hex 32`. C'est ton `CRON_SECRET` (le même sur Vercel et sur GitHub).
2. Sur GitHub, dans ton dépôt : **Settings → Secrets and variables → Actions → New repository secret**. Crée :
   - `SITE_URL` : l'adresse du site, par exemple `https://cestdit.vercel.app`
   - `CRON_SECRET` : le secret de l'étape 1
3. Le fichier `.github/workflows/flux.yml` fait le reste. Pour tester tout de suite : onglet **Actions → Rafraîchir le flux d'actualité → Run workflow**.

À savoir :
- GitHub peut décaler l'horaire de quelques minutes, et **désactive les tâches planifiées d'un dépôt sans activité pendant 60 jours** : il suffit de les réactiver dans l'onglet Actions.
- En passant tous les jours, ce rafraîchissement évite aussi que Supabase gratuit mette le projet en pause.
- Le bouton « Actualiser » du flux fait la même chose à la main.
- Si un média ne répond pas (certains bloquent les lectures automatiques), la page **Flux → Gérer les sources RSS** montre sa dernière erreur.

## 8. Emails (invitations, mot de passe oublié)

**Important :** l'envoi d'emails *inclus gratuitement* par Supabase ne livre qu'aux adresses des membres de **ton compte Supabase**,
et il est limité à quelques emails par heure. Une personne de l'équipe qui n'est pas dans ton compte Supabase ne recevra donc **rien**.

Le site marche quand même, sans email :
- **Équipe → Invite quelqu'un → Créer le lien d'invitation** : tu copies le lien et tu l'envoies par message (WhatsApp, Signal, SMS…).
- **Équipe → Nouveau lien** (sur la ligne d'un membre) : pour une invitation expirée ou un mot de passe oublié.

Pour que les emails partent vraiment, branche un envoi gratuit dans Supabase (**Project Settings → Authentication → SMTP Settings → Enable custom SMTP**) :
1. Crée un compte gratuit chez un service d'envoi : **Brevo** (300 emails/jour gratuits) ou **Resend** (100/jour, demande un nom de domaine).
2. Copie l'adresse du serveur (host), le port, l'identifiant et le mot de passe SMTP donnés par le service.
3. Colle-les dans Supabase, avec une adresse d'expéditeur validée chez le service.
4. Reviens dans **Authentication → Email Templates** : les deux modèles (invitation, mot de passe oublié) du §1 doivent être en place.

**Si le lien de l'email commence par `localhost`** : dans Supabase, **Authentication → URL Configuration → Site URL**, remplace `http://localhost:3000` par l'adresse du site (`https://cestdit.vercel.app`), et ajoute-la aussi dans *Redirect URLs*. Les emails déjà envoyés gardent l'ancienne adresse : renvoie un lien (bouton **Nouveau lien**).

Les liens d'invitation valent **1 heure** par défaut : tu peux l'allonger (jusqu'à 24 h) dans **Authentication → Sign In / Providers → Email → Email OTP Expiration**.

## 9. IA gratuite pour le pluralisme

Le site lit chaque sujet traité (angle, script, citations) et note l'orientation de son **traitement** :
de -2 (extrême gauche) à +2 (extrême droite), 0 = centre. Il en déduit où tu penches et comment recentrer.
L'analyse se lance **toute seule** quand un sujet passe en relecture, quand son script change, et à chaque passage du cron.

Sans clé, le site fait une « analyse simple » d'après les partis cités. Avec une clé gratuite, c'est une vraie IA :

1. Va sur <https://console.groq.com>, crée un compte (gratuit, sans carte bancaire), puis **API Keys → Create API Key**.
2. Sur Vercel, ajoute la variable `LLM_API_KEY` avec cette clé, puis redéploie.
3. C'est tout : le site choisit le meilleur modèle gratuit disponible.

Bon à savoir :
- **Le texte des sujets analysés est envoyé à l'IA** (jamais les « Voix des jeunes »). Ne mets pas d'information confidentielle dans un script.
- Le quota gratuit est limité. Si la limite est atteinte, le site le dit et reprend plus tard tout seul.
- Une IA peut se tromper : chaque note est expliquée, et tu peux la **corriger à la main** (la correction prime).
- Autre fournisseur gratuit compatible (Mistral, OpenRouter, Gemini…) : ajoute `LLM_API_URL` et `LLM_MODEL`.

## 10. Idées du jour, veille et bibliothèque

- **Idées du jour** : chaque matin (dès 6 h à Paris, au premier passage du cron), l'IA propose ~6 idées de sujets d'après les actus, les tendances, l'agenda de la semaine et les formats qui marchent chez toi (tes stats). « Retenir » en fait un sujet, avec ses sources. Sans clé IA, tu as des idées simples (les actus les plus reprises). Le bouton « Nouvelles idées » les refait à tout moment.
- **Réseaux sociaux** : lecture automatique de **Google Trends France** et du **fediverse francophone** (Mastodon : hashtags et articles les plus partagés), classées par ce qui touche tes thèmes. **TikTok, Instagram, YouTube et X ne donnent pas leurs tendances gratuitement** : on les note à la main (« Noter une tendance »). Instances lues : `piaille.fr` et `mamot.fr` (changeables avec la variable `VEILLE_INSTANCES_MASTODON`).
- **Bibliothèque** : « À lire, croisés » regroupe les articles de médias différents sur le même sujet (un dossier = au moins deux médias), avec un bouton « Comparer avec l'IA » (points communs, différences, à vérifier). « Ma bibliothèque » garde ce qui vaut le coup, avec tes tags.
- **FAQ & langage** : les questions qu'on nous pose et ce qu'on répond, pour que toute l'équipe dise la même chose. L'IA propose un brouillon ; « Vérifié » exige au moins une source.

## 11. Ce qui est volontairement simple

- **Le score du flux** vient de règles (mots-clés, nombre de médias, fraîcheur), pas d'une IA. Tout se règle dans **Paramètres** (réservé aux admins).
- **Agenda politique** : saisie à la main. Aucune source gratuite d'import n'est branchée.
- **Camps et partis** : le classement de départ est modifiable dans **Pluralisme → détail des partis cités**. Aucune couleur n'est liée à un parti ; les couleurs des graphiques tournent chaque semaine.

---

## Comment c'est protégé

- Le **middleware** (`middleware.ts`) renvoie vers `/login` toute personne non connectée ; les routes `/api` répondent « 401 » sans session.
- La seule route sans session est `/api/flux/refresh` : elle exige le secret `CRON_SECRET`.
- Pas d'inscription publique : aucune page d'inscription, et l'option est coupée côté Supabase.
- **RLS** sur toutes les tables : le rôle « anonyme » n'a aucun droit. Seuls les admins écrivent dans les paramètres, les mots-clés et les rôles.
- La clé `service_role` n'est lue que dans `lib/supabase/admin.ts` (marqué `server-only` : le build échoue si on l'importe côté navigateur).
- Règle de la charte appliquée **dans la base** : un sujet ne peut pas passer en « Validé » sans au moins une source et la case « Vérifié par ».

## Charte graphique

`CHARTE-GRAPHIQUE.md` fait foi. Logos et stickers : `public/brand/` (jamais redessinés).
Couleurs et typographies : `styles/tokens.css` + `app/globals.css`.
