# Installation et déploiement

## Environnement local

Installez Node.js `22.18.0` (la série Node 22 est imposée par `package.json`) et npm, puis :

```bash
git clone https://github.com/N0thyTVOff/site-projet-anthony.git
cd site-projet-anthony
npm ci
npm run dev
```

Copiez `.env.example` vers `.env.local` uniquement si une future fonctionnalité en a besoin.
Le site actuel ne requiert aucune variable. Une variable préfixée par `VITE_` est publique et
ne doit jamais contenir de secret.

## Construction

```bash
npm run check
npm run audit:prod
```

La sortie statique prête à publier se trouve dans `dist/`.

## Préparation des releases GitHub

Le réglage GitHub Actions qui interdit aux workflows d’approuver des pull requests doit rester
désactivé. Pour permettre uniquement à Release Please de créer sa PR et sa GitHub Release,
créez un jeton d’accès personnel à durée limitée, restreint à ce dépôt, avec les permissions
minimales `Contents: Read and write` et `Pull requests: Read and write`. Enregistrez-le dans les
secrets Actions du dépôt sous le nom `RELEASE_PLEASE_TOKEN` ; ne le placez jamais dans une issue,
un fichier ou une conversation.

La rotation de ce jeton est indépendante des secrets O2Switch. Sans ce secret, aucune release
automatique ni aucun déploiement de production ne peut démarrer.

## Préparation d’O2Switch

Le site est un frontend statique : il ne faut pas créer d’application dans « Setup Node.js
App ». Le dossier de domaine doit recevoir le contenu de `dist/`.

Avant le premier déploiement :

1. associer le domaine au dossier cible dans cPanel ;
2. générer une paire de clés SSH dédiée au déploiement ;
3. placer uniquement la clé publique dans `~/.ssh/authorized_keys` sur O2Switch ;
4. créer un jeton API cPanel dédié à l’ajout temporaire de l’IP du runner ;
5. créer l’environnement GitHub `production` ;
6. enregistrer les valeurs suivantes comme **secrets d’environnement**, jamais dans une issue :

| Secret                     | Contenu attendu                                   |
| -------------------------- | ------------------------------------------------- |
| `CPANEL_SERVER`            | Nom technique du serveur O2Switch, sans protocole |
| `CPANEL_USERNAME`          | Identifiant cPanel qui possède le jeton API       |
| `CPANEL_API_TOKEN`         | Jeton API cPanel dédié                            |
| `O2SWITCH_SSH_USERNAME`    | Identifiant du compte SSH, notamment de la Lune   |
| `O2SWITCH_HOME_PATH`       | Racine absolue du compte SSH isolé                |
| `O2SWITCH_SSH_PRIVATE_KEY` | Clé privée SSH dédiée                             |
| `O2SWITCH_DEPLOY_PATH`     | Chemin absolu du dossier publié                   |
| `O2SWITCH_SSH_HOST_KEY`    | Ligne `known_hosts` vérifiée du serveur           |

Le port SSH est fixé à `22`. Le workflow n’utilise pas `StrictHostKeyChecking=no` : la clé
d’hôte doit être vérifiée puis enregistrée manuellement.

Sur une Lune O2Switch, l’identifiant cPanel utilisé par l’API peut être différent de
l’identifiant système préfixé par `sc`. Les variables SSH sont donc séparées des variables API
et la cible doit rester strictement sous `O2SWITCH_HOME_PATH`.

## Déclenchement de production

Le déploiement n’est pas déclenché par un push sur `main`. Il écoute uniquement la publication
d’une GitHub Release créée après fusion manuelle de la Release PR. Il reconstruit et teste le
tag avant toute connexion, limite la concurrence à une production et retire l’exception IP dans
une étape exécutée même en cas d’échec.
