import { Suspense } from "react";
import { App } from "./App";
import CatalogPage from "./pages/CatalogPage";
import ProjectPage from "./pages/ProjectPage";
import { NotFoundPage, UnavailablePage } from "./pages/StatusPages";
import {
  decodeSlug,
  initialCollection,
  initialProject,
  normalizePathname,
} from "./route-data";
import type { PageData } from "./types/page";

interface SiteRouterProps {
  readonly pathname: string;
  readonly pageData?: PageData | undefined;
}

export function SiteRouter({ pathname, pageData }: SiteRouterProps) {
  let page: React.ReactNode;
  if (pageData?.kind === "not-found") {
    page = <NotFoundPage />;
  } else if (pageData?.kind === "unavailable") {
    page = <UnavailablePage />;
  } else {
    const normalizedPathname = normalizePathname(pathname);
    if (normalizedPathname === "/") {
      page = <App initialProjects={initialCollection(pageData)} />;
    } else if (normalizedPathname === "/projets") {
      page = <CatalogPage initialData={initialCollection(pageData)} />;
    } else {
      const match = /^\/projets\/([^/]+)$/u.exec(normalizedPathname);
      const encodedSlug = match?.[1];
      const slug = encodedSlug ? decodeSlug(encodedSlug) : undefined;
      page = slug ? (
        <ProjectPage slug={slug} initialData={initialProject(pageData)} />
      ) : (
        <NotFoundPage />
      );
    }
  }

  return <Suspense fallback={null}>{page}</Suspense>;
}
