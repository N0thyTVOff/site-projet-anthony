import type { ProjectPresentationPolicy } from "../src/content/project-presentation";
import type { PageData } from "../src/types/page";
import type { ProjectCatalogResult } from "./projects";
import {
  findProject,
  mergeProjectEditorial,
  presentableProjects,
  renamedProjectSlug,
} from "./projects";

export interface RenderedProjectRoute {
  readonly kind: "render";
  readonly status: 200 | 404;
  readonly pageData: PageData;
}

export interface RedirectedProjectRoute {
  readonly kind: "redirect";
  readonly status: 308;
  readonly location: string;
}

export type ProjectRouteResolution = RenderedProjectRoute | RedirectedProjectRoute;

function decodeSlug(value: string): string | undefined {
  try {
    return decodeURIComponent(value);
  } catch {
    return undefined;
  }
}

function pageMetadata(catalog: ProjectCatalogResult) {
  return {
    synchronizedAt: catalog.synchronizedAt,
    freshness: catalog.freshness,
  } as const;
}

export function isCatalogPath(pathname: string): boolean {
  return pathname === "/" || pathname === "/projets" || pathname === "/projets/";
}

export function isProjectPath(pathname: string): boolean {
  return /^\/projets\/[^/]+\/?$/u.test(pathname);
}

export function resolveProjectRoute(
  pathname: string,
  catalog: ProjectCatalogResult,
  policy: ProjectPresentationPolicy,
): ProjectRouteResolution {
  const projects = presentableProjects(catalog.projects, policy);
  const metadata = pageMetadata(catalog);

  if (pathname === "/") {
    return {
      kind: "render",
      status: 200,
      pageData: { kind: "home", projects, ...metadata },
    };
  }

  if (pathname === "/projets/") {
    return { kind: "redirect", status: 308, location: "/projets" };
  }

  if (pathname === "/projets") {
    return {
      kind: "render",
      status: 200,
      pageData: { kind: "catalog", projects, ...metadata },
    };
  }

  const match = /^\/projets\/([^/]+)\/?$/u.exec(pathname);
  const encodedSlug = match?.[1];
  const requestedSlug = encodedSlug ? decodeSlug(encodedSlug) : undefined;
  if (!requestedSlug || requestedSlug.includes("/")) {
    return { kind: "render", status: 404, pageData: { kind: "not-found" } };
  }

  const renamedSlug = renamedProjectSlug(requestedSlug, policy);
  const resolvedSlug = renamedSlug ?? requestedSlug.toLocaleLowerCase("en");
  const project = findProject(resolvedSlug, projects);
  if (!project) {
    return { kind: "render", status: 404, pageData: { kind: "not-found" } };
  }

  const canonicalPath = `/projets/${encodeURIComponent(project.slug)}`;
  if (renamedSlug || pathname !== canonicalPath) {
    return { kind: "redirect", status: 308, location: canonicalPath };
  }

  return {
    kind: "render",
    status: 200,
    pageData: {
      kind: "project",
      project: mergeProjectEditorial(project, catalog.projects, policy),
      ...metadata,
    },
  };
}
