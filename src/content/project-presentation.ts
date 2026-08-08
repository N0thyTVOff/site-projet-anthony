import { projectEditorialRegistry } from "./project-editorial";
import type { ProjectEditorialRegistry } from "../types/project-editorial";

export interface ProjectPresentationPolicy {
  readonly excludedSlugs: readonly string[];
  readonly renamedSlugs: Readonly<Record<string, string>>;
  readonly editorialEntries?: ProjectEditorialRegistry;
}

export function createProjectPresentationPolicy(
  editorialEntries: ProjectEditorialRegistry,
): ProjectPresentationPolicy {
  return {
    excludedSlugs: Object.entries(editorialEntries)
      .filter(([, entry]) => entry.excluded === true)
      .map(([repositoryName]) => repositoryName),
    renamedSlugs: Object.fromEntries(
      Object.entries(editorialEntries).flatMap(([repositoryName, entry]) =>
        (entry.aliases ?? []).map((alias) => [alias, repositoryName]),
      ),
    ),
    editorialEntries,
  };
}

export const projectPresentationPolicy = createProjectPresentationPolicy(
  projectEditorialRegistry,
);
