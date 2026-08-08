import { CompassMark, ExternalIcon } from "./Icons";

export function ProjectSiteHeader() {
  return (
    <header className="site-header">
      <a className="brand" href="/" aria-label="Accueil — Anthony Viani">
        <CompassMark className="brand__mark" />
        <span className="brand__name">Anthony Viani</span>
      </a>
      <nav aria-label="Navigation principale">
        <a href="/">Accueil</a>
        <a href="/projets">Projets</a>
      </nav>
      <a className="header-link" href="https://github.com/N0thyTVOff">
        GitHub <ExternalIcon />
      </a>
    </header>
  );
}

export function ProjectSiteFooter() {
  return (
    <footer>
      <div>
        <h2>Des projets construits avec curiosité.</h2>
        <p>Chaque dépôt public marque une nouvelle étape du parcours.</p>
      </div>
      <div className="footer-links">
        <a href="/projets">Tous les projets</a>
        <a href="https://github.com/N0thyTVOff">GitHub</a>
        <a href="https://www.twitch.tv/anth_off">Twitch</a>
      </div>
      <p className="footer-note">© 2026 Anthony Viani · Construit avec curiosité.</p>
    </footer>
  );
}

export function Breadcrumbs({
  items,
}: {
  readonly items: readonly {
    readonly label: string;
    readonly href?: string;
  }[];
}) {
  return (
    <nav className="breadcrumbs" aria-label="Fil d’Ariane">
      <ol>
        {items.map((item, index) => (
          <li key={`${item.label}-${index.toString()}`}>
            {item.href ? (
              <a href={item.href}>{item.label}</a>
            ) : (
              <span aria-current="page">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
