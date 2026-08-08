import { ProjectsUnavailable } from "../components/ProjectStates";
import { Breadcrumbs, ProjectSiteHeader } from "../components/SiteFrame";

export function NotFoundPage() {
  return (
    <div className="site-shell route-shell">
      <a className="skip-link" href="#contenu">
        Aller au contenu
      </a>
      <ProjectSiteHeader />
      <main className="catalog-state page-state" id="contenu" tabIndex={-1}>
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

export function UnavailablePage() {
  return (
    <div className="site-shell route-shell">
      <a className="skip-link" href="#contenu">
        Aller au contenu
      </a>
      <ProjectSiteHeader />
      <main className="page-state" id="contenu" tabIndex={-1}>
        <ProjectsUnavailable retry={() => window.location.reload()} />
      </main>
    </div>
  );
}
