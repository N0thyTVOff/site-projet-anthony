import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { projectFixture } from "./test/project-fixture";
import { SiteRouter } from "./SiteRouter";

const primaryProject = projectFixture();
const projects = [
  primaryProject,
  projectFixture({
    slug: "outil-python",
    name: "Outil Python",
    description: "Un assistant en ligne de commande.",
    repositoryUrl: "https://github.com/N0thyTVOff/outil-python",
    primaryLanguage: "Python",
    languages: [{ name: "Python", bytes: 500 }],
    tags: ["cli"],
    starsCount: 8,
    updatedAt: "2026-07-01T00:00:00.000Z",
  }),
];
const metadata = {
  synchronizedAt: "2026-08-08T00:00:00.000Z",
  freshness: "fresh" as const,
};

describe("SiteRouter", () => {
  it("affiche l’accueil avec les projets synchronisés", () => {
    render(
      <SiteRouter pathname="/" pageData={{ kind: "home", projects, ...metadata }} />,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Des idées brutes",
    );
    expect(screen.getByRole("heading", { name: "Outil Python" })).toBeVisible();
    expect(
      screen.getByRole("link", { name: /Explorer tout le catalogue/i }),
    ).toHaveAttribute("href", "/projets");
  });

  it("recherche, filtre et trie le catalogue au clavier", () => {
    render(
      <SiteRouter
        pathname="/projets"
        pageData={{ kind: "catalog", projects, ...metadata }}
      />,
    );
    expect(screen.getByText("2 projets affichés")).toBeVisible();

    fireEvent.change(screen.getByRole("searchbox", { name: "Rechercher" }), {
      target: { value: "assistant" },
    });
    expect(screen.getByText("1 projet affiché")).toBeVisible();
    expect(screen.getByRole("heading", { name: "Outil Python" })).toBeVisible();

    fireEvent.change(screen.getByLabelText("Langage"), {
      target: { value: "TypeScript" },
    });
    expect(
      screen.getByRole("heading", { name: "Aucun projet ne correspond." }),
    ).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Effacer les filtres" }));
    expect(screen.getByText("2 projets affichés")).toBeVisible();

    fireEvent.change(screen.getByLabelText("Trier par"), {
      target: { value: "stars" },
    });
    const projectHeadings = screen.getAllByRole("heading", { level: 3 });
    expect(projectHeadings[0]).toHaveTextContent("Outil Python");
  });

  it("rend la page complète d’un projet générique", () => {
    render(
      <SiteRouter
        pathname="/projets/prepatrack"
        pageData={{ kind: "project", project: primaryProject, ...metadata }}
      />,
    );
    expect(screen.getByRole("heading", { name: "PrepaTrack" })).toBeVisible();
    expect(
      screen.getByRole("link", { name: /Consulter le code sur GitHub/i }),
    ).toHaveAttribute("href", "https://github.com/N0thyTVOff/PrepaTrack");
    expect(screen.getByText("AGPL-3.0")).toBeVisible();
    expect(screen.getAllByText("TypeScript")).toHaveLength(2);
  });

  it("signale les données périmées et un catalogue vide", () => {
    const { unmount } = render(
      <SiteRouter
        pathname="/projets"
        pageData={{ kind: "catalog", projects, ...metadata, freshness: "stale" }}
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("temporairement indisponible");

    unmount();
    render(
      <SiteRouter
        pathname="/projets"
        pageData={{ kind: "catalog", projects: [], ...metadata }}
      />,
    );
    expect(
      screen.getByRole("heading", { name: "Aucun projet public pour le moment." }),
    ).toBeVisible();
  });

  it("rend les états indisponible et introuvable", () => {
    const { rerender } = render(
      <SiteRouter pathname="/projets" pageData={{ kind: "unavailable" }} />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Impossible de charger");

    rerender(<SiteRouter pathname="/projets/inconnu" pageData={{ kind: "not-found" }} />);
    expect(
      screen.getByRole("heading", { name: "Cette page n’existe pas." }),
    ).toBeVisible();
  });
});
