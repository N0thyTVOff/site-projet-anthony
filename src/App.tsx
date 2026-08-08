import { HomeProjects } from "./components/HomeProjects";
import { ArrowIcon, CompassMark, ExternalIcon } from "./components/Icons";
import type { ProjectData } from "./project-api";

export function App({
  initialProjects,
}: {
  readonly initialProjects?: ProjectData | undefined;
}) {
  return (
    <div className="site-shell site-shell--home">
      <a className="skip-link" href="#contenu">
        Aller au contenu
      </a>

      <header className="site-header site-header--home">
        <a className="brand" href="#accueil" aria-label="Accueil — Anthony Viani">
          <CompassMark className="brand__mark" />
          <span className="brand__name">Anthony Viani</span>
        </a>
        <nav aria-label="Navigation principale">
          <a href="#a-propos">À propos</a>
          <a href="#projets">Projets</a>
          <a href="#journal">Journal</a>
        </nav>
        <a className="header-link" href="https://github.com/N0thyTVOff">
          GitHub <ExternalIcon />
        </a>
      </header>

      <main id="contenu" tabIndex={-1}>
        <section className="route-hero" id="accueil">
          <div className="route-hero__terrain" aria-hidden="true" />
          <svg
            aria-hidden="true"
            className="route-hero__course"
            preserveAspectRatio="none"
            viewBox="0 0 1400 720"
          >
            <path
              className="course-line course-line--shadow"
              d="M228 202 C380 225 420 300 575 282 S790 135 920 215 S1080 395 1188 312 S1260 178 1360 126"
            />
            <path
              className="course-line course-line--active"
              d="M228 202 C380 225 420 300 575 282 S790 135 920 215 S1080 395 1188 312 S1260 178 1360 126"
            />
            {[
              { label: "02", x: 575, y: 282 },
              { label: "03", x: 920, y: 215 },
              { label: "04", x: 1188, y: 312 },
            ].map(({ label, x, y }) => (
              <g
                className="course-point"
                key={`${x.toString()}-${y.toString()}`}
                transform={`translate(${x.toString()} ${y.toString()})`}
              >
                <circle r="26" />
                <circle r="7" />
                <text x="0" y="-40">
                  {label}
                </text>
              </g>
            ))}
            <path className="course-finish" d="m1360 126-34-12 12 34 22-22Z" />
          </svg>

          <div className="route-hero__identity">
            <div className="identity-control" aria-hidden="true">
              <span>01</span>
              <div className="identity-control__portrait">
                <img src="/portrait-topographic.webp" alt="" />
              </div>
            </div>
            <div className="route-hero__copy">
              <h1>Anthony Viani</h1>
              <p className="route-hero__location">Créateur curieux · France</p>
              <p className="route-hero__statement">Je construis pour comprendre.</p>
              <p className="route-hero__intro">
                J’explore l’intelligence artificielle et le numérique en transformant des
                besoins concrets en projets publics, utiles et perfectibles.
              </p>
              <div className="route-hero__actions">
                <a className="course-action" href="#projets">
                  <span className="course-action__control" aria-hidden="true" />
                  <span>Découvrir mes projets</span>
                  <ArrowIcon />
                </a>
                <a className="quiet-link" href="https://twitch.tv/Anth_off">
                  Me retrouver sur Twitch <ExternalIcon />
                </a>
              </div>
            </div>
          </div>

          <ol className="route-hero__legend" aria-label="Parcours de la page">
            <li>
              <span>02</span> Projets publics
            </li>
            <li>
              <span>03</span> Démarche
            </li>
            <li>
              <span>04</span> Journal
            </li>
          </ol>
        </section>

        <section className="projects section" id="projets">
          <div className="section-heading section-heading--projects">
            <div>
              <span className="section-control" aria-hidden="true">
                02
              </span>
              <h2>Ce que je construis.</h2>
            </div>
            <p>
              Des outils nés d’un besoin concret, affinés au fil des essais et partagés
              dès qu’ils peuvent être utiles.
            </p>
          </div>
          <HomeProjects initialData={initialProjects} />
        </section>

        <section className="about section" id="a-propos">
          <div className="section-heading section-heading--route">
            <span className="section-control" aria-hidden="true">
              03
            </span>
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
              <span aria-hidden="true" />
              <strong>Curiosité</strong>
            </li>
            <li>
              <span aria-hidden="true" />
              <strong>Expérimentation</strong>
            </li>
            <li>
              <span aria-hidden="true" />
              <strong>Utilité</strong>
            </li>
          </ul>
        </section>

        <section className="journal section" id="journal">
          <div className="journal__layout">
            <div>
              <span className="section-control" aria-hidden="true">
                04
              </span>
              <h2>Les coulisses arrivent.</h2>
            </div>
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
          <h2>Une idée à partager ?</h2>
          <p>Le prochain trajet peut commencer par une conversation.</p>
        </div>
        <div className="footer-links">
          <a href="https://github.com/N0thyTVOff">
            GitHub <ExternalIcon />
          </a>
          <a href="https://twitch.tv/Anth_off">
            Twitch <ExternalIcon />
          </a>
        </div>
        <p className="footer-note">© 2026 Anthony Viani · Construit avec curiosité.</p>
      </footer>
    </div>
  );
}
