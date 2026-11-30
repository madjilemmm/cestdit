# C'est dit. — back-office

Site interne, privé, pour piloter la production du média. Gratuit de bout en bout :
Next.js + Supabase (offre gratuite) + Vercel (offre Hobby) + GitHub Actions.

> **Où en est le projet ?** Étape 1 faite : connexion, protection du site, navigation,
> gestion de l'équipe, base de données complète. Les autres modules arrivent ensuite
> (flux d'actualité d'abord). Leurs pages affichent « À venir » en attendant.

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

*Arrive avec l'étape 2 (flux d'actualité) : la route `/api/flux/refresh` et le fichier
`.github/workflows/` seront ajoutés, avec les deux secrets à créer côté GitHub
(`SITE_URL` et `CRON_SECRET`).*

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
