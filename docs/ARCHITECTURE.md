# Architecture

## Vue d’ensemble

Le dépôt prépare une architecture hybride React + Node.js. Vite produit toujours le site statique
dans `dist/`, afin de préserver le déploiement O2Switch actuel, et construit séparément le serveur
dans `server-dist/`.

```text
Navigateur
   │
   ├── production actuelle ──> fichiers statiques dist/
   │
   └── architecture préparée ─> serveur Node.js
                                  ├── ressources dist/
                                  ├── rendu React côté serveur
                                  └── API interne /api/*
```

La production reste statique par défaut. La voie Passenger est préparée sous forme de releases
immuables et ne peut être activée qu’après autorisation explicite. La création cPanel, les chemins,
les contrôles et le retour arrière sont détaillés dans [DEPLOYMENT.md](DEPLOYMENT.md).
Tant que cette bascule n’a pas eu lieu, la release matérialise un instantané public des pages et de
l’API dans `dist/` afin que le catalogue ne dépende pas d’un backend absent.

## Parcours d’une requête

1. Le serveur attribue un identifiant aléatoire à la requête.
2. Les routes `/api/*` sont traitées avant les fichiers et les pages.
3. Une ressource publique existante est servie depuis `dist/` avec une politique de cache adaptée.
4. Les routes `/`, `/projets` et `/projets/:slug` reçoivent l’instantané GitHub filtré avant le
   rendu ; une route inconnue n’interroge pas GitHub.
5. Une page est rendue par React dans le modèle HTML produit par Vite avec des données
   d’hydratation échappées contre la fermeture prématurée du script JSON.
6. Le navigateur hydrate le HTML existant ; sans données initiales, l’interface récupère l’API et
   affiche un état de chargement, vide, périmé ou indisponible.
7. Une route inconnue conserve un vrai statut HTTP `404` lorsque le serveur Node.js est utilisé.

Les journaux enregistrent seulement l’événement, l’identifiant de requête, la méthode, le chemin
sans paramètres de requête et le statut. Les en-têtes, corps, jetons et messages d’erreur internes
ne sont jamais journalisés.

## Responsabilités

- `src/content/` contient les données éditoriales et les fonctions de normalisation partagées ;
- `src/types/` décrit les contrats du contenu et de l’API ;
- `src/components/` contient les composants d’interface réutilisables ;
- `src/SiteRouter.tsx` résout les premières routes sans dépendance de routage supplémentaire ;
- `src/entry-server.tsx` rend une route en HTML et fournit son statut ;
- `src/main.tsx` hydrate le HTML serveur ou démarre le rendu client statique ;
- `server/config.ts` centralise et valide la configuration d’exécution ;
- `server/app.ts` traite l’API, les fichiers publics, le rendu et les erreurs ;
- `server/projects.ts` définit le contrat interne du catalogue de projets ;
- `server/project-routes.ts` résout le catalogue, les pages, les URLs canoniques et les anciens
  noms de dépôt ;
- `server/github/` isole HTTP, validation, normalisation, cache et synchronisation GitHub ;
- `server/index.ts` démarre le serveur de production et gère son arrêt ;
- `server-dist/` contient le bundle serveur généré et n’est jamais versionné.

## Modèle de la fiche projet

`ProjectSummary` reste le socle minimal produit par la synchronisation GitHub. Il suffit à rendre
une fiche exploitable avec le nom, la description, les sujets, les langages, les compteurs,
l’activité, la licence et les liens GitHub.

`ProjectDetails` étend ce socle avec des sections strictement optionnelles : présentation
éditoriale, fonctionnalités, images ou vidéos sous-titrées, dernière version, installation,
compatibilité, contributeurs, feuille de route, problèmes connus et projets liés. Le composant
`ProjectDetail` n’affiche une section que lorsqu’elle contient une donnée utilisable.

L’enrichissement à la demande ajoute les releases, patchnotes nettoyées, assets et événements
récents uniquement sur une fiche projet. Il possède son propre cache court et ses pannes restent
isolées du catalogue. Le même modèle extensible reçoit le contenu éditorial sans créer un
composant différent par dépôt.

Les surcharges personnelles vivent dans `src/content/project-editorial.ts`. Ce registre strict est
indexé par nom de dépôt et validé dès son import. La fusion conserve GitHub comme source par défaut,
puis applique uniquement les propriétés éditoriales présentes. Les exclusions, alias et relations
entre projets sont dérivés de ce même registre afin d’éviter les configurations contradictoires.

Les liens externes annoncent l’ouverture d’un nouvel onglet, les vidéos exigent une piste de
sous-titres et le squelette de chargement désactive son animation lorsque la réduction des
mouvements est demandée.

## Référencement rendu par le serveur

`server/seo.ts` produit pour chaque requête HTML un titre et une description en français, une URL
canonique HTTPS, les cartes Open Graph et Twitter, puis un graphe JSON-LD cohérent avec le contenu
visible. Le graphe contient la personne d’Anthony, le fil d’Ariane et, sur une fiche, le code source.
`SoftwareApplication` n’est ajouté que lorsqu’un sujet GitHub identifie explicitement une
application et qu’une démonstration publique existe ; aucune note ni aucun avis n’est créé.

Une fiche est indexable seulement si elle n’a pas `noIndex`, possède une présentation minimale et
montre une activité ou un langage GitHub. Les 404, les indisponibilités et les dépôts trop vides
reçoivent à la fois une meta `noindex` et l’en-tête `X-Robots-Tag`. Le sitemap est recalculé depuis
le même catalogue et reprend `updatedAt` comme date réelle. Les cartes sociales sont composées en
SVG puis converties à la demande en PNG avec le nom, la description et le langage du projet.

Les routes `/robots.txt`, `/sitemap.xml` et `/social/projects/:slug.png` sont traitées avant les
ressources statiques. En production, l’origine configurée contrôle aussi les redirections HTTP et
des hôtes alternatifs vers l’URL canonique.

## API interne

Les fondations exposent trois routes API en lecture seule :

- `GET /api/health` : état minimal du processus ;
- `GET /api/projects` : collection normalisée des dépôts GitHub publics éligibles ;
- `GET /api/projects/:slug` : projet synchronisé ou erreur normalisée `404`.

Le détail des réponses se trouve dans [API.md](API.md).

## Synchronisation GitHub

Le catalogue interroge `GET /users/{owner}/repos` avec `type=owner`, cent éléments par page,
puis suit uniquement les liens de pagination qui restent sur l’origine officielle de l’API. Les
dépôts sont rejetés avant exposition s’ils sont privés, forkés, archivés, désactivés, attribués à
un autre propriétaire ou déclarés avec une visibilité différente de `public`.

Chaque dépôt éligible est ensuite enrichi séquentiellement par son point de terminaison de
langages. Les réponses sont validées champ par champ puis transformées vers le contrat public ;
une valeur inattendue n’est jamais transmise telle quelle au navigateur.

Le cache est conservé en mémoire pendant la durée de vie du processus :

1. un instantané complet est valable cinq minutes par défaut ;
2. après expiration, chaque ressource est revalidée avec `ETag` et `Last-Modified` ;
3. une réponse `304` réutilise la donnée validée en cache ;
4. le nouvel instantané ne remplace l’ancien qu’après une actualisation entièrement réussie ;
5. une erreur réseau, `403`, `404`, `429` ou `5xx` conserve l’ancien instantané marqué `stale` ;
6. `Retry-After` ou la remise à zéro du quota suspend les nouveaux appels pendant le délai demandé.

La date `synchronizedAt` indique le dernier succès complet. Aucun quota, jeton, en-tête GitHub ou
motif interne d’échec n’est exposé par l’API.

## Catalogue et routes projet

Le catalogue visible et l’API appliquent la même règle éditoriale définie dans
`src/content/project-presentation.ts`. Un slug ajouté à `excludedProjectSlugs` disparaît de la
liste et répond par une vraie `404`. `renamedProjectSlugs` associe un ancien slug à son nouveau
nom ; si le nouveau dépôt existe encore dans l’instantané public, l’ancienne URL répond par une
redirection permanente `308`.

Les variations de casse et les barres finales sont également redirigées vers l’URL canonique
`/projets/{slug-minuscule}`. Les dépôts privés, forkés, archivés ou désactivés sont déjà éliminés
par la synchronisation et ne peuvent donc pas produire de page. Après les cinq minutes de cache
par défaut, tout nouveau dépôt public éligible rejoint automatiquement le catalogue.

## Cache HTTP

- les ressources Vite fingerprintées sous `/assets/` sont immuables pendant un an ;
- les autres fichiers publics utilisent un cache d’une heure ;
- les pages HTML sont revalidées à chaque visite ;
- l’API et la santé utilisent `no-store` ;
- le cache de données GitHub reste interne au processus et indépendant du cache navigateur.

## Invariants

- aucun secret ou jeton dans le client, une variable `VITE_*`, les logs ou les artefacts ;
- aucun projet privé présenté sans décision explicite du propriétaire ;
- aucune base de données ou authentification utilisateur ;
- les erreurs publiques ne contiennent ni pile, ni chemin local, ni message interne ;
- les chemins de fichiers sont résolus sous `dist/` et ne permettent pas de remontée de répertoire ;
- les liens externes ouverts dans un nouvel onglet utilisent `rel="noreferrer"` ;
- le site reste utilisable au clavier et à 320 px de large ;
- le build statique `dist/` reste publiable tant que la migration Node.js n’est pas autorisée ;
- une fonctionnalité prévue ne doit jamais être présentée comme déjà disponible.
