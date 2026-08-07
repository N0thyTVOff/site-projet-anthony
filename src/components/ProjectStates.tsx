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
