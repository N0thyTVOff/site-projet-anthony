export function StaleNotice({ synchronizedAt }: { readonly synchronizedAt: string }) {
  return (
    <p className="data-notice" role="status">
      GitHub est temporairement indisponible. Les projets affichés datent du{" "}
      <time dateTime={synchronizedAt}>
        {new Intl.DateTimeFormat("fr-FR", {
          dateStyle: "medium",
          timeStyle: "short",
          timeZone: "Europe/Paris",
        }).format(new Date(synchronizedAt))}
      </time>
      .
    </p>
  );
}

export function LoadingProjects() {
  return (
    <div className="catalog-state" role="status" aria-live="polite">
      <span className="loading-pulse" aria-hidden="true" />
      <h2>Chargement des projets…</h2>
      <p>Le catalogue GitHub est en cours d’actualisation.</p>
    </div>
  );
}

export function ProjectDetailSkeleton() {
  return (
    <div className="project-skeleton" role="status" aria-live="polite">
      <span className="visually-hidden">Chargement de la fiche projet…</span>
      <div className="skeleton-line skeleton-line--eyebrow" aria-hidden="true" />
      <div className="skeleton-line skeleton-line--title" aria-hidden="true" />
      <div className="skeleton-line skeleton-line--copy" aria-hidden="true" />
      <div className="skeleton-actions" aria-hidden="true">
        <div className="skeleton-button" />
        <div className="skeleton-button" />
      </div>
      <div className="skeleton-panels" aria-hidden="true">
        <div />
        <div />
        <div />
      </div>
    </div>
  );
}

export function ProjectsUnavailable({ retry }: { readonly retry: () => void }) {
  return (
    <div className="catalog-state" role="alert">
      <p className="eyebrow">Service temporairement indisponible</p>
      <h2>Impossible de charger les projets.</h2>
      <p>Le catalogue n’a pas pu être récupéré. Vous pouvez réessayer maintenant.</p>
      <button className="button button--primary" type="button" onClick={retry}>
        Réessayer
      </button>
    </div>
  );
}
