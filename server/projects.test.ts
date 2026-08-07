// @vitest-environment node

import { describe, expect, it } from "vitest";
import type { ProjectSummary } from "../src/types/api";
import { findProject, presentableProjects, renamedProjectSlug } from "./projects";

describe("project API data", () => {
  it("retrouve un projet sans tenir compte de la casse", () => {
    const project = { slug: "prepatrack", name: "PrepaTrack" } as ProjectSummary;
    expect(findProject("PREPATRACK", [project])?.name).toBe("PrepaTrack");
    expect(findProject("inconnu", [project])).toBeUndefined();
  });

  it("applique les exclusions éditoriales sans modifier la source", () => {
    const projects = [
      { slug: "prepatrack", name: "PrepaTrack" },
      { slug: "interne", name: "Interne" },
    ] as ProjectSummary[];
    expect(
      presentableProjects(projects, {
        excludedSlugs: ["INTERNE"],
        renamedSlugs: {},
      }),
    ).toEqual([projects[0]]);
    expect(projects).toHaveLength(2);
  });

  it("retrouve une redirection éditoriale sans tenir compte de la casse", () => {
    const policy = {
      excludedSlugs: [],
      renamedSlugs: { "Ancien-Nom": "Nouveau-Nom" },
    };
    expect(renamedProjectSlug("ANCIEN-NOM", policy)).toBe("nouveau-nom");
    expect(renamedProjectSlug("absent", policy)).toBeUndefined();
  });
});
