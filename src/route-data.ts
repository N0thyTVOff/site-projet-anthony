import type { ProjectData, ProjectDetailData } from "./project-api";
import type { PageData } from "./types/page";

export function normalizePathname(pathname: string): string {
  if (pathname === "/") return pathname;
  return pathname.replace(/\/+$/u, "") || "/";
}

export function decodeSlug(value: string): string | undefined {
  try {
    return decodeURIComponent(value);
  } catch {
    return undefined;
  }
}

export function initialCollection(
  pageData: PageData | undefined,
): ProjectData | undefined {
  if (pageData?.kind !== "catalog" && pageData?.kind !== "home") return undefined;
  return {
    projects: pageData.projects,
    synchronizedAt: pageData.synchronizedAt,
    freshness: pageData.freshness,
  };
}

export function initialProject(
  pageData: PageData | undefined,
): ProjectDetailData | undefined {
  if (pageData?.kind !== "project") return undefined;
  return {
    project: pageData.project,
    synchronizedAt: pageData.synchronizedAt,
    freshness: pageData.freshness,
  };
}
