# Produit

<!-- impeccable:product-schema 1 -->

## Platform

web

## Utilisateurs

Le site s’adresse en priorité :

- aux entreprises susceptibles d’avoir besoin d’un des projets d’Anthony ;
- aux investisseurs qui souhaitent comprendre son travail et le potentiel de ses projets ;
- aux professionnels, créateurs et développeurs du même milieu qui pourraient contribuer aux projets ou aider à les faire progresser.

Le grand public et la communauté Twitch peuvent également suivre son parcours, mais ne constituent pas l’audience prioritaire.

## Raison d’être du produit

Le site présente Anthony Viani, ses projets numériques publics, son exploration de l’intelligence artificielle et, à terme, ses retours d’expérience. Une visite réussie doit permettre de découvrir ses projets, de comprendre sa démarche, de suivre son travail et de trouver les moyens de le contacter ou d’échanger avec lui.

## Positionnement

Le portfolio relie une présentation personnelle à un catalogue vivant de réalisations publiques synchronisé depuis GitHub. Il montre ce qu’Anthony construit réellement et l’évolution de ses projets, plutôt qu’une simple liste déclarative de compétences.

## Contexte d’utilisation

Les visiteurs évaluent le profil d’Anthony, parcourent le catalogue, recherchent ou filtrent les projets, consultent leurs fiches détaillées et peuvent poursuivre vers GitHub ou Twitch. Les projets publics éligibles rejoignent automatiquement le catalogue après actualisation du cache serveur.

## Capacités et contraintes

- Page d’accueil présentant Anthony, sa démarche et ses projets.
- Catalogue de dépôts GitHub publics éligibles avec recherche, filtres et tri.
- Fiches projet détaillées avec technologies, activité, ressources et contenu enrichi lorsqu’il existe.
- Liens externes vers GitHub et Twitch.
- Site utilisable au clavier, responsive jusqu’à 320 px et respectueux de la préférence de réduction des animations.
- Aucun projet privé ni renseignement personnel supplémentaire ne doit être publié sans autorisation explicite.
- Aucune base de données, authentification ou API d’exécution supplémentaire sans décision explicite.
- La production reste statique tant que la migration vers le serveur Node.js n’est pas autorisée.
- Une fonctionnalité prévue ne doit jamais être présentée comme déjà disponible.
- Les futurs moyens de contact, critères de conversion et formes de collaboration restent à préciser.

## Engagements de marque

- Le produit porte le nom et l’identité publique d’Anthony Viani.
- Le compte GitHub public de référence est `N0thyTVOff` et le lien Twitch actuel est `Anth_off`.
- La voix reste personnelle, simple, curieuse et transparente sur l’état réel des projets.
- Le contenu s’appuie sur des réalisations et informations publiques vérifiables ; aucune preuve, collaboration ou réussite ne doit être inventée.
- Les autres engagements de marque à long terme restent ouverts et devront être confirmés avant toute transformation majeure de l’identité.

## Éléments de preuve disponibles

- Les dépôts GitHub publics éligibles, leurs métadonnées, langages et activités, récupérés par le serveur dans `server/github/`.
- Le catalogue et les fiches projet dans `src/components/`.
- Le contenu de présentation personnel dans `src/App.tsx`.
- L’aperçu social dans `public/og.png`.
- La documentation publique du produit et de son architecture dans `README.md` et `docs/`.
- Aucun témoignage client, chiffre d’impact, financement, partenariat ou référence commerciale n’est actuellement documenté ; ces éléments ne doivent pas être fabriqués.

## Principes produit

1. Montrer des réalisations concrètes avant de revendiquer des compétences.
2. Aider rapidement les visiteurs professionnels à comprendre l’utilité et le potentiel de chaque projet.
3. Rendre visibles les possibilités de contact, de soutien et de collaboration sans promettre ce qui n’existe pas.
4. Publier uniquement des informations publiques, exactes et autorisées.
5. Préserver une expérience accessible, rapide et compréhensible sur tous les écrans.

## Accessibilité et inclusion

Le site doit rester navigable au clavier, lisible à partir de 320 px et compatible avec la préférence système de réduction des animations. Les liens externes doivent annoncer leur comportement et les contenus vidéo doivent proposer des sous-titres.
