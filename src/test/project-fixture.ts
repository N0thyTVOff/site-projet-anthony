import type { ProjectSummary } from "../types/api";

export function projectFixture(values: Partial<ProjectSummary> = {}): ProjectSummary {
  return {
    slug: "prepatrack",
    name: "PrepaTrack",
    description: "Une application locale pour préparer les commandes.",
    status: "disponible",
    tags: ["pwa", "local-first"],
    repositoryUrl: "https://github.com/N0thyTVOff/PrepaTrack",
    featured: false,
    homepageUrl: null,
    primaryLanguage: "TypeScript",
    languages: [
      { name: "TypeScript", bytes: 900 },
      { name: "CSS", bytes: 100 },
    ],
    license: {
      key: "agpl-3.0",
      name: "GNU Affero General Public License v3.0",
      spdxId: "AGPL-3.0",
      url: "https://api.github.com/licenses/agpl-3.0",
    },
    starsCount: 3,
    forksCount: 1,
    openIssuesCount: 2,
    defaultBranch: "main",
    createdAt: "2026-07-01T00:00:00.000Z",
    updatedAt: "2026-08-08T00:00:00.000Z",
    pushedAt: "2026-08-08T00:00:00.000Z",
    ...values,
  };
}
