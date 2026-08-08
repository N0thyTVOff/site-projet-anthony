import type { ProjectSummary } from "../src/types/api";
import type { ProjectDetails } from "../src/types/project-details";
import type { ProjectPresentationPolicy } from "../src/content/project-presentation";

export interface ProjectCatalogResult {
  readonly projects: readonly ProjectSummary[];
  readonly synchronizedAt: string;
  readonly freshness: "fresh" | "stale";
}

export interface ProjectCatalog {
  readonly listProjects: () => Promise<ProjectCatalogResult>;
  readonly getProjectDetails?: (
    project: ProjectSummary,
  ) => Promise<
    Pick<
      ProjectDetails,
      | "releaseStatus"
      | "releases"
      | "recentActivity"
      | "githubDetailsSynchronizedAt"
      | "githubDetailsFreshness"
    >
  >;
}

export function findProject(
  slug: string,
  items: readonly ProjectSummary[],
): ProjectSummary | undefined {
  const normalizedSlug = slug.toLocaleLowerCase("en");
  return items.find((project) => project.slug === normalizedSlug);
}

function normalizedPolicySlugs(slugs: readonly string[]): ReadonlySet<string> {
  return new Set(slugs.map((slug) => slug.toLocaleLowerCase("en")));
}

export function presentableProjects(
  items: readonly ProjectSummary[],
  policy: ProjectPresentationPolicy,
): readonly ProjectSummary[] {
  const excluded = normalizedPolicySlugs(policy.excludedSlugs);
  return items.filter((project) => !excluded.has(project.slug));
}

export function renamedProjectSlug(
  slug: string,
  policy: ProjectPresentationPolicy,
): string | undefined {
  const normalizedSlug = slug.toLocaleLowerCase("en");
  const entry = Object.entries(policy.renamedSlugs).find(
    ([oldSlug]) => oldSlug.toLocaleLowerCase("en") === normalizedSlug,
  );
  return entry?.[1].toLocaleLowerCase("en");
}
