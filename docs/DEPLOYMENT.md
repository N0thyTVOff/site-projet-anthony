# Déploiement O2Switch avec Passenger

## État et garde-fou de bascule

Le workflow conserve le site statique tant que la variable d’environnement GitHub
`O2SWITCH_DEPLOY_MODE` ne vaut pas exactement `node`. Modifier cette variable, enregistrer
l’application dans cPanel ou toucher au domaine de production constitue une bascule : ces actions
nécessitent l’autorisation explicite d’Anthony au moment de leur exécution.

En mode `static`, chaque GitHub Release démarre temporairement le backend sur le runner, récupère
les seuls dépôts publics, puis génère dans `dist/` l’accueil, le catalogue, chaque fiche, les
réponses API de secours, le sitemap et les cartes sociales. Le site reste donc complet sans
Passenger, mais ses données GitHub sont celles de la dernière release. L’actualisation selon le
cache serveur ne commencera qu’après la bascule Node.js autorisée.

Le workflow ne répond qu’à l’événement `release.published`. Il refuse les brouillons, les
préversions, les tags non conformes et un code qui ne correspond pas au tag. Une pull request ne
peut donc jamais publier. La séquence reste : Release PR fusionnée manuellement → GitHub Release
finale → validation complète → production.

La procédure suit l’outil **Setup Node.js App** documenté par
[O2Switch](https://faq.o2switch.fr/cpanel/logiciels/hebergement-nodejs-multi-version/) et le modèle
Passenger décrit par
[cPanel](https://docs.cpanel.net/cpanel/software/application-manager/). O2Switch recommande de
séparer l’Application root du document root afin que les sources ne deviennent pas publiques si
l’application est arrêtée. cPanel documente le redémarrage Passenger au moyen de
[`tmp/restart.txt`](https://docs.cpanel.net/knowledge-base/web-services/how-to-install-a-node.js-application/#restart-the-application).

## Arborescence du compte isolé

Les noms ci-dessous sont des exemples publics ; les chemins réels restent dans les secrets GitHub
et la configuration cPanel.

```text
/home/compte/
├── domaine.example/                   # document root, aucun code serveur
└── apps/site-projet-anthony/          # Application root Passenger
    ├── current -> releases/vX.Y.Z-sha # release active, lien atomique
    ├── releases/                      # builds immuables et dépendances de production
    ├── incoming/                      # archives temporaires de synchronisation
    ├── shared/
    │   ├── cache/                     # réservé à un futur cache persistant
    │   └── logs/                      # journaux Passenger hors des releases
    └── tmp/restart.txt                # signal de redémarrage Passenger
```

Une release contient uniquement `dist/`, `server-dist/`, les deux manifestes npm, les dépendances
de production installées par `npm ci` et le contrôle de santé. Le jeton GitHub ne fait partie ni de
l’archive, ni du document root, ni des variables GitHub Actions.

## Création de l’application dans cPanel

Effectuer ces opérations seulement pendant la fenêtre de bascule autorisée :

1. sauvegarder le fichier `.htaccess` éventuel du document root et vérifier que le site statique
   reste disponible ;
2. ouvrir **Setup Node.js App** dans cPanel et créer une application ;
3. choisir Node.js 22 et le mode `Production` ;
4. utiliser `apps/site-projet-anthony` comme **Application root**, jamais le document root ;
5. associer `aviani.powernode.fr` sans sous-chemin ;
6. utiliser `current/server-dist/index.js` comme **Application startup file** ;
7. placer le journal Passenger dans `apps/site-projet-anthony/shared/logs/passenger.log` ;
8. ajouter les variables serveur ci-dessous dans cPanel ;
9. ne démarrer l’application qu’après la répétition et la création d’une première release
   restaurable.

Passenger intercepte l’appel unique à `listen()` du serveur Node.js et choisit sa socket Unix. Il
ne faut pas lancer `npm start` en arrière-plan sur le serveur.

### Variables d’exécution cPanel

| Variable                   | Valeur attendue                                                    |
| -------------------------- | ------------------------------------------------------------------ |
| `NODE_ENV`                 | `production`                                                       |
| `APP_CLIENT_DIR`           | chemin absolu vers `.../current/dist`                              |
| `APP_CANONICAL_ORIGIN`     | `https://aviani.powernode.fr`                                      |
| `GITHUB_OWNER`             | `N0thyTVOff`                                                       |
| `GITHUB_CACHE_TTL_SECONDS` | `300`                                                              |
| `GITHUB_API_TOKEN`         | jeton finement granulé avec permissions minimales en lecture seule |

Ne pas créer de variable `VITE_*` pour ces valeurs. `GITHUB_API_TOKEN` est saisi uniquement dans
cPanel, masqué lors des captures et renouvelé selon sa date d’expiration. Il ne doit jamais être
passé dans une commande, un fichier `.env`, un secret de build ou un journal.

## Configuration GitHub

Le secret d’environnement `O2SWITCH_NODE_APP_ROOT` contient la racine applicative absolue. Les
secrets SSH/cPanel et `O2SWITCH_DEPLOY_PATH` restent ceux du déploiement statique. Les variables
d’environnement non sensibles sont :

| Variable                       | Défaut                               | Rôle                              |
| ------------------------------ | ------------------------------------ | --------------------------------- |
| `O2SWITCH_DEPLOY_MODE`         | `static`                             | `node` autorise la voie Passenger |
| `O2SWITCH_NODE_BIN_DIR`        | `/opt/alt/alt-nodejs22/root/usr/bin` | runtime CLI O2Switch              |
| `SITE_ORIGIN`                  | `https://aviani.powernode.fr`        | origine contrôlée                 |
| `O2SWITCH_HEALTH_PROJECT_PATH` | `/projets/site-projet-anthony`       | fiche vérifiée après publication  |

La protection de l’environnement `production` doit continuer d’exiger la validation du
mainteneur. Le passage de `static` à `node` est effectué juste avant une GitHub Release approuvée,
jamais depuis une pull request.

## Publication automatique

Après les tests, le workflow construit une archive, calcule sa somme SHA-256, puis ouvre l’accès
SSH temporaire. Pour le mode Node.js, il vérifie l’identité de la Lune et les limites de tous les
chemins avant de transférer l’archive dans `incoming/`.

Sur le serveur, le script :

1. vérifie la somme et les chemins de l’archive ;
2. impose Node.js 22.18 ou supérieur ;
3. installe exactement le lockfile avec `npm ci --omit=dev` ;
4. déplace la release terminée dans `releases/` ;
5. sauvegarde les fichiers applicatifs du document root en préservant `.htaccess` et
   `.well-known/` ;
6. remplace atomiquement le lien `current`, redémarre Passenger puis synchronise le client de la
   release active dans le document root ;
7. contrôle l’accueil, une fiche projet, `/api/health` et la redirection HTTPS ;
8. restaure à la fois le lien précédent et le client public précédent si un contrôle échoue.

L’autorisation IP et la clé SSH du runner sont supprimées avec `if: always()`, y compris lorsqu’une
installation, une activation ou un contrôle échoue.

## Répétition obligatoire avant la bascule

`npm run test:deployment` crée deux releases temporaires : la première est activée, la seconde
simule une panne de santé et doit restaurer la première. Ce scénario tourne dans `npm run check` et
dans la CI.

Avant la première bascule réelle :

1. fusionner et publier une GitHub Release finale normalement ;
2. conserver `O2SWITCH_DEPLOY_MODE=static` ;
3. construire le tag publié sur une machine de confiance et créer sous l’Application root une
   première release avec `npm ci --omit=dev` ;
4. créer `current` vers cette release, sans encore associer le domaine dans cPanel ;
5. exécuter `scripts/verify-production.sh` contre une URL de préproduction si elle existe ;
6. noter l’identifiant de cette release comme point de restauration ;
7. sauvegarder le `.htaccess` du document root ;
8. seulement après accord explicite, enregistrer l’application cPanel et passer le mode GitHub à
   `node` pour la release de bascule.

Si aucune URL de préproduction n’est disponible, la création de `current` prépare les fichiers mais
ne valide pas la bascule. Le contrôle manuel cPanel doit alors être réalisé pendant la fenêtre
autorisée, avec restauration immédiate du `.htaccess` statique au moindre échec.

## Retour arrière manuel

Le retour automatique couvre les erreurs détectées pendant le workflow. Pour une régression
découverte plus tard :

1. choisir une cible existante sous `releases/` et vérifier qu’elle n’est pas la release fautive ;
2. créer un nouveau lien symbolique temporaire vers cette cible ;
3. remplacer atomiquement `current` avec `mv -T` ;
4. synchroniser le dossier `dist/` de cette cible dans le document root avec `rsync --delete`, en
   excluant `.htaccess` et `.well-known/` ;
5. toucher `tmp/restart.txt` ;
6. exécuter `scripts/verify-production.sh` avec l’origine et le chemin projet ;
7. conserver la release fautive et les journaux jusqu’à la fin du diagnostic.

Pour annuler entièrement la première bascule, arrêter l’application dans cPanel, restaurer le
`.htaccess` sauvegardé du document root et vérifier HTTPS avant de remettre
`O2SWITCH_DEPLOY_MODE=static`. Ne supprimer aucune release pendant l’incident.

## Contrôles après publication

- certificat TLS accepté sans option de contournement ;
- `http://…` redirige de façon permanente (`301` ou `308`) vers l’origine HTTPS exacte ;
- accueil et fiche projet répondent après suivi des redirections ;
- `/api/health` retourne un statut `ok` ;
- `robots.txt`, `sitemap.xml` et les cartes sociales restent accessibles ;
- aucun jeton, en-tête d’autorisation, chemin de clé ou contenu de variable n’apparaît dans les
  logs GitHub ou Passenger.
