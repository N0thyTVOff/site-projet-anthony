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

export interface ProjectReleaseAsset {
  readonly name: string;
  readonly url: string;
  readonly size: number;
  readonly downloadCount: number;
}

export interface ProjectReleaseAuthor {
  readonly login: string;
  readonly profileUrl: string;
}

export interface ProjectRelease {
  readonly id: number;
  readonly name: string;
  readonly tagName: string;
  readonly publishedAt: string;
  readonly notesHtml: string;
  readonly url: string;
  readonly prerelease: boolean;
  readonly author: ProjectReleaseAuthor;
  readonly assets: readonly ProjectReleaseAsset[];
}

export type ProjectReleaseStatus = "published" | "tags_only" | "none" | "unavailable";

export interface ProjectActivity {
  readonly id: string;
  readonly label: string;
  readonly occurredAt: string;
  readonly actor: string;
  readonly actorUrl: string;
  readonly url: string;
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
  readonly motivation?: string;
  readonly context?: string;
  readonly audience?: string;
  readonly features?: readonly ProjectFeature[];
  readonly lessonsLearned?: readonly string[];
  readonly media?: readonly ProjectMedia[];
  readonly releaseStatus?: ProjectReleaseStatus;
  readonly releases?: readonly ProjectRelease[];
  readonly recentActivity?: readonly ProjectActivity[];
  readonly githubDetailsSynchronizedAt?: string;
  readonly githubDetailsFreshness?: "fresh" | "stale";
  readonly installation?: ProjectInstallation;
  readonly contributors?: readonly ProjectContributor[];
  readonly roadmap?: readonly ProjectRoadmapItem[];
  readonly knownIssues?: readonly ProjectKnownIssue[];
  readonly relatedProjects?: readonly RelatedProject[];
  readonly documentationUrl?: string;
  readonly noIndex?: boolean;
}
