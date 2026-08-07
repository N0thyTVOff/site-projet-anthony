import type { ProjectSummary } from "../src/types/api";

export interface ProjectCatalogResult {
  readonly projects: readonly ProjectSummary[];
  readonly synchronizedAt: string;
  readonly freshness: "fresh" | "stale";
}

export interface ProjectCatalog {
  readonly listProjects: () => Promise<ProjectCatalogResult>;
}

export function findProject(
  slug: string,
  items: readonly ProjectSummary[],
): ProjectSummary | undefined {
  const normalizedSlug = slug.toLocaleLowerCase("en");
  return items.find((project) => project.slug === normalizedSlug);
}
