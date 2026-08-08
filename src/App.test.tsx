import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { App } from "./App";
import { projectFixture } from "./test/project-fixture";

describe("App", () => {
  it("présente Anthony et son projet public", () => {
    render(
      <App
        initialProjects={{
          projects: [projectFixture()],
          synchronizedAt: "2026-08-08T00:00:00.000Z",
          freshness: "fresh",
        }}
      />,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Des idées brutes",
    );
    expect(screen.getByRole("heading", { name: "PrepaTrack" })).toBeVisible();
    expect(screen.getByRole("link", { name: /Découvrir le projet/i })).toHaveAttribute(
      "href",
      "/projets/prepatrack",
    );
  });

  it("place les projets éditorialement mis en avant en premier", () => {
    render(
      <App
        initialProjects={{
          projects: [
            projectFixture({ name: "Projet récent", slug: "projet-recent" }),
            projectFixture({
              name: "Projet mis en avant",
              slug: "projet-mis-en-avant",
              featured: true,
            }),
          ],
          synchronizedAt: "2026-08-08T00:00:00.000Z",
          freshness: "fresh",
        }}
      />,
    );
    expect(
      screen.getAllByRole("link", { name: /Découvrir le projet/i })[0],
    ).toHaveAttribute("href", "/projets/projet-mis-en-avant");
  });
});
