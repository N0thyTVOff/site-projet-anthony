import { lazy, Suspense } from "react";
import {
  decodeSlug,
  initialCollection,
  initialProject,
  normalizePathname,
} from "./route-data";
import type { PageData } from "./types/page";

const HomePage = lazy(() => import("./App").then(({ App }) => ({ default: App })));
const CatalogPage = lazy(() => import("./pages/CatalogPage"));
const ProjectPage = lazy(() => import("./pages/ProjectPage"));
const NotFoundPage = lazy(() =>
  import("./pages/StatusPages").then(({ NotFoundPage: Page }) => ({ default: Page })),
);
const UnavailablePage = lazy(() =>
  import("./pages/StatusPages").then(({ UnavailablePage: Page }) => ({ default: Page })),
);

export function ClientRouter({
  pathname,
  pageData,
}: {
  readonly pathname: string;
  readonly pageData?: PageData | undefined;
}) {
  let page: React.ReactNode;
  if (pageData?.kind === "not-found") {
    page = <NotFoundPage />;
  } else if (pageData?.kind === "unavailable") {
    page = <UnavailablePage />;
  } else {
    const normalizedPathname = normalizePathname(pathname);
    if (normalizedPathname === "/") {
      page = <HomePage initialProjects={initialCollection(pageData)} />;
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
