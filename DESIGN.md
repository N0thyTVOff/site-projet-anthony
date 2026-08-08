---
name: "Anthony Viani — Carte des trajectoires"
description: "Un portfolio-itinéraire sur papier cartographique, guidé par un tracé violet et des contrôles numérotés."
colors:
  ink: "#28221c"
  muted: "#625b50"
  paper: "#f5f1e4"
  paper-strong: "#fffdf5"
  paper-muted: "#e9e3d2"
  line: "rgba(69, 52, 37, 0.32)"
  line-strong: "rgba(69, 52, 37, 0.62)"
  route-purple: "#67248f"
  route-purple-deep: "#45155f"
  route-purple-soft: "#e7d8ee"
  terrain-olive: "#718557"
  terrain-ochre: "#d9ad38"
  terrain-blue: "#4d8fa9"
  terrain-brown: "#8b5e34"
  danger: "#8d2f2f"
typography:
  display:
    fontFamily: "Barlow Condensed, sans-serif"
    fontSize: "clamp(3.5rem, 8vw, 6rem)"
    fontWeight: 600
    lineHeight: 0.88
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Barlow Condensed, sans-serif"
    fontSize: "clamp(2.8rem, 6vw, 5rem)"
    fontWeight: 600
    lineHeight: 0.94
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Barlow Condensed, sans-serif"
    fontSize: "clamp(1.6rem, 3vw, 2.3rem)"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Source Sans 3, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.65
    letterSpacing: "normal"
  label:
    fontFamily: "Barlow Condensed, sans-serif"
    fontSize: "0.8rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.04em"
rounded:
  square: "0"
  circle: "50%"
spacing:
  xs: "0.45rem"
  sm: "0.8rem"
  md: "1rem"
  lg: "1.5rem"
  xl: "2rem"
  section: "clamp(5rem, 10vw, 9rem)"
components:
  button-primary:
    backgroundColor: "{colors.route-purple}"
    textColor: "{colors.paper-strong}"
    typography: "{typography.label}"
    rounded: "{rounded.square}"
    padding: "0 1.2rem"
    height: "50px"
  button-primary-hover:
    backgroundColor: "{colors.route-purple-deep}"
    textColor: "{colors.paper-strong}"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.square}"
    padding: "0 1.2rem"
    height: "50px"
  control-number:
    backgroundColor: "{colors.paper-strong}"
    textColor: "{colors.route-purple}"
    typography: "{typography.label}"
    rounded: "{rounded.circle}"
    size: "3.2rem"
  tag:
    backgroundColor: "rgba(255, 253, 245, 0.68)"
    textColor: "{colors.muted}"
    typography: "{typography.label}"
    rounded: "{rounded.square}"
    padding: "0.35rem 0.55rem"
  field:
    backgroundColor: "{colors.paper-strong}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.square}"
    padding: "0 0.8rem"
    height: "48px"
---

# Design System: Anthony Viani — Carte des trajectoires

## Overview

**Creative North Star: "L’atlas de terrain personnel"**

Le système transforme le portfolio d’Anthony en itinéraire public : une feuille cartographique ivoire, des encres de terrain et une surimpression violette relient identité, démarche et projets concrets. Il doit paraître personnel, curieux, précis et ouvert, avec la matérialité calme d’une carte que l’on consulte plutôt que le vernis d’un produit logiciel générique.

La densité vient des lignes, légendes, numéros et métadonnées, jamais d’une accumulation de panneaux. Le tracé donne le mouvement et le violet donne la direction ; les contenus gardent une hiérarchie franche, de grandes respirations et des longueurs de lecture maîtrisées. Le système refuse la grille uniforme de cartes, l’univers sombre néon, les codes crypto ou gamer et l’interface corporate impersonnelle.

**Key Characteristics:**

- Papier cartographique ivoire texturé, soutenu par des encres topographiques olive, ocre, bleue et brune.
- Tracé violet continu, contrôles circulaires numérotés et règles fines comme vocabulaire de navigation.
- Titres condensés, directs et très présents, associés à un texte courant calme et lisible.
- Surfaces plates et carrées ; la hiérarchie repose sur le contraste, les bordures et la superposition tonale.
- Parcours responsive préservant la narration de 01 à 04 jusqu’à 320 px.

## Colors

La palette oppose la chaleur sourde du papier et des encres de terrain à un violet de parcours rare, saturé et immédiatement directionnel.

### Primary

- **Violet de parcours** : matérialise la route, les contrôles, les actions principales, la sélection et le focus.
- **Violet d’orientation profond** : porte les liens éditoriaux et les libellés nécessitant plus de contraste.

### Secondary

- **Olive topographique** : encre de végétation et de terrain, réservée aux fonds cartographiques et détails illustratifs.
- **Ocre de relief** : repère chaud du terrain et base des états d’information ambrés.

### Tertiary

- **Bleu hydrographique** : encre cartographique secondaire, jamais concurrente du tracé actif.
- **Brun de courbe** : ancre les reliefs, les lignes et la matérialité imprimée.

### Neutral

- **Encre charbon** : texte principal et icônes.
- **Encre atténuée** : paragraphes, métadonnées et informations secondaires.
- **Papier ivoire** : fond continu de la page.
- **Papier blanc chaud** : contrôles, cellules et halos de lisibilité posés sur la carte.
- **Papier vieilli** : arrière-plan extérieur, code et surfaces secondaires.
- **Trait brun translucide** : séparateurs légers.
- **Trait brun soutenu** : contours structurants et grilles à joint d’un pixel.
- **Violet lavé** : survol de ligne, squelette et jauges inactives.
- **Rouge de signal** : erreurs uniquement.

### Named Rules

**The Purple Route Rule.** Le violet signale un trajet, une action ou un état actif ; il ne devient jamais un remplissage décoratif de masse.

**The Terrain Ink Rule.** Olive, ocre, bleu et brun appartiennent au terrain ou à l’information spécialisée ; ils ne remplacent pas le violet comme voix interactive.

## Typography

**Display Font:** Barlow Condensed (avec repli sans-serif), auto-hébergée en graisses 500, 600 et 700.

**Body Font:** Source Sans 3 (avec repli sans-serif), auto-hébergée en axe de graisse 400 à 700.

**Character:** Barlow Condensed évoque les légendes et numéros d’une carte technique sans perdre la chaleur personnelle du récit. Source Sans 3 ralentit ce rythme pour les explications, les descriptions et les contenus longs.

### Hierarchy

- **Display** (600, fluide de 3,5 à 6 rem, interligne 0,88) : nom d’Anthony et titres de page, avec une largeur volontairement courte.
- **Headline** (600, fluide de 2,8 à 5 rem, interligne 0,94) : grands jalons de section.
- **Title** (600, fluide de 1,6 à 2,3 rem, interligne 1) : projets, fonctionnalités et sous-sections.
- **Body** (400 à 700, base 1 rem, interligne 1,65 à 1,75) : texte explicatif, limité en général à 48–68 caractères par ligne.
- **Label** (600 à 700, 0,78 à 1,2 rem, approche 0,03 à 0,04 em, capitales) : navigation, statuts, contrôles, tags et métadonnées.

### Named Rules

**The Legend Voice Rule.** Réserver les capitales condensées aux libellés courts ; ne jamais composer un paragraphe ou une explication longue comme une légende.

## Layout

Le premier écran est un terrain plein écran, plafonné à 820 px, avec un en-tête fin de 78 px et une scène interne large de 1320 px. L’identité part du contrôle 01, puis la ligne violette traverse la carte vers 02, 03 et 04. Les sections de contenu reviennent à un axe de 1180 px, avec des séparations horizontales et un rythme vertical fluide de 5 à 9 rem.

Les compositions de contenu utilisent des grilles asymétriques : titre large face à une colonne explicative plus étroite, détails projet en 0,7/1,3 et données en cellules jointives. Les listes de projets sont des lignes éditoriales adaptatives, non des tuiles identiques. Les paragraphes importants restent entre 48 et 68 caractères.

À 1050 px, la légende du héros disparaît et les tags des lignes projet sont temporairement masqués. À 860 px, l’en-tête passe sur deux rangées, les grilles majeures deviennent monocolonnes et le tracé du héros est recadré plutôt que supprimé. À 560 px, les gouttières passent à 1 rem, la marque conserve son compas mais masque le nom, les contrôles rétrécissent, les actions s’empilent et les tags réapparaissent dans les projets empilés. La largeur minimale prise en charge est 320 px.

**The Continuous Route Rule.** À chaque largeur, conserver un lien visuel entre le contrôle 01, l’identité et l’action principale ; recadrer le trajet avant d’en abandonner la grammaire.

## Elevation & Depth

Le système est plat par défaut et n’utilise aucun `box-shadow`. La profondeur vient des textures de terrain, des voiles de papier translucides, des bordures, des grilles à joint d’un pixel et de la superposition du tracé. Les halos de texte blanc chaud sont admis uniquement dans le héros pour maintenir la lecture sur la carte ; le portrait emploie un anneau de papier, pas une ombre portée.

### Named Rules

**The Printed Plane Rule.** Une surface au repos reste sur le même plan que la feuille ; bordures, tons et espacements suffisent à l’organiser.

## Shapes

Les surfaces fonctionnelles, champs, boutons, tags, cartes média et cellules gardent des angles droits. Le cercle est réservé aux contrôles de parcours, points de statut, avatars et marques de repérage. Les bordures structurantes font 1 px ; les contrôles de route emploient un trait violet de 3 à 5 px. Les flèches conservent des terminaisons carrées et une géométrie angulaire.

**The Control Circle Rule.** Chaque cercle doit signifier un point, une personne ou une étape ; ne pas arrondir les conteneurs pour simplement adoucir l’interface.

## Components

### Buttons

Les boutons sont francs, rectangulaires et typographiés comme des légendes.

- **Shape:** angles droits, hauteur minimale de 50 px et trait violet de 1 px.
- **Primary:** fond violet de parcours, texte blanc chaud, padding horizontal de 1,2 rem.
- **Hover / Focus:** fond violet profond ; tout focus visible reçoit un contour violet de 3 px décalé de 4 px.
- **Secondary / Ghost:** fond transparent et texte charbon, avec le même basculement violet profond au survol.

### Chips

- **Style:** papier blanc chaud translucide, texte atténué, trait brun soutenu et capitales condensées compactes.
- **State:** les statuts importants passent au violet profond avec un contour violet ; aucun rayon n’est ajouté.

### Cards / Containers

- **Corner Style:** angles droits.
- **Background:** papier blanc chaud ou voile chaud translucide.
- **Shadow Strategy:** aucune ombre ; séparation par traits et contraste tonal.
- **Border:** trait brun soutenu de 1 px, souvent assemblé en grille avec un joint de 1 px.
- **Internal Padding:** de 1,1 à 1,5 rem pour les cellules et panneaux.

Les projets de la page d’accueil sont des lignes à cinq zones — contrôle, nom, description, tags, lien — dont le fond se teinte légèrement au survol ou au focus interne. Sur mobile, elles deviennent une pile lisible et récupèrent leurs tags.

### Inputs / Fields

- **Style:** champ carré de 48 px minimum, papier blanc chaud, texte Source Sans 3 et trait brun soutenu.
- **Focus:** contour global violet de 3 px, décalé de 4 px ; ne pas dépendre du changement de couleur seul.
- **Error / Disabled:** le rouge de signal reste réservé aux erreurs ; conserver lisibilité et structure de bordure dans les états indisponibles.

### Navigation

La navigation utilise des capitales condensées, un espacement mesuré et des liens sans panneau. Le survol et le focus passent au violet avec un soulignement fin décalé. Sous 860 px, les liens occupent une seconde rangée répartie sur toute la largeur ; sous 560 px, le compas suffit à identifier la marque.

### Course Action

L’action héro est un segment de route : rectangle bordé de violet, contrôle circulaire interne, liaison horizontale vers le parcours et pointe directionnelle. Son mouvement est une variation de couleur de 180 ms, non un déplacement spectaculaire.

### Numbered Controls

Les contrôles 01 à 04 sont des cercles de papier à bord violet épais. Ils ordonnent le récit — identité, projets, démarche, journal — et doivent rester cohérents dans le héros, les titres de section et les lignes projet.

### Motion and Accessibility

Le tracé se révèle en 1,65 s avec une décélération marquée ; les survols de composant durent 180 ms. Les indicateurs de chargement tournent en 0,9 s et les squelettes pulsent en 1,4 s. Avec `prefers-reduced-motion: reduce`, animations et transitions sont ramenées à 0,01 ms, une seule itération, et le tracé est immédiatement visible. Un lien d’évitement apparaît au focus, toutes les cibles interactives possèdent un focus visible et les icônes décoratives restent cachées aux technologies d’assistance.

## Do's and Don'ts

### Do:

- **Do** faire du tracé violet et des contrôles numérotés le fil conducteur des parcours importants.
- **Do** employer des règles fines, des cellules jointives et des aplats de papier pour structurer l’information sans ombre.
- **Do** réserver Barlow Condensed aux titres et libellés courts, puis Source Sans 3 aux contenus à lire.
- **Do** vérifier chaque composition à 320 px, au clavier et avec la réduction des animations activée.
- **Do** présenter les projets comme des preuves publiques et lisibles, avec leurs vrais statuts et métadonnées.

### Don't:

- **Don't** transformer le portfolio en grille générique de cartes arrondies et surélevées.
- **Don't** réintroduire un thème sombre néon, une esthétique terminal, crypto, gamer ou corporate impersonnelle.
- **Don't** utiliser les encres de terrain comme accents interactifs concurrents du violet.
- **Don't** multiplier les cercles décoratifs : chaque cercle doit conserver une fonction de contrôle ou de repère.
- **Don't** laisser la métaphore cartographique réduire le contraste, masquer l’identité ou éloigner l’action principale.
