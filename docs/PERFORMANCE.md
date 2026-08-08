# Accessibilité, performance et résilience

## Contrôles automatisés

`npm run quality` vérifie les liens locaux, les contrats HTTP et SEO, puis les budgets de la build.
`npm run test:e2e` reconstruit le site et exécute les scénarios Playwright sur un viewport mobile.
L’API GitHub est simulée dans le navigateur afin que les résultats ne dépendent ni du réseau ni du
quota GitHub.

Avant la première exécution locale, installer le navigateur correspondant à la version verrouillée :

```bash
npx playwright install chromium
npm run test:e2e
```

Les scénarios couvrent le parcours catalogue → projet → release, la navigation clavier, la
réduction des animations, une panne GitHub sans boucle de requêtes, les erreurs console, LCP, CLS
et les règles WCAG A/AA détectables automatiquement par axe. L’audit automatique complète, mais ne
remplace pas, une vérification humaine au clavier et avec un lecteur d’écran.

## Budgets de production

Les tailles sont mesurées après `npm run build`. Les budgets compressés utilisent gzip.

| Ressource                      | Budget maximal |
| ------------------------------ | -------------- |
| Modèle HTML                    | 10 Kio         |
| Entrée JavaScript              | 70 Kio         |
| Chaque morceau de route        | 20 Kio         |
| JavaScript total               | 90 Kio         |
| CSS total                      | 10 Kio         |
| Chaque image                   | 350 Kio        |
| Images totales                 | 600 Kio        |
| HTML SSR représentatif brut    | 120 Kio        |
| Largest Contentful Paint local | 2 500 ms       |
| Cumulative Layout Shift local  | 0,1            |

Ces limites empêchent une régression franche ; elles ne remplacent pas les mesures de terrain. Les
métriques navigateur sont collectées sur Chromium avec un profil mobile Pixel 5, sans latence
artificielle. Toute évolution des budgets doit être justifiée dans la pull request qui la modifie.

## Stratégie de chargement

Le serveur importe toutes les routes de façon synchrone pour garantir un HTML initial complet. Le
client charge séparément l’accueil, le catalogue, la fiche projet et les pages d’état, puis hydrate
le contenu déjà présent. Les listes ne contiennent que les résumés GitHub ; releases et activité ne
sont envoyées que sur une fiche.

Les images de contenu possèdent une taille intrinsèque, utilisent le chargement différé et le
décodage asynchrone. Les vidéos ne sont téléchargées qu’après une action de l’utilisateur. L’image
sociale générale est limitée à 1200 × 630 pixels et les cartes projet sont générées à cette taille.

## Vérifications manuelles avant production

1. parcourir accueil, catalogue, projet et 404 sans souris ;
2. vérifier les focus visibles et l’ordre des titres ;
3. activer la réduction des animations du système ;
4. désactiver JavaScript et confirmer que le contenu essentiel SSR reste lisible ;
5. simuler une indisponibilité GitHub et vérifier l’absence de page blanche ;
6. contrôler les contrastes et les libellés avec un outil d’accessibilité ;
7. vérifier l’absence d’erreur console sur un viewport mobile.
