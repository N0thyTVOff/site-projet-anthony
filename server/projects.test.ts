// @vitest-environment node

import { describe, expect, it } from "vitest";
import type { ProjectSummary } from "../src/types/api";
import { projectFixture } from "../src/test/project-fixture";
import {
  findProject,
  mergeProjectEditorial,
  presentableProjects,
  renamedProjectSlug,
} from "./projects";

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

  it("applique uniquement les surcharges éditoriales explicites", () => {
    const project = projectFixture({ featured: false, homepageUrl: null });
    const related = projectFixture({
      name: "site-projet-anthony",
      slug: "site-projet-anthony",
      description: "Portfolio public.",
    });
    const policy = {
      excludedSlugs: [],
      renamedSlugs: {},
      editorialEntries: {
        prepatrack: {
          status: "en cours" as const,
          featured: true,
          overview: "Une présentation maîtrisée.",
          motivation: "Résoudre un besoin réel.",
          relatedRepositories: ["site-projet-anthony"],
          demoUrl: "https://prepatrack.example.com/",
          noIndex: true,
        },
      },
    };

    expect(presentableProjects([project, related], policy)[0]).toMatchObject({
      status: "en cours",
      featured: true,
      homepageUrl: "https://prepatrack.example.com/",
      description: project.description,
    });
    expect(mergeProjectEditorial(project, [project, related], policy)).toMatchObject({
      overview: "Une présentation maîtrisée.",
      motivation: "Résoudre un besoin réel.",
      noIndex: true,
      relatedProjects: [
        {
          name: "site-projet-anthony",
          slug: "site-projet-anthony",
          description: "Portfolio public.",
        },
      ],
    });
  });

  it("conserve les données GitHub lorsqu’aucune entrée éditoriale n’existe", () => {
    const project = projectFixture();
    expect(
      mergeProjectEditorial(project, [project], {
        excludedSlugs: [],
        renamedSlugs: {},
        editorialEntries: {},
      }),
    ).toEqual(project);
  });
});
