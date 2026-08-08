# Contrat de l’API interne

## Principes

L’API est en lecture seule et renvoie du JSON UTF-8. Chaque réponse possède un en-tête
`X-Request-Id`. Les méthodes acceptées sont `GET` et `HEAD`.

Les réponses réussies suivent cette forme :

```json
{
  "data": {},
  "meta": {
    "generatedAt": "2026-08-08T12:00:00.000Z"
  }
}
```

Une erreur ne révèle aucun détail interne :

```json
{
  "error": {
    "code": "PROJECT_NOT_FOUND",
    "message": "Ce projet est introuvable.",
    "requestId": "identifiant-aléatoire"
  }
}
```

## `GET /api/health`

Confirme uniquement que le processus peut répondre. Cette route ne publie ni version, ni
configuration, ni état des services externes.

```json
{
  "data": { "status": "ok" },
  "meta": { "generatedAt": "2026-08-07T12:00:00.000Z" }
}
```

## `GET /api/projects`

Renvoie une collection de résumés :

```json
{
  "data": [
    {
      "slug": "prepatrack",
      "name": "PrepaTrack",
      "description": "Description publique du projet.",
      "status": "disponible",
      "tags": ["TypeScript", "PWA"],
      "repositoryUrl": "https://github.com/N0thyTVOff/PrepaTrack",
      "featured": false,
      "homepageUrl": null,
      "primaryLanguage": "TypeScript",
      "languages": [
        { "name": "TypeScript", "bytes": 900 },
        { "name": "CSS", "bytes": 100 }
      ],
      "license": {
        "key": "agpl-3.0",
        "name": "GNU Affero General Public License v3.0",
        "spdxId": "AGPL-3.0",
        "url": "https://api.github.com/licenses/agpl-3.0"
      },
      "starsCount": 5,
      "forksCount": 2,
      "openIssuesCount": 3,
      "defaultBranch": "main",
      "createdAt": "2026-08-01T00:00:00.000Z",
      "updatedAt": "2026-08-08T10:00:00.000Z",
      "pushedAt": "2026-08-08T09:00:00.000Z"
    }
  ],
  "meta": {
    "generatedAt": "2026-08-08T12:00:00.000Z",
    "synchronizedAt": "2026-08-08T11:59:00.000Z",
    "freshness": "fresh"
  }
}
```

`generatedAt` correspond à la réponse du site. `synchronizedAt` correspond à la dernière
actualisation GitHub entièrement réussie. `freshness` vaut `stale` lorsque le dernier instantané
valide est servi pendant une indisponibilité ou une limitation temporaire.

Les dépôts placés dans la liste éditoriale d’exclusion sont retirés de cette réponse, même s’ils
restent publics sur GitHub.

## `GET /api/projects/:slug`

Renvoie le résumé enrichi à la demande avec `releaseStatus`, `releases`, `recentActivity`,
`githubDetailsSynchronizedAt` et `githubDetailsFreshness`. Chaque release publiée contient son
tag, sa date, son auteur, ses notes Markdown déjà converties en HTML nettoyé et ses fichiers
validés avec taille et nombre de téléchargements. Les brouillons ne sont jamais exposés.

`releaseStatus` distingue `published`, `tags_only`, `none` et `unavailable`. Une panne de
l’endpoint des releases ne fait donc pas échouer la réponse du projet : le statut devient
`unavailable` et les autres données restent utilisables. L’activité est limitée aux événements
publics récents utiles à la fiche, sans reproduire tout le journal GitHub.

Ces données détaillées utilisent un cache serveur court de deux minutes puis des requêtes
conditionnelles GitHub. Une nouvelle release devient ainsi visible sans nouveau déploiement après
expiration du cache.

Lorsqu’une entrée éditoriale existe, la réponse peut aussi contenir `overview`, `motivation`,
`context`, `audience`, `features`, `lessonsLearned`, `media`, `installation`, `roadmap`,
`knownIssues`, `relatedProjects`, `documentationUrl` et `noIndex`. Leur absence signifie que la
fiche utilise simplement les valeurs de repli GitHub ; aucun champ vide n’est ajouté.

Le slug est comparé sans tenir compte de la casse. Un projet absent produit un statut `404` et le
code `PROJECT_NOT_FOUND`.
Un projet exclu applique la même réponse afin de ne pas créer de différence observable entre un
dépôt absent et un dépôt volontairement non présenté.

## Erreurs communes

| Statut | Code                           | Signification                          |
| ------ | ------------------------------ | -------------------------------------- |
| `400`  | `INVALID_PROJECT_SLUG`         | Nom de projet mal encodé               |
| `404`  | `PROJECT_NOT_FOUND`            | Projet demandé introuvable             |
| `404`  | `API_ROUTE_NOT_FOUND`          | Route API inconnue                     |
| `405`  | `METHOD_NOT_ALLOWED`           | Méthode différente de `GET` ou `HEAD`  |
| `502`  | `GITHUB_INVALID_RESPONSE`      | Réponse GitHub impossible à valider    |
| `503`  | `GITHUB_RATE_LIMITED`          | Actualisation temporairement limitée   |
| `503`  | `GITHUB_UNAVAILABLE`           | API GitHub temporairement indisponible |
| `503`  | `GITHUB_OWNER_NOT_FOUND`       | Source GitHub introuvable              |
| `503`  | `GITHUB_AUTHENTICATION_FAILED` | Jeton serveur refusé                   |
| `500`  | `INTERNAL_ERROR`               | Erreur interne masquée                 |

L’identifiant de requête peut être communiqué au mainteneur pour retrouver l’événement
correspondant sans publier de secret ni de contenu de requête.

Une limitation sans instantané utilisable ajoute un en-tête HTTP `Retry-After`. Le quota restant,
le jeton et les détails de la réponse GitHub ne sont jamais transmis.

## Routes publiques de référencement

- `GET /robots.txt` référence le sitemap de l’origine canonique ;
- `GET /sitemap.xml` liste l’accueil, le catalogue et chaque projet indexable avec son `updatedAt`
  GitHub réel ;
- `GET /social/projects/:slug.png` génère la carte sociale personnalisée d’un projet présenté.

Ces routes acceptent aussi `HEAD`. Le sitemap et les cartes sont mis en cache cinq minutes ;
`robots.txt` une heure. Un projet exclu ou inconnu n’expose aucune carte sociale.
