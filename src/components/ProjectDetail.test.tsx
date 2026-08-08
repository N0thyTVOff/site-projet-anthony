import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { projectFixture } from "../test/project-fixture";
import type { ProjectDetails } from "../types/project-details";
import { ProjectDetail, ProjectDetailPreview } from "./ProjectDetail";

const richProject: ProjectDetails = {
  ...projectFixture(),
  overview:
    "PrepaTrack aide à suivre une préparation de commandes sans dépendre d’une connexion permanente.",
  motivation: "Simplifier un suivi quotidien concret.",
  context: "Une expérimentation personnelle menée en conditions réelles.",
  audience: "Les personnes qui préparent et suivent des commandes.",
  homepageUrl: "https://prepatrack.example.com/",
  features: [
    {
      title: "Fonctionnement hors ligne",
      description: "Les données utiles restent disponibles sur l’appareil.",
    },
    {
      title: "Suivi rapide",
      description: "Les étapes importantes sont accessibles sans navigation complexe.",
    },
  ],
  media: [
    {
      kind: "image",
      url: "https://images.example.com/prepatrack.webp",
      alt: "Tableau de suivi de PrepaTrack",
      caption: "Le tableau principal du projet.",
    },
    {
      kind: "video",
      url: "https://videos.example.com/prepatrack.mp4",
      title: "Démonstration de PrepaTrack",
      captionsUrl: "https://videos.example.com/prepatrack-fr.vtt",
    },
  ],
  releaseStatus: "published",
  releases: [
    {
      id: 12,
      name: "Version 1.2.0",
      tagName: "v1.2.0",
      publishedAt: "2026-08-07T12:00:00.000Z",
      notesHtml:
        "<p>Amélioration du suivi hors ligne et corrections d’accessibilité.</p>",
      url: "https://github.com/N0thyTVOff/PrepaTrack/releases/tag/v1.2.0",
      prerelease: false,
      author: {
        login: "N0thyTVOff",
        profileUrl: "https://github.com/N0thyTVOff",
      },
      assets: [
        {
          name: "app.zip",
          url: "https://github.com/N0thyTVOff/PrepaTrack/releases/download/v1.2.0/app.zip",
          size: 2048,
          downloadCount: 4,
        },
      ],
    },
    {
      id: 11,
      name: "Version 1.1.0",
      tagName: "v1.1.0-beta.1",
      publishedAt: "2026-08-01T12:00:00.000Z",
      notesHtml: "<p>Première préversion publique.</p>",
      url: "https://github.com/N0thyTVOff/PrepaTrack/releases/tag/v1.1.0-beta.1",
      prerelease: true,
      author: {
        login: "N0thyTVOff",
        profileUrl: "https://github.com/N0thyTVOff",
      },
      assets: [],
    },
  ],
  recentActivity: [
    {
      id: "event-1",
      label: "2 commits publiés",
      occurredAt: "2026-08-08T12:00:00.000Z",
      actor: "N0thyTVOff",
      actorUrl: "https://github.com/N0thyTVOff",
      url: "https://github.com/N0thyTVOff/PrepaTrack",
    },
  ],
  installation: {
    command: "npm install && npm run dev",
    steps: ["Installer Node.js.", "Lancer la commande dans le dépôt."],
    compatibility: ["Windows", "Linux", "Navigateur moderne"],
  },
  contributors: [
    {
      login: "N0thyTVOff",
      profileUrl: "https://github.com/N0thyTVOff",
      avatarUrl: "https://avatars.githubusercontent.com/u/1?v=4",
    },
  ],
  roadmap: [{ title: "Ajouter les statistiques", status: "prévu" }],
  lessonsLearned: ["Valider les parcours essentiels avant d’ajouter des options."],
  knownIssues: [
    {
      title: "Synchronisation lente sur certains appareils",
      url: "https://github.com/N0thyTVOff/PrepaTrack/issues/1",
    },
  ],
  relatedProjects: [
    {
      name: "Codex Manager",
      slug: "codex-manager",
      description: "Un autre outil construit par Anthony.",
    },
  ],
  documentationUrl: "https://docs.example.com/prepatrack",
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("ProjectDetail", () => {
  it("affiche toutes les sections renseignées avec une hiérarchie unique", () => {
    render(<ProjectDetailPreview project={richProject} />);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { name: "PrepaTrack" })).toBeVisible();
    expect(
      screen.getByRole("navigation", { name: "Sommaire de la fiche projet" }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Ce que le projet permet de faire." }),
    ).toBeVisible();
    expect(screen.getByRole("heading", { name: "Pourquoi ce projet." })).toBeVisible();
    expect(screen.getByText("Simplifier un suivi quotidien concret.")).toBeVisible();
    expect(
      screen.getByRole("img", { name: "Tableau de suivi de PrepaTrack" }),
    ).toBeVisible();
    expect(screen.getByLabelText("Démonstration de PrepaTrack")).toBeVisible();
    expect(screen.getByRole("heading", { name: "Version 1.2.0" })).toBeVisible();
    expect(screen.getByRole("link", { name: /app.zip/i })).toBeVisible();
    expect(screen.getByText(/Afficher 1 version précédente/i)).toBeVisible();
    expect(screen.getByText("2 commits publiés")).toBeVisible();
    expect(screen.getByLabelText("Commande d’installation")).toHaveTextContent(
      "npm install",
    );
    expect(screen.getAllByText("@N0thyTVOff").length).toBeGreaterThan(0);
    expect(screen.getByRole("heading", { name: "Feuille de route" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Enseignements tirés" })).toBeVisible();
    expect(
      screen.getByRole("link", { name: /Consulter la documentation/i }),
    ).toHaveAttribute("href", "https://docs.example.com/prepatrack");
    expect(screen.getByRole("link", { name: /Codex Manager/i })).toHaveAttribute(
      "href",
      "/projets/codex-manager",
    );
  });

  it("masque les blocs optionnels absents sans afficher de contenu vide", () => {
    render(
      <ProjectDetailPreview
        project={projectFixture({
          name: "codex-manager",
          slug: "codex-manager",
          description: "",
          homepageUrl: null,
          primaryLanguage: null,
          languages: [],
          tags: [],
          license: null,
          pushedAt: null,
        })}
      />,
    );

    expect(screen.getByRole("heading", { name: "codex-manager" })).toBeVisible();
    expect(
      screen.queryByRole("heading", { name: /Ce qui compose/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /Dernière version/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Contributeurs" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Non indiquée")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /Visiter la démonstration/ }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Catalogue synchronisé le")).toBeVisible();
  });

  it.each([
    ["tags_only", "utilise des tags sans publier de release"],
    ["none", "Aucune version GitHub publiée"],
    ["unavailable", "versions sont temporairement indisponibles"],
  ] as const)("affiche l’état de version %s", (releaseStatus, message) => {
    render(
      <ProjectDetailPreview
        project={{ ...projectFixture(), releaseStatus, releases: [] }}
      />,
    );
    expect(screen.getByText(new RegExp(message, "i"))).toBeVisible();
  });

  it.each([
    ["PrepaTrack", "prepatrack"],
    ["codex-manager", "codex-manager"],
    ["site-projet-anthony", "site-projet-anthony"],
  ])("présente %s avec le même composant", (name, slug) => {
    render(
      <ProjectDetailPreview
        project={projectFixture({
          name,
          slug,
          repositoryUrl: `https://github.com/N0thyTVOff/${slug}`,
        })}
      />,
    );
    expect(screen.getByRole("heading", { name })).toBeVisible();
    expect(screen.getByRole("link", { name: /Consulter les issues/i })).toHaveAttribute(
      "href",
      `https://github.com/N0thyTVOff/${slug}/issues`,
    );
  });

  it("affiche un squelette dédié pendant le chargement", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => undefined)),
    );
    render(<ProjectDetail slug="prepatrack" />);
    expect(screen.getByRole("status")).toHaveTextContent("Chargement de la fiche projet");
  });
});
