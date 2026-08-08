import { ProjectCatalog } from "../components/ProjectCatalog";
import {
  Breadcrumbs,
  ProjectSiteFooter,
  ProjectSiteHeader,
} from "../components/SiteFrame";
import type { ProjectData } from "../project-api";

export default function CatalogPage({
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
      <main id="contenu" className="catalog-page" tabIndex={-1}>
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
