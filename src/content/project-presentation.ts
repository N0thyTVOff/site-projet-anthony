export interface ProjectPresentationPolicy {
  readonly excludedSlugs: readonly string[];
  readonly renamedSlugs: Readonly<Record<string, string>>;
}

// Cette liste constitue la règle éditoriale explicite : ajoutez ici le slug d’un
// dépôt public qui ne doit jamais apparaître sur le site ni répondre par une page.
export const excludedProjectSlugs: readonly string[] = [];

// Conservez les anciennes URLs lors d’un renommage : "ancien-slug": "nouveau-slug".
export const renamedProjectSlugs: Readonly<Record<string, string>> = {};

export const projectPresentationPolicy: ProjectPresentationPolicy = {
  excludedSlugs: excludedProjectSlugs,
  renamedSlugs: renamedProjectSlugs,
};
