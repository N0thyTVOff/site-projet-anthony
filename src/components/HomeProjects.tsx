import type { ProjectData } from "../project-api";
import { useProjectCollection } from "../project-api";
import { ProjectCard } from "./ProjectCard";
import { ArrowIcon } from "./Icons";
import { LoadingProjects, ProjectsUnavailable, StaleNotice } from "./ProjectStates";

export function HomeProjects({
  initialData,
}: {
  readonly initialData?: ProjectData | undefined;
}) {
  const resource = useProjectCollection(initialData);

  if (resource.status === "loading") return <LoadingProjects />;
  if (resource.status === "error") return <ProjectsUnavailable retry={resource.retry} />;

  const projects = [...resource.value.projects]
    .sort((left, right) => Number(right.featured) - Number(left.featured))
    .slice(0, 4);
  return (
    <>
      {resource.value.freshness === "stale" ? (
        <StaleNotice synchronizedAt={resource.value.synchronizedAt} />
      ) : null}
      {projects.length === 0 ? (
        <div className="catalog-state catalog-state--compact" role="status">
          <h3>Les projets arrivent.</h3>
          <p>Le prochain dépôt public apparaîtra ici automatiquement.</p>
        </div>
      ) : (
        <div className="project-grid">
          {projects.map((project, index) => (
            <ProjectCard key={project.slug} project={project} controlNumber={index + 2} />
          ))}
        </div>
      )}
      <a className="text-link" href="/projets">
        Explorer tout le catalogue <ArrowIcon />
      </a>
    </>
  );
}
