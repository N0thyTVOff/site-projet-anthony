# Développement

## Flux quotidien

1. créer une branche depuis `main` ;
2. effectuer un changement ciblé ;
3. ajouter ou adapter les tests ;
4. exécuter `npm run check` et `npm run audit:prod` ;
5. ouvrir une pull request avec un titre Conventional Commits.

## Exécution locale

`npm run dev` conserve le serveur Vite rapide pour le travail quotidien sur l’interface. Pour
tester le rendu serveur et l’API dans les mêmes conditions que la future application O2Switch :

```bash
npm run build
npm start
```

L’adresse par défaut est `http://127.0.0.1:3000`. Les variables facultatives sont documentées
dans `.env.example`. Node.js ne charge pas automatiquement ce fichier : définissez les valeurs
nécessaires dans l’environnement du processus.

La synchronisation des dépôts publics fonctionne sans jeton en développement, avec la limite
anonyme de GitHub. Pour reproduire la production, utilisez un jeton finement granulé, expirant et
limité à la lecture des métadonnées publiques, dans `GITHUB_API_TOKEN`. Ne placez jamais cette
valeur dans un argument de commande, un fichier suivi ou une variable `VITE_*`.

## Présentation des projets

Les pages ne sont pas créées manuellement. La route `/projets/:slug` utilise le dépôt présent
dans l’instantané GitHub et `/projets` construit automatiquement la liste, les langages et les
filtres.

Les surcharges personnelles sont regroupées dans `src/content/project-editorial.ts`, indexées par
nom de dépôt en minuscules. Ne recopiez pas le nom, la description, les langages ou les compteurs
GitHub : ces données restent synchronisées automatiquement.

```ts
const editorialEntries = {
  "mon-projet": {
    status: "en cours",
    featured: true,
    overview: "Présentation personnelle du projet.",
    motivation: "Pourquoi ce projet existe.",
    features: [
      { title: "Fonction utile", description: "Ce qu’elle apporte réellement." },
    ],
    demoUrl: "https://exemple.fr/",
    documentationUrl: "https://github.com/N0thyTVOff/mon-projet#readme",
    relatedRepositories: ["autre-projet"],
    aliases: ["ancien-nom"],
    noIndex: false,
  },
} as const satisfies ProjectEditorialRegistry;
```

Les champs disponibles couvrent le statut, la mise en avant, la motivation, le contexte, le public
visé, les fonctionnalités, les enseignements, les médias, l’installation, la feuille de route,
les problèmes connus, la démonstration, la documentation et les projets liés. `excluded: true`
retire entièrement le dépôt du portfolio. `noIndex: true` conserve sa page mais ajoute une meta et
un en-tête HTTP `noindex`, tout en la retirant du sitemap. `aliases` génère les redirections depuis
les anciens noms.

Sans `noIndex`, le serveur vérifie aussi qu’un dépôt possède une description ou un contenu
éditorial minimal et une activité GitHub avant de l’indexer. `APP_CANONICAL_ORIGIN` permet de tester
une autre origine HTTPS, mais sa valeur de production doit rester l’URL publique définitive.

La priorité est explicite : une propriété éditoriale renseignée remplace uniquement son équivalent
d’affichage (`status`, `featured` ou `demoUrl`) ; toutes les autres données continuent de venir de
GitHub. Sans entrée, un nouveau dépôt obtient la même page générique qu’auparavant. Un projet lié
est résolu depuis le catalogue et n’est pas affiché s’il est absent ou exclu.

Le registre est validé dès son import, donc pendant le typecheck et le build. Les URLs doivent être
absolues en HTTPS, les images doivent avoir un texte alternatif, les vidéos une piste de
sous-titres, les statuts doivent être connus et les alias ne peuvent pas entrer en conflit. Une
erreur indique le chemin exact de l’entrée à corriger.

La fiche projet utilise `ProjectDetails`, défini dans `src/types/project-details.ts`. Ses données
enrichies sont optionnelles : ne créez pas de tableau vide, de compteur fictif ou de texte de
remplissage pour forcer l’apparition d’une section. Une vidéo doit toujours fournir une piste de
sous-titres française et une image informative doit posséder un texte alternatif pertinent.

Le build produit deux sorties non versionnées :

- `dist/` pour le client statique actuel ;
- `server-dist/` pour le futur processus Node.js.

`npm run check` répète aussi l’activation atomique d’une release Passenger et simule un contrôle de
santé en échec. La simulation doit restaurer la release précédente. Elle ne contacte pas O2Switch
et ne modifie aucun chemin extérieur à son répertoire temporaire.

## Conventions

- TypeScript strict, sans `any` implicite ;
- composants petits et accessibles ;
- contenu durable séparé de la présentation ;
- noms de code en anglais, textes visibles et documentation en français ;
- dépendances ajoutées uniquement lorsqu’une API native ne suffit pas ;
- formatage piloté par Prettier, sans retouches contradictoires.

## Tests

Les fonctions de contenu sont testées unitairement et le rendu principal est vérifié avec
Testing Library. Les routes et réponses serveur utilisent l’environnement Node.js de Vitest et
un serveur HTTP éphémère. Les tests doivent interroger l’interface comme un utilisateur,
notamment par les rôles et noms accessibles. Les seuils de couverture ne doivent pas être
abaissés pour masquer un manque de tests.

## Validation manuelle

Avant une PR visuelle, vérifier au minimum : clavier, focus visible, mobile 320 px, contraste,
réduction des animations et absence d’erreur dans la console.
