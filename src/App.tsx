import { HomeProjects } from "./components/HomeProjects";
import type { ProjectData } from "./project-api";

export function App({
  initialProjects,
}: {
  readonly initialProjects?: ProjectData | undefined;
}) {
  return (
    <div className="site-shell">
      <a className="skip-link" href="#contenu">
        Aller au contenu
      </a>

      <header className="site-header">
        <a className="brand" href="#accueil" aria-label="Accueil — Anthony Viani">
          <span>AV</span>
          Anthony Viani
        </a>
        <nav aria-label="Navigation principale">
          <a href="#a-propos">À propos</a>
          <a href="#projets">Projets</a>
          <a href="#journal">Journal</a>
        </nav>
        <a className="header-link" href="https://github.com/N0thyTVOff">
          GitHub <span aria-hidden="true">↗</span>
        </a>
      </header>

      <main id="contenu" tabIndex={-1}>
        <section className="hero" id="accueil">
          <div className="hero__copy">
            <p className="eyebrow">Créateur curieux · France</p>
            <h1>
              Des idées brutes.
              <span>Des projets bien réels.</span>
            </h1>
            <p className="hero__intro">
              Je m’appelle Anthony. J’explore l’IA, je construis des outils et je partage
              ici ce que j’apprends en chemin — simplement, avec curiosité.
            </p>
            <div className="hero__actions">
              <a className="button button--primary" href="#projets">
                Découvrir mes projets
              </a>
              <a className="button button--ghost" href="https://twitch.tv/Anth_off">
                Me retrouver sur Twitch <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>
          <div className="hero__visual" aria-hidden="true">
            <div className="orbit orbit--one" />
            <div className="orbit orbit--two" />
            <div className="code-card">
              <div className="code-card__dots">
                <i />
                <i />
                <i />
              </div>
              <span>idée</span>
              <strong>→ prototype</strong>
              <em>→ projet</em>
            </div>
            <div className="floating-note">vibe &amp; build</div>
          </div>
        </section>

        <section className="about section" id="a-propos">
          <div>
            <p className="eyebrow">À propos</p>
            <h2>Créer pour comprendre.</h2>
          </div>
          <div className="about__copy">
            <p>
              À 26 ans, je travaille comme préparateur de commandes pour une base
              Bricomarché. En dehors du travail, je transforme ma curiosité pour
              l’intelligence artificielle et le numérique en projets concrets.
            </p>
            <p>
              Je « vibe code » pour le plaisir, pour apprendre et, peut-être, faire
              grandir certaines idées jusqu’à en tirer un complément de revenu.
            </p>
          </div>
          <ul className="values" aria-label="Ce qui me guide">
            <li>
              <span>01</span> Curiosité
            </li>
            <li>
              <span>02</span> Expérimentation
            </li>
            <li>
              <span>03</span> Utilité
            </li>
          </ul>
        </section>

        <section className="projects section" id="projets">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Projets sélectionnés</p>
              <h2>Ce que je construis.</h2>
            </div>
            <p>
              Des outils nés d’un besoin concret, affinés au fil des essais et partagés
              dès qu’ils peuvent être utiles.
            </p>
          </div>
          <HomeProjects initialData={initialProjects} />
        </section>

        <section className="journal section" id="journal">
          <p className="eyebrow">Journal de bord</p>
          <div className="journal__layout">
            <h2>Les coulisses arrivent.</h2>
            <p>
              Je prépare des notes courtes sur mes essais, mes erreurs et les outils qui
              m’aident à passer d’une idée à quelque chose qui fonctionne.
            </p>
            <span className="journal__marker">Écriture en cours</span>
          </div>
        </section>
      </main>

      <footer>
        <div>
          <p className="eyebrow">Restons connectés</p>
          <h2>Une idée à partager ?</h2>
        </div>
        <div className="footer-links">
          <a href="https://github.com/N0thyTVOff">
            GitHub <span aria-hidden="true">↗</span>
          </a>
          <a href="https://twitch.tv/Anth_off">
            Twitch <span aria-hidden="true">↗</span>
          </a>
        </div>
        <p className="footer-note">© 2026 Anthony Viani · Construit avec curiosité.</p>
      </footer>
    </div>
  );
}
