import type { ProjectDetailData } from "../project-api";
import { useProjectDetail } from "../project-api";
import type {
  ProjectDetails,
  ProjectKnownIssue,
  ProjectMedia,
  ProjectRelease,
} from "../types/project-details";
import { ProjectDetailSkeleton, ProjectsUnavailable, StaleNotice } from "./ProjectStates";
import { ExternalIcon } from "./Icons";

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "long",
    timeZone: "Europe/Paris",
  }).format(new Date(value));
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat("fr-FR").format(value);
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${formatNumber(bytes)} o`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} Ko`;
  }
  return `${(bytes / 1024 / 1024).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} Mo`;
}

function repositorySectionUrl(repositoryUrl: string, section: string): string {
  return `${repositoryUrl.replace(/\/+$/u, "")}/${section}`;
}

function ExternalLink({
  href,
  children,
  className,
}: {
  readonly href: string;
  readonly children: React.ReactNode;
  readonly className?: string;
}) {
  return (
    <a className={className} href={href} rel="noreferrer" target="_blank">
      {children} <ExternalIcon className="external-icon" />
      <span className="visually-hidden"> (nouvel onglet)</span>
    </a>
  );
}

function ProjectMediaGallery({ media }: { readonly media: readonly ProjectMedia[] }) {
  return (
    <section className="project-section" id="apercu" aria-labelledby="apercu-title">
      <div className="project-section__heading">
        <p className="eyebrow">Aperçu</p>
        <h2 id="apercu-title">Le projet en images.</h2>
      </div>
      <div className="project-media-grid">
        {media.map((item) => (
          <figure key={`${item.kind}-${item.url}`}>
            {item.kind === "image" ? (
              <img
                src={item.url}
                alt={item.alt}
                width="1200"
                height="675"
                loading="lazy"
                decoding="async"
              />
            ) : (
              <video
                src={item.url}
                controls
                width="1200"
                height="675"
                preload="none"
                poster={item.posterUrl}
                aria-label={item.title}
              >
                <track
                  default
                  kind="captions"
                  src={item.captionsUrl}
                  srcLang="fr"
                  label="Sous-titres français"
                />
              </video>
            )}
            {item.kind === "image" && item.caption ? (
              <figcaption>{item.caption}</figcaption>
            ) : null}
            {item.kind === "video" ? <figcaption>{item.title}</figcaption> : null}
          </figure>
        ))}
      </div>
    </section>
  );
}

function KnownIssue({ issue }: { readonly issue: ProjectKnownIssue }) {
  return (
    <li>
      {issue.url ? (
        <ExternalLink href={issue.url}>{issue.title}</ExternalLink>
      ) : (
        issue.title
      )}
    </li>
  );
}

function ReleaseCard({ release }: { readonly release: ProjectRelease }) {
  return (
    <div className="release-card">
      <div className="release-card__meta">
        <span>{release.tagName}</span>
        {release.prerelease ? <span>Préversion</span> : null}
        <time dateTime={release.publishedAt}>{formatDate(release.publishedAt)}</time>
        <span>par @{release.author.login}</span>
      </div>
      {release.notesHtml ? (
        <div
          className="release-notes"
          dangerouslySetInnerHTML={{ __html: release.notesHtml }}
        />
      ) : (
        <p>Aucune note de version n’a été publiée.</p>
      )}
      {release.assets.length ? (
        <ul className="release-assets" aria-label={`Téléchargements de ${release.name}`}>
          {release.assets.map((asset) => (
            <li key={asset.url}>
              <ExternalLink href={asset.url}>{asset.name}</ExternalLink>
              <span>
                {formatFileSize(asset.size)} · {formatNumber(asset.downloadCount)}{" "}
                téléchargement
                {asset.downloadCount > 1 ? "s" : ""}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="resource-actions">
        <ExternalLink href={release.url}>Voir la version sur GitHub</ExternalLink>
        <ExternalLink href={release.author.profileUrl}>Voir l’auteur</ExternalLink>
      </div>
    </div>
  );
}

function ProjectPageContent({ project, synchronizedAt, freshness }: ProjectDetailData) {
  const totalLanguageBytes = project.languages.reduce(
    (total, language) => total + language.bytes,
    0,
  );
  const hasPresentation =
    project.overview !== undefined || project.description.length > 0;
  const hasEditorialContext = Boolean(
    project.motivation ?? project.context ?? project.audience,
  );
  const hasFeatures = Boolean(project.features?.length);
  const hasMedia = Boolean(project.media?.length);
  const hasTechnologies = project.languages.length > 0;
  const hasInstallation =
    Boolean(project.installation?.command) ||
    Boolean(project.installation?.steps.length) ||
    Boolean(project.installation?.compatibility.length);
  const hasContributors = Boolean(project.contributors?.length);
  const hasRoadmap = Boolean(project.roadmap?.length);
  const hasKnownIssues = Boolean(project.knownIssues?.length);
  const hasLessonsLearned = Boolean(project.lessonsLearned?.length);
  const hasRelatedProjects = Boolean(project.relatedProjects?.length);
  const releases = project.releases ?? [];
  const latestRelease = releases[0];
  const previousReleases = releases.slice(1);
  const hasReleaseSection = project.releaseStatus !== undefined;

  const sectionLinks = [
    hasPresentation ? { href: "#presentation", label: "Présentation" } : null,
    hasEditorialContext ? { href: "#demarche", label: "Démarche" } : null,
    hasFeatures ? { href: "#fonctionnalites", label: "Fonctionnalités" } : null,
    hasMedia ? { href: "#apercu", label: "Aperçu" } : null,
    hasTechnologies ? { href: "#technologies", label: "Technologies" } : null,
    hasReleaseSection ? { href: "#version", label: "Versions" } : null,
    hasInstallation ? { href: "#installation", label: "Installation" } : null,
    { href: "#activite", label: "Activité" },
    { href: "#ressources", label: "Ressources" },
  ].filter((link) => link !== null);

  return (
    <article className="project-detail">
      {freshness === "stale" ? <StaleNotice synchronizedAt={synchronizedAt} /> : null}

      <header className="project-detail__hero">
        <div className="project-detail__identity">
          <div className="project-badges">
            <span className="project-status">
              <span className="status-dot" aria-hidden="true" />
              {project.status}
            </span>
            {project.primaryLanguage ? <span>{project.primaryLanguage}</span> : null}
          </div>
          <h1>{project.name}</h1>
          <p className="project-detail__intro">
            {project.description
              ? project.description
              : "Ce projet public ne possède pas encore de description détaillée."}
          </p>
          {project.tags.length ? (
            <ul className="tag-list project-detail__topics" aria-label="Sujets GitHub">
              {project.tags.map((tag) => (
                <li key={tag}>{tag}</li>
              ))}
            </ul>
          ) : null}
          <div className="hero__actions">
            {project.homepageUrl ? (
              <ExternalLink className="button button--primary" href={project.homepageUrl}>
                Visiter la démonstration
              </ExternalLink>
            ) : null}
            <ExternalLink className="button button--ghost" href={project.repositoryUrl}>
              Consulter le code sur GitHub
            </ExternalLink>
          </div>
        </div>
        <dl className="project-stats" aria-label="Statistiques GitHub">
          <div>
            <dt>Étoiles</dt>
            <dd>{formatNumber(project.starsCount)}</dd>
          </div>
          <div>
            <dt>Forks</dt>
            <dd>{formatNumber(project.forksCount)}</dd>
          </div>
          <div>
            <dt>Issues ouvertes</dt>
            <dd>{formatNumber(project.openIssuesCount)}</dd>
          </div>
        </dl>
      </header>

      <nav className="project-toc" aria-label="Sommaire de la fiche projet">
        {sectionLinks.map((link) => (
          <a key={link.href} href={link.href}>
            {link.label}
          </a>
        ))}
      </nav>

      {hasPresentation ? (
        <section
          className="project-section project-section--split"
          id="presentation"
          aria-labelledby="presentation-title"
        >
          <div className="project-section__heading">
            <p className="eyebrow">Présentation</p>
            <h2 id="presentation-title">À propos du projet.</h2>
          </div>
          <p className="project-prose">{project.overview ?? project.description}</p>
        </section>
      ) : null}

      {hasEditorialContext ? (
        <section
          className="project-section"
          id="demarche"
          aria-labelledby="editorial-context-title"
        >
          <div className="project-section__heading">
            <p className="eyebrow">Démarche</p>
            <h2 id="editorial-context-title">Pourquoi ce projet.</h2>
          </div>
          <dl className="editorial-context">
            {project.motivation ? (
              <div>
                <dt>Motivation</dt>
                <dd>{project.motivation}</dd>
              </div>
            ) : null}
            {project.context ? (
              <div>
                <dt>Contexte</dt>
                <dd>{project.context}</dd>
              </div>
            ) : null}
            {project.audience ? (
              <div>
                <dt>Pour qui</dt>
                <dd>{project.audience}</dd>
              </div>
            ) : null}
          </dl>
        </section>
      ) : null}

      {hasFeatures ? (
        <section
          className="project-section"
          id="fonctionnalites"
          aria-labelledby="features-title"
        >
          <div className="project-section__heading">
            <p className="eyebrow">Fonctionnalités</p>
            <h2 id="features-title">Ce que le projet permet de faire.</h2>
          </div>
          <ul className="feature-grid">
            {project.features?.map((feature, index) => (
              <li key={feature.title}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {project.media?.length ? <ProjectMediaGallery media={project.media} /> : null}

      {hasTechnologies ? (
        <section
          className="project-section project-section--split"
          id="technologies"
          aria-labelledby="technologies-title"
        >
          <div className="project-section__heading">
            <p className="eyebrow">Technologies</p>
            <h2 id="technologies-title">Ce qui compose le projet.</h2>
          </div>
          <ul className="language-breakdown">
            {project.languages.map((language) => {
              const percentage = totalLanguageBytes
                ? (language.bytes / totalLanguageBytes) * 100
                : 0;
              return (
                <li key={language.name}>
                  <div>
                    <strong>{language.name}</strong>
                    <span>
                      {percentage.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %
                    </span>
                  </div>
                  <span className="language-meter" aria-hidden="true">
                    <i style={{ width: `${percentage.toString()}%` }} />
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {hasReleaseSection ? (
        <section className="project-section" id="version" aria-labelledby="release-title">
          <div className="project-section__heading">
            <p className="eyebrow">Versions et patchnotes</p>
            <h2 id="release-title">
              {latestRelease ? latestRelease.name : "Historique GitHub."}
            </h2>
          </div>
          {latestRelease ? <ReleaseCard release={latestRelease} /> : null}
          {project.releaseStatus === "tags_only" ? (
            <p className="github-state">
              Ce dépôt utilise des tags sans publier de release GitHub.
            </p>
          ) : null}
          {project.releaseStatus === "none" ? (
            <p className="github-state">Aucune version GitHub publiée pour le moment.</p>
          ) : null}
          {project.releaseStatus === "unavailable" ? (
            <p className="github-state" role="status">
              Les versions sont temporairement indisponibles. Le reste de la fiche reste
              accessible.
            </p>
          ) : null}
          {previousReleases.length ? (
            <details className="release-history">
              <summary>
                Afficher {formatNumber(previousReleases.length)} version
                {previousReleases.length > 1 ? "s" : ""} précédente
                {previousReleases.length > 1 ? "s" : ""}
              </summary>
              <div className="release-history__items">
                {previousReleases.map((release) => (
                  <ReleaseCard key={release.id} release={release} />
                ))}
              </div>
            </details>
          ) : null}
        </section>
      ) : null}

      {hasInstallation && project.installation ? (
        <section
          className="project-section project-section--split"
          id="installation"
          aria-labelledby="installation-title"
        >
          <div className="project-section__heading">
            <p className="eyebrow">Installation</p>
            <h2 id="installation-title">Commencer avec le projet.</h2>
          </div>
          <div className="installation-content">
            {project.installation.command ? (
              <pre aria-label="Commande d’installation">
                <code>{project.installation.command}</code>
              </pre>
            ) : null}
            {project.installation.steps.length ? (
              <ol>
                {project.installation.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            ) : null}
            {project.installation.compatibility.length ? (
              <ul className="compatibility-list" aria-label="Compatibilité">
                {project.installation.compatibility.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : null}
          </div>
        </section>
      ) : null}

      <section className="project-section" id="activite" aria-labelledby="activity-title">
        <div className="project-section__heading">
          <p className="eyebrow">Activité</p>
          <h2 id="activity-title">Le projet sur GitHub.</h2>
        </div>
        <div className="activity-layout">
          <dl className="activity-facts">
            <div>
              <dt>Créé le</dt>
              <dd>
                <time dateTime={project.createdAt}>{formatDate(project.createdAt)}</time>
              </dd>
            </div>
            {project.pushedAt ? (
              <div>
                <dt>Dernier code publié</dt>
                <dd>
                  <time dateTime={project.pushedAt}>{formatDate(project.pushedAt)}</time>
                </dd>
              </div>
            ) : null}
            <div>
              <dt>Branche principale</dt>
              <dd>
                <code>{project.defaultBranch}</code>
              </dd>
            </div>
          </dl>
          {hasContributors ? (
            <div className="contributors">
              <h3>Contributeurs</h3>
              <ul>
                {project.contributors?.map((contributor) => (
                  <li key={contributor.login}>
                    <ExternalLink href={contributor.profileUrl}>
                      {contributor.avatarUrl ? (
                        <img
                          src={contributor.avatarUrl}
                          alt=""
                          width="40"
                          height="40"
                          loading="lazy"
                          decoding="async"
                        />
                      ) : null}
                      <span>@{contributor.login}</span>
                    </ExternalLink>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
        {project.recentActivity?.length ? (
          <div className="recent-activity">
            <h3>Activité récente</h3>
            <ol>
              {project.recentActivity.map((activity) => (
                <li key={activity.id}>
                  <ExternalLink href={activity.url}>{activity.label}</ExternalLink>
                  <span>
                    par{" "}
                    <ExternalLink href={activity.actorUrl}>
                      @{activity.actor}
                    </ExternalLink>{" "}
                    ·{" "}
                    <time dateTime={activity.occurredAt}>
                      {formatDate(activity.occurredAt)}
                    </time>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        ) : null}
      </section>

      <section
        className="project-section project-section--split"
        id="ressources"
        aria-labelledby="resources-title"
      >
        <div className="project-section__heading">
          <p className="eyebrow">Ressources</p>
          <h2 id="resources-title">Liens utiles.</h2>
        </div>
        <div>
          <div className="resource-links">
            <ExternalLink href={project.repositoryUrl}>
              Code source sur GitHub
            </ExternalLink>
            <ExternalLink href={repositorySectionUrl(project.repositoryUrl, "issues")}>
              Consulter les issues
            </ExternalLink>
            <ExternalLink href={repositorySectionUrl(project.repositoryUrl, "releases")}>
              Voir les versions et téléchargements
            </ExternalLink>
            {project.documentationUrl ? (
              <ExternalLink href={project.documentationUrl}>
                Consulter la documentation
              </ExternalLink>
            ) : null}
          </div>
          <dl className="project-metadata">
            {project.license ? (
              <div>
                <dt>Licence</dt>
                <dd>{project.license.spdxId ?? project.license.name}</dd>
              </div>
            ) : null}
            <div>
              <dt>Dernière mise à jour GitHub</dt>
              <dd>
                <time dateTime={project.updatedAt}>{formatDate(project.updatedAt)}</time>
              </dd>
            </div>
            <div>
              <dt>Catalogue synchronisé le</dt>
              <dd>
                <time dateTime={synchronizedAt}>{formatDate(synchronizedAt)}</time>
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {hasRoadmap || hasKnownIssues || hasLessonsLearned ? (
        <section className="project-section" aria-labelledby="followup-title">
          <div className="project-section__heading">
            <p className="eyebrow">Suivi</p>
            <h2 id="followup-title">La suite du projet.</h2>
          </div>
          <div className="followup-grid">
            {hasRoadmap ? (
              <div>
                <h3>Feuille de route</h3>
                <ul className="roadmap-list">
                  {project.roadmap?.map((item) => (
                    <li key={item.title}>
                      <span>{item.status}</span>
                      {item.title}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {hasKnownIssues ? (
              <div>
                <h3>Problèmes connus</h3>
                <ul className="known-issues">
                  {project.knownIssues?.map((issue) => (
                    <KnownIssue key={issue.title} issue={issue} />
                  ))}
                </ul>
              </div>
            ) : null}
            {hasLessonsLearned ? (
              <div>
                <h3>Enseignements tirés</h3>
                <ul className="lessons-list">
                  {project.lessonsLearned?.map((lesson) => (
                    <li key={lesson}>{lesson}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {hasRelatedProjects ? (
        <section className="project-section" aria-labelledby="related-title">
          <div className="project-section__heading">
            <p className="eyebrow">À découvrir aussi</p>
            <h2 id="related-title">Projets liés.</h2>
          </div>
          <div className="related-projects">
            {project.relatedProjects?.map((relatedProject) => (
              <a
                key={relatedProject.slug}
                href={`/projets/${encodeURIComponent(relatedProject.slug)}`}
              >
                <strong>{relatedProject.name}</strong>
                {relatedProject.description ? (
                  <span>{relatedProject.description}</span>
                ) : null}
              </a>
            ))}
          </div>
        </section>
      ) : null}
    </article>
  );
}

export function ProjectDetail({
  slug,
  initialData,
}: {
  readonly slug: string;
  readonly initialData?: ProjectDetailData | undefined;
}) {
  const resource = useProjectDetail(slug, initialData);

  if (resource.status === "loading") return <ProjectDetailSkeleton />;
  if (resource.status === "error") return <ProjectsUnavailable retry={resource.retry} />;
  return <ProjectPageContent {...resource.value} />;
}

export function ProjectDetailPreview({
  project,
  synchronizedAt = "2026-01-01T00:00:00.000Z",
}: {
  readonly project: ProjectDetails;
  readonly synchronizedAt?: string;
}) {
  return (
    <ProjectPageContent
      project={project}
      synchronizedAt={synchronizedAt}
      freshness="fresh"
    />
  );
}
