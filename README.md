# Anthony Viani — projets, IA et création

[![CI](https://github.com/N0thyTVOff/site-projet-anthony/actions/workflows/ci.yml/badge.svg)](https://github.com/N0thyTVOff/site-projet-anthony/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/N0thyTVOff/site-projet-anthony?display_name=tag&sort=semver)](https://github.com/N0thyTVOff/site-projet-anthony/releases)
[![Licence AGPL-3.0](https://img.shields.io/github/license/N0thyTVOff/site-projet-anthony)](LICENSE)
[![Issues](https://img.shields.io/github/issues/N0thyTVOff/site-projet-anthony)](https://github.com/N0thyTVOff/site-projet-anthony/issues)

Le blog personnel et portfolio d’Anthony Viani. Ce site présente mes projets numériques,
mon intérêt pour l’intelligence artificielle et, bientôt, mes retours d’expérience.

Le catalogue `/projets` et les pages `/projets/:slug` sont générés depuis les dépôts GitHub
publics éligibles. Après expiration du cache serveur, un nouveau dépôt apparaît sans ajout de
composant React ni redéploiement du site.

![Aperçu social du site](public/og.png)

## État du projet

La version publique fournit une page d’accueil responsive et accessible. Le dépôt prépare aussi
un serveur Node.js avec rendu React côté serveur et API interne ; la production reste statique
jusqu’à la migration suivie séparément dans l’issue #24.

Fonctionnalités disponibles :

- présentation d’Anthony et de sa démarche ;
- catalogue automatique des projets publics avec recherche, filtres et tri ;
- fiche détaillée responsive pour chaque dépôt GitHub éligible, avec technologies, activité,
  ressources et sections enrichies lorsqu’elles sont disponibles ;
- liens vers GitHub et Twitch ;
- mise en page responsive et respect de la réduction des animations ;
- backend Node.js préparé avec rendu serveur et API interne ;
- découverte et normalisation des dépôts GitHub publics avec cache résilient.
- enrichissement éditorial strict et optionnel, séparé des composants d’interface.

Fonctionnalités prévues :

- journal de bord autour des projets et de l’IA ;
- enrichissement des fiches avec les releases et notes de version GitHub.

## Démarrage rapide

Prérequis : Node.js `22.18.0` et npm.

```bash
npm ci
npm run dev
```

Le serveur local indique l’URL à ouvrir. Aucune base de données ni authentification n’est
nécessaire. Le rendu dynamique interroge l’API publique GitHub et peut être testé avec :

```bash
npm run build
npm start
```

## Commandes utiles

| Commande                   | Rôle                                           |
| -------------------------- | ---------------------------------------------- |
| `npm run dev`              | Démarrer le site localement                    |
| `npm start`                | Démarrer le bundle serveur déjà construit      |
| `npm run lint`             | Vérifier les règles de code et d’accessibilité |
| `npm run format:check`     | Vérifier le formatage                          |
| `npm run typecheck`        | Vérifier les types TypeScript                  |
| `npm run validate:content` | Valider les surcharges éditoriales             |
| `npm test`                 | Exécuter les tests unitaires                   |
| `npm run test:coverage`    | Exécuter les tests avec seuils de couverture   |
| `npm run build`            | Produire le client et le serveur Node.js       |
| `npm run check`            | Lancer tous les contrôles locaux               |
| `npm run audit:prod`       | Auditer les dépendances de production          |

La configuration détaillée se trouve dans [INSTALLATION.md](INSTALLATION.md). Le fichier
[`.env.example`](.env.example) confirme qu’aucune variable n’est requise actuellement.

## Architecture

Le site utilise React, TypeScript, Vite et les API HTTP natives de Node.js. Les données de projets
restent séparées des composants d’interface, ce qui permet d’ajouter du contenu sans toucher à la
structure.

- `src/content/` : contenu éditorial structuré ;
- `src/components/` : composants d’interface et gestion des erreurs ;
- `src/types/` : contrats de données ;
- `src/` : composition de la page et styles ;
- `server/` : configuration, API, fichiers publics et rendu HTTP ;
- `docs/` : décisions d’architecture et guide de développement.

Voir [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) pour les invariants et
[docs/PERFORMANCE.md](docs/PERFORMANCE.md) pour les budgets et contrôles qualité. La préparation
Passenger, les garde-fous de bascule et le retour arrière sont décrits dans
[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Contribution

Les issues publiques sont bienvenues. La réalisation et la fusion des pull requests sont
réservées au mainteneur. Une personne externe peut techniquement proposer une PR depuis un
fork public, mais elle ne reçoit aucun droit d’écriture, de fusion ou d’accès aux secrets.

Les changements suivent les Conventional Commits et passent par une branche puis une pull
request. Les détails figurent dans [CONTRIBUTING.md](CONTRIBUTING.md).

## Releases groupées

Chaque PR fonctionnelle est fusionnée séparément. Release Please met ensuite à jour une
unique PR `chore(main): release X.Y.Z`. Tant que cette PR reste ouverte, aucune release et
aucun déploiement de production n’ont lieu. Sa fusion manuelle autorise la création du tag et
de la GitHub Release ; le déploiement O2Switch ne peut commencer qu’après cette release et
après configuration de l’environnement `production`. Le secret Actions
`RELEASE_PLEASE_TOKEN`, décrit dans [INSTALLATION.md](INSTALLATION.md), est requis pour que ces
événements déclenchent correctement les workflows suivants.

## Déploiement

Le build statique `dist/` reste destiné à O2Switch tant que la migration Node.js n’est pas
autorisée. Le workflow de production reconstruira le tag,
ouvrira temporairement l’accès SSH du runner via l’API cPanel, puis synchronisera `dist/`.
Il reste inopérant tant que les secrets documentés dans [INSTALLATION.md](INSTALLATION.md)
ne sont pas ajoutés à l’environnement GitHub `production`.

## Sécurité

Ne signalez jamais une vulnérabilité dans une issue publique. Consultez
[SECURITY.md](SECURITY.md) pour utiliser le canal privé de GitHub. Aucun secret ne doit être
placé dans le code ou dans une variable `VITE_*`, car ces variables sont exposées au navigateur.

## Licence

Le code est distribué sous licence [GNU AGPL v3.0](LICENSE). Les informations de copyright
et l’URL du dépôt officiel sont indiquées dans [NOTICE](NOTICE).
