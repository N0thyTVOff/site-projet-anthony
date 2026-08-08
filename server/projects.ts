import type { ProjectSummary } from "../src/types/api";
import type { ProjectDetails } from "../src/types/project-details";
import type { ProjectEditorialOverride } from "../src/types/project-editorial";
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

function editorialEntry(
  project: ProjectSummary,
  policy: ProjectPresentationPolicy,
): ProjectEditorialOverride | undefined {
  return policy.editorialEntries?.[project.name.toLocaleLowerCase("en")];
}

export function mergeProjectSummary(
  project: ProjectSummary,
  policy: ProjectPresentationPolicy,
): ProjectSummary {
  const entry = editorialEntry(project, policy);
  if (!entry) return project;
  return {
    ...project,
    status: entry.status ?? project.status,
    featured: entry.featured ?? project.featured,
    homepageUrl: entry.demoUrl ?? project.homepageUrl,
  };
}

export function presentableProjects(
  items: readonly ProjectSummary[],
  policy: ProjectPresentationPolicy,
): readonly ProjectSummary[] {
  const excluded = normalizedPolicySlugs(policy.excludedSlugs);
  return items
    .filter((project) => !excluded.has(project.slug))
    .map((project) => mergeProjectSummary(project, policy));
}

export function mergeProjectEditorial(
  project: ProjectSummary,
  catalogProjects: readonly ProjectSummary[],
  policy: ProjectPresentationPolicy,
): ProjectDetails {
  const summary = mergeProjectSummary(project, policy);
  const entry = editorialEntry(project, policy);
  if (!entry) return summary;

  const excluded = normalizedPolicySlugs(policy.excludedSlugs);
  const relatedProjects = entry.relatedRepositories
    ?.map((repositoryName) =>
      catalogProjects.find(
        (candidate) =>
          candidate.name.toLocaleLowerCase("en") ===
          repositoryName.toLocaleLowerCase("en"),
      ),
    )
    .filter(
      (candidate): candidate is ProjectSummary =>
        candidate !== undefined && !excluded.has(candidate.slug),
    )
    .map((candidate) => ({
      name: candidate.name,
      slug: candidate.slug,
      ...(candidate.description ? { description: candidate.description } : {}),
    }));

  return {
    ...summary,
    ...(entry.overview !== undefined ? { overview: entry.overview } : {}),
    ...(entry.motivation !== undefined ? { motivation: entry.motivation } : {}),
    ...(entry.context !== undefined ? { context: entry.context } : {}),
    ...(entry.audience !== undefined ? { audience: entry.audience } : {}),
    ...(entry.features !== undefined ? { features: entry.features } : {}),
    ...(entry.lessonsLearned !== undefined
      ? { lessonsLearned: entry.lessonsLearned }
      : {}),
    ...(entry.media !== undefined ? { media: entry.media } : {}),
    ...(entry.installation !== undefined ? { installation: entry.installation } : {}),
    ...(entry.roadmap !== undefined ? { roadmap: entry.roadmap } : {}),
    ...(entry.knownIssues !== undefined ? { knownIssues: entry.knownIssues } : {}),
    ...(relatedProjects !== undefined ? { relatedProjects } : {}),
    ...(entry.documentationUrl !== undefined
      ? { documentationUrl: entry.documentationUrl }
      : {}),
    ...(entry.noIndex !== undefined ? { noIndex: entry.noIndex } : {}),
  };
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
