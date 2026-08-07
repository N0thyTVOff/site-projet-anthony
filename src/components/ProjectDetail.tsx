import type { ProjectDetailData } from "../project-api";
import { useProjectDetail } from "../project-api";
import { LoadingProjects, ProjectsUnavailable, StaleNotice } from "./ProjectStates";

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "long",
    timeZone: "Europe/Paris",
  }).format(new Date(value));
}

export function ProjectDetail({
  slug,
  initialData,
}: {
  readonly slug: string;
  readonly initialData?: ProjectDetailData | undefined;
}) {
  const resource = useProjectDetail(slug, initialData);

  if (resource.status === "loading") return <LoadingProjects />;
  if (resource.status === "error") return <ProjectsUnavailable retry={resource.retry} />;

  const { project } = resource.value;
  return (
    <article className="project-detail">
      {resource.value.freshness === "stale" ? (
        <StaleNotice synchronizedAt={resource.value.synchronizedAt} />
      ) : null}
      <div className="project-detail__hero">
        <div>
          <p className="eyebrow">Projet GitHub · {project.status}</p>
          <h1>{project.name}</h1>
          <p className="project-detail__intro">
            {project.description ||
              "Ce projet ne possède pas encore de description publique."}
          </p>
          <div className="hero__actions">
            {project.homepageUrl ? (
              <a className="button button--primary" href={project.homepageUrl}>
                Visiter le projet
              </a>
            ) : null}
            <a
              className="button button--ghost"
              href={project.repositoryUrl}
              rel="noreferrer"
              target="_blank"
            >
              Voir le dépôt GitHub <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
        <dl className="project-stats" aria-label="Statistiques GitHub">
          <div>
            <dt>Étoiles</dt>
            <dd>{project.starsCount}</dd>
          </div>
          <div>
            <dt>Forks</dt>
            <dd>{project.forksCount}</dd>
          </div>
          <div>
            <dt>Issues ouvertes</dt>
            <dd>{project.openIssuesCount}</dd>
          </div>
        </dl>
      </div>
      <div className="project-detail__grid">
        <section aria-labelledby="technologies-title">
          <p className="eyebrow">Technologies</p>
          <h2 id="technologies-title">Ce qui compose le projet.</h2>
          {project.languages.length ? (
            <ul className="language-list">
              {project.languages.map((language) => (
                <li key={language.name}>
                  <span>{language.name}</span>
                  <small>{language.bytes.toLocaleString("fr-FR")} octets</small>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted-copy">Aucun langage détecté par GitHub.</p>
          )}
        </section>
        <aside className="project-facts" aria-label="Informations du projet">
          <dl>
            <div>
              <dt>Dernière mise à jour</dt>
              <dd>
                <time dateTime={project.updatedAt}>{formatDate(project.updatedAt)}</time>
              </dd>
            </div>
            <div>
              <dt>Branche principale</dt>
              <dd>{project.defaultBranch}</dd>
            </div>
            <div>
              <dt>Licence</dt>
              <dd>
                {project.license?.spdxId ?? project.license?.name ?? "Non indiquée"}
              </dd>
            </div>
          </dl>
          {project.tags.length ? (
            <ul className="tag-list" aria-label="Sujets GitHub">
              {project.tags.map((tag) => (
                <li key={tag}>{tag}</li>
              ))}
            </ul>
          ) : null}
        </aside>
      </div>
    </article>
  );
}
