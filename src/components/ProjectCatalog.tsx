import { useMemo, useState } from "react";
import type { ProjectData } from "../project-api";
import { useProjectCollection } from "../project-api";
import { ProjectCard } from "./ProjectCard";
import { LoadingProjects, ProjectsUnavailable, StaleNotice } from "./ProjectStates";

interface ProjectCatalogProps {
  readonly initialData?: ProjectData | undefined;
}

type SortOrder = "updated" | "name" | "stars";
const EMPTY_PROJECTS: readonly never[] = [];

function normalizedText(value: string): string {
  return value.trim().toLocaleLowerCase("fr");
}

export function ProjectCatalog({ initialData }: ProjectCatalogProps) {
  const resource = useProjectCollection(initialData);
  const [query, setQuery] = useState("");
  const [language, setLanguage] = useState("");
  const [sortOrder, setSortOrder] = useState<SortOrder>("updated");

  const projects = resource.status === "ready" ? resource.value.projects : EMPTY_PROJECTS;
  const languages = useMemo(
    () =>
      [
        ...new Set(
          projects.flatMap((project) => project.languages.map(({ name }) => name)),
        ),
      ].sort((left, right) => left.localeCompare(right, "fr")),
    [projects],
  );
  const visibleProjects = useMemo(() => {
    const normalizedQuery = normalizedText(query);
    return projects
      .filter((project) => {
        const matchesQuery =
          !normalizedQuery ||
          [project.name, project.description, ...project.tags]
            .join(" ")
            .toLocaleLowerCase("fr")
            .includes(normalizedQuery);
        const matchesLanguage =
          !language || project.languages.some(({ name }) => name === language);
        return matchesQuery && matchesLanguage;
      })
      .sort((left, right) => {
        if (sortOrder === "name") return left.name.localeCompare(right.name, "fr");
        if (sortOrder === "stars") return right.starsCount - left.starsCount;
        return Date.parse(right.updatedAt) - Date.parse(left.updatedAt);
      });
  }, [language, projects, query, sortOrder]);

  if (resource.status === "loading") return <LoadingProjects />;
  if (resource.status === "error") return <ProjectsUnavailable retry={resource.retry} />;

  return (
    <>
      {resource.value.freshness === "stale" ? (
        <StaleNotice synchronizedAt={resource.value.synchronizedAt} />
      ) : null}
      {projects.length === 0 ? (
        <div className="catalog-state" role="status">
          <h2>Aucun projet public pour le moment.</h2>
          <p>Les prochains dépôts éligibles apparaîtront ici automatiquement.</p>
        </div>
      ) : (
        <>
          <form
            className="catalog-controls"
            role="search"
            onSubmit={(event) => event.preventDefault()}
          >
            <label className="search-control">
              <span>Rechercher</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Nom, description ou sujet"
              />
            </label>
            <label>
              <span>Langage</span>
              <select
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
              >
                <option value="">Tous les langages</option>
                {languages.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Trier par</span>
              <select
                value={sortOrder}
                onChange={(event) => setSortOrder(event.target.value as SortOrder)}
              >
                <option value="updated">Mise à jour récente</option>
                <option value="name">Nom</option>
                <option value="stars">Étoiles GitHub</option>
              </select>
            </label>
          </form>
          <div className="catalog-summary" aria-live="polite">
            {visibleProjects.length} projet{visibleProjects.length > 1 ? "s" : ""} affiché
            {visibleProjects.length > 1 ? "s" : ""}
          </div>
          {visibleProjects.length === 0 ? (
            <div className="catalog-state catalog-state--compact">
              <h2>Aucun projet ne correspond.</h2>
              <p>Modifiez la recherche ou choisissez un autre langage.</p>
              <button
                className="button button--ghost"
                type="button"
                onClick={() => {
                  setQuery("");
                  setLanguage("");
                }}
              >
                Effacer les filtres
              </button>
            </div>
          ) : (
            <div className="project-grid project-grid--catalog">
              {visibleProjects.map((project, index) => (
                <ProjectCard
                  key={project.slug}
                  project={project}
                  controlNumber={index + 1}
                />
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}
