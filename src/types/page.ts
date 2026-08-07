import type { ProjectSummary } from "./api";
import type { ProjectDetails } from "./project-details";

export interface CatalogPageData {
  readonly kind: "catalog";
  readonly projects: readonly ProjectSummary[];
  readonly synchronizedAt: string;
  readonly freshness: "fresh" | "stale";
}

export interface HomePageData {
  readonly kind: "home";
  readonly projects: readonly ProjectSummary[];
  readonly synchronizedAt: string;
  readonly freshness: "fresh" | "stale";
}

export interface ProjectPageData {
  readonly kind: "project";
  readonly project: ProjectDetails;
  readonly synchronizedAt: string;
  readonly freshness: "fresh" | "stale";
}

export interface NotFoundPageData {
  readonly kind: "not-found";
}

export interface UnavailablePageData {
  readonly kind: "unavailable";
  readonly retryAfterSeconds?: number;
}

export type PageData =
  | CatalogPageData
  | HomePageData
  | ProjectPageData
  | NotFoundPageData
  | UnavailablePageData;
