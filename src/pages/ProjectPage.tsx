import { ProjectDetail } from "../components/ProjectDetail";
import {
  Breadcrumbs,
  ProjectSiteFooter,
  ProjectSiteHeader,
} from "../components/SiteFrame";
import type { ProjectDetailData } from "../project-api";

export interface ProjectPageProps {
  readonly slug: string;
  readonly initialData?: ProjectDetailData | undefined;
}

export default function ProjectPage({ slug, initialData }: ProjectPageProps) {
  return (
    <div className="site-shell route-shell">
      <a className="skip-link" href="#contenu">
        Aller au contenu
      </a>
      <ProjectSiteHeader />
      <main id="contenu" className="project-page" tabIndex={-1}>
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
