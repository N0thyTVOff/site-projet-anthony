// @vitest-environment node

import { describe, expect, it } from "vitest";
import type { ProjectPresentationPolicy } from "../src/content/project-presentation";
import { projectFixture } from "../src/test/project-fixture";
import type { ProjectCatalogResult } from "./projects";
import { resolveProjectRoute } from "./project-routes";

const catalog: ProjectCatalogResult = {
  projects: [projectFixture()],
  synchronizedAt: "2026-08-08T00:00:00.000Z",
  freshness: "fresh",
};
const policy: ProjectPresentationPolicy = {
  excludedSlugs: [],
  renamedSlugs: {},
};

describe("project page routes", () => {
  it("résout l’accueil et le catalogue depuis le même instantané", () => {
    expect(resolveProjectRoute("/", catalog, policy)).toMatchObject({
      kind: "render",
      status: 200,
      pageData: { kind: "home", projects: [{ slug: "prepatrack" }] },
    });
    expect(resolveProjectRoute("/projets", catalog, policy)).toMatchObject({
      kind: "render",
      status: 200,
      pageData: { kind: "catalog", freshness: "fresh" },
    });
  });

  it("rend une page générique pour le slug canonique", () => {
    expect(resolveProjectRoute("/projets/prepatrack", catalog, policy)).toMatchObject({
      kind: "render",
      status: 200,
      pageData: { kind: "project", project: { name: "PrepaTrack" } },
    });
  });

  it("redirige définitivement la casse, la barre finale et le catalogue", () => {
    expect(resolveProjectRoute("/projets/PREPatrack", catalog, policy)).toEqual({
      kind: "redirect",
      status: 308,
      location: "/projets/prepatrack",
    });
    expect(resolveProjectRoute("/projets/prepatrack/", catalog, policy)).toEqual({
      kind: "redirect",
      status: 308,
      location: "/projets/prepatrack",
    });
    expect(resolveProjectRoute("/projets/", catalog, policy)).toEqual({
      kind: "redirect",
      status: 308,
      location: "/projets",
    });
  });

  it("redirige un ancien nom uniquement vers un projet public existant", () => {
    const renamedPolicy = { ...policy, renamedSlugs: { "ancien-nom": "prepatrack" } };
    expect(resolveProjectRoute("/projets/ANCIEN-NOM", catalog, renamedPolicy)).toEqual({
      kind: "redirect",
      status: 308,
      location: "/projets/prepatrack",
    });
    expect(
      resolveProjectRoute("/projets/orphelin", catalog, {
        ...policy,
        renamedSlugs: { orphelin: "absent" },
      }),
    ).toMatchObject({ kind: "render", status: 404 });
  });

  it("exclut un dépôt du catalogue et retourne une vraie 404", () => {
    const excludedPolicy = { ...policy, excludedSlugs: ["PREPATRACK"] };
    expect(resolveProjectRoute("/projets", catalog, excludedPolicy)).toMatchObject({
      pageData: { projects: [] },
    });
    expect(
      resolveProjectRoute("/projets/prepatrack", catalog, excludedPolicy),
    ).toMatchObject({ kind: "render", status: 404, pageData: { kind: "not-found" } });
  });

  it("refuse les slugs absents ou mal encodés", () => {
    expect(resolveProjectRoute("/projets/inconnu", catalog, policy)).toMatchObject({
      status: 404,
    });
    expect(resolveProjectRoute("/projets/%E0%A4%A", catalog, policy)).toMatchObject({
      status: 404,
    });
    expect(resolveProjectRoute("/projets/a%2Fb", catalog, policy)).toMatchObject({
      status: 404,
    });
  });
});
