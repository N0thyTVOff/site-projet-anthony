import type { ProjectSummary } from "../types/api";

interface ProjectCardProps {
  readonly project: ProjectSummary;
}

export function ProjectCard({ project }: ProjectCardProps) {
  return (
    <article className="project-card">
      <div className="project-card__topline">
        <span className="status-dot" aria-hidden="true" />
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
        Découvrir le projet <span aria-hidden="true">→</span>
      </a>
    </article>
  );
}
