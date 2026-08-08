// @vitest-environment node

import { describe, expect, it } from "vitest";
import { createProjectEditorialRegistry } from "./project-editorial";

describe("project editorial registry", () => {
  it("valide un enrichissement complet", () => {
    expect(
      createProjectEditorialRegistry({
        prepatrack: {
          status: "en cours",
          featured: true,
          overview: "Présentation du projet.",
          motivation: "Répondre à un besoin concret.",
          context: "Projet personnel public.",
          audience: "Préparateurs de commandes.",
          features: [{ title: "Suivi", description: "Suit les étapes utiles." }],
          lessonsLearned: ["Tester tôt sur mobile."],
          media: [
            {
              kind: "image",
              url: "https://images.example.com/prepatrack.webp",
              alt: "Écran principal de PrepaTrack",
            },
            {
              kind: "video",
              url: "https://videos.example.com/demo.mp4",
              title: "Démonstration",
              captionsUrl: "https://videos.example.com/demo-fr.vtt",
            },
          ],
          installation: {
            command: "npm install",
            steps: ["Installer Node.js."],
            compatibility: ["Windows"],
          },
          roadmap: [{ title: "Publier une version", status: "prévu" }],
          knownIssues: [
            {
              title: "Synchronisation lente",
              url: "https://github.com/N0thyTVOff/PrepaTrack/issues/1",
            },
          ],
          relatedRepositories: ["site-projet-anthony"],
          demoUrl: "https://prepatrack.example.com/",
          documentationUrl: "https://docs.example.com/prepatrack",
          noIndex: false,
          aliases: ["ancien-prepatrack"],
        },
      }),
    ).toMatchObject({ prepatrack: { featured: true, status: "en cours" } });
  });

  it.each([
    [{ "Nom Invalide": {} }, "nom de dépôt GitHub en minuscules"],
    [{ prepatrack: { status: "abandonné" } }, "statut doit être"],
    [{ prepatrack: { demoUrl: "javascript:alert(1)" } }, "URL HTTPS"],
    [
      {
        prepatrack: {
          media: [{ kind: "image", url: "https://example.com/image.webp", alt: "" }],
        },
      },
      "texte non vide",
    ],
    [{ prepatrack: { features: [] } }, "omis plutôt que laissé vide"],
    [{ prepatrack: { excluded: true, featured: true } }, "ne peut pas être mis en avant"],
    [{ prepatrack: { propriétéInconnue: true } }, "propriété inconnue"],
  ])("refuse une entrée invalide avec son chemin", (value, expectedMessage) => {
    expect(() => createProjectEditorialRegistry(value)).toThrow(expectedMessage);
  });

  it("refuse les alias ambigus entre deux dépôts", () => {
    expect(() =>
      createProjectEditorialRegistry({
        prepatrack: { aliases: ["ancien-nom"] },
        "site-projet-anthony": { aliases: ["ancien-nom"] },
      }),
    ).toThrow("entre en conflit");
  });
});
