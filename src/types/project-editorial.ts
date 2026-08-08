import type { ProjectSummary } from "./api";
import type {
  ProjectFeature,
  ProjectInstallation,
  ProjectKnownIssue,
  ProjectMedia,
  ProjectRoadmapItem,
} from "./project-details";

export interface ProjectEditorialOverride {
  readonly status?: ProjectSummary["status"];
  readonly featured?: boolean;
  readonly overview?: string;
  readonly motivation?: string;
  readonly context?: string;
  readonly audience?: string;
  readonly features?: readonly ProjectFeature[];
  readonly lessonsLearned?: readonly string[];
  readonly media?: readonly ProjectMedia[];
  readonly installation?: ProjectInstallation;
  readonly roadmap?: readonly ProjectRoadmapItem[];
  readonly knownIssues?: readonly ProjectKnownIssue[];
  readonly relatedRepositories?: readonly string[];
  readonly demoUrl?: string;
  readonly documentationUrl?: string;
  readonly excluded?: boolean;
  readonly noIndex?: boolean;
  readonly aliases?: readonly string[];
}

export type ProjectEditorialRegistry = Readonly<Record<string, ProjectEditorialOverride>>;
