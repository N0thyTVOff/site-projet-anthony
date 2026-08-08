import { App } from "./App";
import { ProjectCatalog } from "./components/ProjectCatalog";
import { ProjectDetail } from "./components/ProjectDetail";
import { ProjectsUnavailable } from "./components/ProjectStates";
import type { ProjectData, ProjectDetailData } from "./project-api";
import type { PageData } from "./types/page";

interface SiteRouterProps {
  readonly pathname: string;
  readonly pageData?: PageData | undefined;
}

function normalizePathname(pathname: string): string {
  if (pathname === "/") return pathname;
  return pathname.replace(/\/+$/, "") || "/";
}

function decodeSlug(value: string): string | undefined {
  try {
    return decodeURIComponent(value);
  } catch {
    return undefined;
  }
}

function initialCollection(pageData: PageData | undefined): ProjectData | undefined {
  if (pageData?.kind !== "catalog" && pageData?.kind !== "home") return undefined;
  return {
    projects: pageData.projects,
    synchronizedAt: pageData.synchronizedAt,
    freshness: pageData.freshness,
  };
}

function initialProject(pageData: PageData | undefined): ProjectDetailData | undefined {
  if (pageData?.kind !== "project") return undefined;
  return {
    project: pageData.project,
    synchronizedAt: pageData.synchronizedAt,
    freshness: pageData.freshness,
  };
}

function ProjectSiteHeader() {
  return (
    <header className="site-header">
      <a className="brand" href="/" aria-label="Accueil — Anthony Viani">
        <span>AV</span>
        Anthony Viani
      </a>
      <nav aria-label="Navigation principale">
        <a href="/">Accueil</a>
        <a href="/projets">Projets</a>
      </nav>
      <a className="header-link" href="https://github.com/N0thyTVOff">
        GitHub <span aria-hidden="true">↗</span>
      </a>
    </header>
  );
}

function ProjectSiteFooter() {
  return (
    <footer>
      <div>
        <p className="eyebrow">Anthony Viani</p>
        <h2>Des projets construits avec curiosité.</h2>
      </div>
      <div className="footer-links">
        <a href="/projets">Tous les projets</a>
        <a href="https://github.com/N0thyTVOff">GitHub</a>
        <a href="https://www.twitch.tv/anth_off">Twitch</a>
      </div>
      <p className="footer-note">© 2026 Anthony Viani · Construit avec curiosité.</p>
    </footer>
  );
}

function Breadcrumbs({
  items,
}: {
  readonly items: readonly {
    readonly label: string;
    readonly href?: string;
  }[];
}) {
  return (
    <nav className="breadcrumbs" aria-label="Fil d’Ariane">
      <ol>
        {items.map((item, index) => (
          <li key={`${item.label}-${index.toString()}`}>
            {item.href ? (
              <a href={item.href}>{item.label}</a>
            ) : (
              <span aria-current="page">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

function CatalogPage({
  initialData,
}: {
  readonly initialData?: ProjectData | undefined;
}) {
  return (
    <div className="site-shell route-shell">
      <a className="skip-link" href="#contenu">
        Aller au contenu
      </a>
      <ProjectSiteHeader />
      <main id="contenu" className="catalog-page">
        <Breadcrumbs items={[{ label: "Accueil", href: "/" }, { label: "Projets" }]} />
        <header className="catalog-page__header">
          <p className="eyebrow">Catalogue GitHub</p>
          <h1>Mes projets, du premier essai au produit utile.</h1>
          <p>
            Ce catalogue suit automatiquement mes dépôts publics. Recherchez un sujet,
            choisissez un langage ou explorez les dernières mises à jour.
          </p>
        </header>
        <ProjectCatalog initialData={initialData} />
      </main>
      <ProjectSiteFooter />
    </div>
  );
}

function ProjectPage({
  slug,
  initialData,
}: {
  readonly slug: string;
  readonly initialData?: ProjectDetailData | undefined;
}) {
  return (
    <div className="site-shell route-shell">
      <a className="skip-link" href="#contenu">
        Aller au contenu
      </a>
      <ProjectSiteHeader />
      <main id="contenu" className="project-page">
        <Breadcrumbs
          items={[
            { label: "Accueil", href: "/" },
            { label: "Projets", href: "/projets" },
            { label: initialData?.project.name ?? slug },
          ]}
        />
        <ProjectDetail slug={slug} initialData={initialData} />
      </main>
      <ProjectSiteFooter />
    </div>
  );
}

function NotFoundPage() {
  return (
    <div className="site-shell route-shell">
      <ProjectSiteHeader />
      <main className="catalog-state page-state" id="contenu">
        <Breadcrumbs
          items={[{ label: "Accueil", href: "/" }, { label: "Page introuvable" }]}
        />
        <p className="eyebrow">Erreur 404</p>
        <h1>Cette page n’existe pas.</h1>
        <p>Le projet demandé est introuvable, privé, archivé ou non présenté.</p>
        <a className="button button--primary" href="/projets">
          Voir les projets publics
        </a>
      </main>
    </div>
  );
}

function UnavailablePage() {
  return (
    <div className="site-shell route-shell">
      <ProjectSiteHeader />
      <main className="page-state" id="contenu">
        <ProjectsUnavailable retry={() => window.location.reload()} />
      </main>
    </div>
  );
}

export function SiteRouter({ pathname, pageData }: SiteRouterProps) {
  if (pageData?.kind === "not-found") return <NotFoundPage />;
  if (pageData?.kind === "unavailable") return <UnavailablePage />;

  const normalizedPathname = normalizePathname(pathname);
  if (normalizedPathname === "/") {
    return <App initialProjects={initialCollection(pageData)} />;
  }
  if (normalizedPathname === "/projets") {
    return <CatalogPage initialData={initialCollection(pageData)} />;
  }

  const match = /^\/projets\/([^/]+)$/u.exec(normalizedPathname);
  const encodedSlug = match?.[1];
  const slug = encodedSlug ? decodeSlug(encodedSlug) : undefined;
  if (!slug) return <NotFoundPage />;
  return <ProjectPage slug={slug} initialData={initialProject(pageData)} />;
}
