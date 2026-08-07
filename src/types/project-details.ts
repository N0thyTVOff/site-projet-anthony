import type { ProjectSummary } from "./api";

export interface ProjectFeature {
  readonly title: string;
  readonly description: string;
}

export interface ProjectImage {
  readonly kind: "image";
  readonly url: string;
  readonly alt: string;
  readonly caption?: string;
}

export interface ProjectVideo {
  readonly kind: "video";
  readonly url: string;
  readonly title: string;
  readonly captionsUrl: string;
  readonly posterUrl?: string;
}

export type ProjectMedia = ProjectImage | ProjectVideo;

export interface ProjectReleasePreview {
  readonly name: string;
  readonly tagName: string;
  readonly publishedAt: string;
  readonly summary: string;
  readonly url: string;
  readonly prerelease: boolean;
  readonly downloadUrl?: string;
}

export interface ProjectInstallation {
  readonly command?: string;
  readonly steps: readonly string[];
  readonly compatibility: readonly string[];
}

export interface ProjectContributor {
  readonly login: string;
  readonly profileUrl: string;
  readonly avatarUrl?: string;
}

export interface ProjectRoadmapItem {
  readonly title: string;
  readonly status: "prévu" | "en cours" | "terminé";
}

export interface ProjectKnownIssue {
  readonly title: string;
  readonly url?: string;
}

export interface RelatedProject {
  readonly name: string;
  readonly slug: string;
  readonly description?: string;
}

/**
 * Modèle d’affichage extensible. Les champs GitHub de base restent suffisants
 * pour générer une page ; les issues dédiées alimenteront les sections optionnelles.
 */
export interface ProjectDetails extends ProjectSummary {
  readonly overview?: string;
  readonly features?: readonly ProjectFeature[];
  readonly media?: readonly ProjectMedia[];
  readonly latestRelease?: ProjectReleasePreview;
  readonly installation?: ProjectInstallation;
  readonly contributors?: readonly ProjectContributor[];
  readonly roadmap?: readonly ProjectRoadmapItem[];
  readonly knownIssues?: readonly ProjectKnownIssue[];
  readonly relatedProjects?: readonly RelatedProject[];
}
