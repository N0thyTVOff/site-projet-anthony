import { describe, expect, it } from "vitest";
import { render } from "./entry-server";
import { projectFixture } from "./test/project-fixture";

describe("server rendering", () => {
  it("rend l’accueil en HTML", () => {
    const result = render(
      "/",
      {
        kind: "home",
        projects: [projectFixture()],
        synchronizedAt: "2026-08-08T00:00:00.000Z",
        freshness: "fresh",
      },
      200,
    );
    expect(result.status).toBe(200);
    expect(result.html).toContain("Des idées brutes");
  });

  it("rend une page projet en HTML", () => {
    const result = render(
      "/projets/prepatrack",
      {
        kind: "project",
        project: projectFixture(),
        synchronizedAt: "2026-08-08T00:00:00.000Z",
        freshness: "fresh",
      },
      200,
    );
    expect(result.status).toBe(200);
    expect(result.html).toContain("PrepaTrack");
    expect(result.html).toContain("Consulter le code sur GitHub");
    expect(result.html).toContain('aria-label="Fil d’Ariane"');
    expect(result.html).toContain('href="/projets"');
    expect(new TextEncoder().encode(result.html).byteLength).toBeLessThan(120 * 1024);
  });

  it("rend une page 404", () => {
    const result = render("/inconnue", { kind: "not-found" }, 404);
    expect(result.status).toBe(404);
    expect(result.html).toContain("Cette page n’existe pas");
  });
});
