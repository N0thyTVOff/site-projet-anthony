// @vitest-environment node

import { describe, expect, it } from "vitest";
import {
  isEligibleRepository,
  isValidRepositoryName,
  normalizeRepository,
  parseLanguages,
  parseRepositoryPage,
} from "./normalize";

function repository(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 1,
    name: "PrepaTrack",
    full_name: "N0thyTVOff/PrepaTrack",
    owner: { login: "N0thyTVOff" },
    private: false,
    fork: false,
    archived: false,
    disabled: false,
    visibility: "public",
    html_url: "https://github.com/N0thyTVOff/PrepaTrack",
    homepage: "https://example.com/prepatrack",
    description: "  Une PWA locale.  ",
    language: "TypeScript",
    topics: ["pwa", "typescript"],
    license: {
      key: "agpl-3.0",
      name: "GNU Affero General Public License v3.0",
      spdx_id: "AGPL-3.0",
      url: "https://api.github.com/licenses/agpl-3.0",
    },
    stargazers_count: 5,
    forks_count: 2,
    open_issues_count: 3,
    default_branch: "main",
    created_at: "2026-08-01T00:00:00Z",
    updated_at: "2026-08-07T12:00:00Z",
    pushed_at: "2026-08-08T00:00:00Z",
    ...overrides,
  };
}

describe("GitHub repository normalization", () => {
  it("normalise les métadonnées publiques", () => {
    const parsed = parseRepositoryPage([repository()]);
    expect(parsed).toHaveLength(1);
    expect(isEligibleRepository(parsed[0]!, "N0thyTVOff")).toBe(true);

    const project = normalizeRepository(parsed[0]!, [
      { name: "TypeScript", bytes: 900 },
      { name: "CSS", bytes: 100 },
    ]);
    expect(project).toMatchObject({
      slug: "prepatrack",
      name: "PrepaTrack",
      description: "Une PWA locale.",
      tags: ["pwa", "typescript"],
      primaryLanguage: "TypeScript",
      starsCount: 5,
      forksCount: 2,
      openIssuesCount: 3,
      license: { spdxId: "AGPL-3.0" },
    });
  });

  it.each([
    { private: true },
    { fork: true },
    { archived: true },
    { disabled: true },
    { visibility: "private" },
    { owner: { login: "autre" } },
    { full_name: "autre/PrepaTrack" },
  ])("exclut un dépôt non éligible %#", (override) => {
    const parsed = parseRepositoryPage([repository(override)])[0]!;
    expect(isEligibleRepository(parsed, "N0thyTVOff")).toBe(false);
  });

  it("écarte les dépôts incomplets ou aux noms invalides", () => {
    expect(
      parseRepositoryPage([repository({ name: "../secret" }), { private: false }]),
    ).toEqual([]);
    expect(isValidRepositoryName("projet_valide-1.0")).toBe(true);
    expect(isValidRepositoryName("..")).toBe(false);
  });

  it("refuse une page qui n’est pas une collection", () => {
    expect(() => parseRepositoryPage({})).toThrow("liste de dépôts invalide");
  });

  it("trie et valide les langages", () => {
    expect(parseLanguages({ CSS: 100, TypeScript: 900 })).toEqual([
      { name: "TypeScript", bytes: 900 },
      { name: "CSS", bytes: 100 },
    ]);
    expect(() => parseLanguages([])).toThrow("liste de langages invalide");
    expect(() => parseLanguages({ TypeScript: -1 })).toThrow("langage invalide");
  });

  it("normalise les champs facultatifs sans inventer de données", () => {
    const parsed = parseRepositoryPage([
      repository({
        homepage: "javascript:alert(1)",
        description: null,
        language: null,
        license: null,
      }),
    ])[0]!;
    const project = normalizeRepository(parsed, []);
    expect(project.homepageUrl).toBeNull();
    expect(project.description).toBe("");
    expect(project.primaryLanguage).toBeNull();
    expect(project.license).toBeNull();
  });
});
