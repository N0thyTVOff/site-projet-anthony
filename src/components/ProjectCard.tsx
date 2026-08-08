import { ArrowIcon } from "./Icons";
import type { ProjectSummary } from "../types/api";

interface ProjectCardProps {
  readonly project: ProjectSummary;
  readonly controlNumber?: number | undefined;
}

export function ProjectCard({ project, controlNumber }: ProjectCardProps) {
  return (
    <article className="project-card">
      <div className="project-card__topline">
        {controlNumber === undefined ? (
          <span className="status-dot" aria-hidden="true" />
        ) : (
          <span className="project-control" aria-hidden="true">
            {controlNumber.toString().padStart(2, "0")}
          </span>
        )}
        <span>{project.status}</span>
      </div>
      <h3>{project.name}</h3>
      <p>{project.description}</p>
      <ul className="tag-list" aria-label="Technologies">
        {project.tags.map((tag) => (
          <li key={tag}>{tag}</li>
        ))}
      </ul>
      <a href={`/projets/${encodeURIComponent(project.slug)}`}>
        Découvrir le projet <ArrowIcon />
      </a>
    </article>
  );
}
