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

Pour masquer volontairement un dépôt public, ajoutez son slug à `excludedProjectSlugs` dans
`src/content/project-presentation.ts`. Pour conserver une ancienne URL après un renommage,
ajoutez l’association dans `renamedProjectSlugs` :

```ts
export const renamedProjectSlugs = {
  "ancien-nom": "nouveau-nom",
};
```

La cible doit être un dépôt public éligible au moment de la requête ; sinon l’ancienne URL reste
une `404`. Toute modification de ces règles doit recevoir un test de route correspondant.

La fiche projet utilise `ProjectDetails`, défini dans `src/types/project-details.ts`. Ses données
enrichies sont optionnelles : ne créez pas de tableau vide, de compteur fictif ou de texte de
remplissage pour forcer l’apparition d’une section. Une vidéo doit toujours fournir une piste de
sous-titres française et une image informative doit posséder un texte alternatif pertinent.

Le build produit deux sorties non versionnées :

- `dist/` pour le client statique actuel ;
- `server-dist/` pour le futur processus Node.js.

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
