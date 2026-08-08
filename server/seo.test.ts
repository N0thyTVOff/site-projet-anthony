// @vitest-environment node

import { describe, expect, it } from "vitest";
import { projectFixture } from "../src/test/project-fixture";
import type { ProjectDetails } from "../src/types/project-details";
import {
  createProjectSocialImage,
  createProjectSocialImageSvg,
  createSeoDocument,
  createSitemap,
  isProjectIndexable,
} from "./seo";

const origin = "https://aviani.powernode.fr";

function project(values: Partial<ProjectDetails> = {}): ProjectDetails {
  return { ...projectFixture(), ...values };
}

describe("référencement serveur", () => {
  it.each([
    ["PrepaTrack", "prepatrack"],
    ["Assistant IA", "assistant-ia"],
  ])("génère des métadonnées uniques et absolues pour %s", (name, slug) => {
    const details = project({ name, slug, description: `Présentation de ${name}.` });
    const seo = createSeoDocument(
      `/projets/${slug}`,
      {
        kind: "project",
        project: details,
        synchronizedAt: "2026-08-08T00:00:00.000Z",
        freshness: "fresh",
      },
      origin,
    );

    expect(seo.indexable).toBe(true);
    expect(seo.head).toContain(`<title>${name} — projet d’Anthony Viani</title>`);
    expect(seo.head).toContain(`href="${origin}/projets/${slug}"`);
    expect(seo.head).toContain(`${origin}/social/projects/${slug}.png`);
    expect(seo.head).toContain('"@type":"Person"');
    expect(seo.head).toContain('"@type":"BreadcrumbList"');
    expect(seo.head).toContain('"@type":"SoftwareSourceCode"');
    expect(seo.head).not.toContain("aggregateRating");
    const structuredData =
      /<script type="application\/ld\+json">(?<json>.+)<\/script>/u.exec(seo.head)?.groups
        ?.json;
    expect(structuredData).toBeDefined();
    expect(() => JSON.parse(structuredData ?? "")).not.toThrow();
  });

  it("réserve SoftwareApplication aux applications explicitement identifiées", () => {
    const sourceCode = createSeoDocument(
      "/projets/bibliotheque",
      {
        kind: "project",
        project: project({ slug: "bibliotheque", homepageUrl: "https://example.fr" }),
        synchronizedAt: "2026-08-08T00:00:00.000Z",
        freshness: "fresh",
      },
      origin,
    );
    const webApplication = createSeoDocument(
      "/projets/application",
      {
        kind: "project",
        project: project({
          slug: "application",
          tags: ["web-application"],
          homepageUrl: "https://app.example.fr",
        }),
        synchronizedAt: "2026-08-08T00:00:00.000Z",
        freshness: "fresh",
      },
      origin,
    );

    expect(sourceCode.head).not.toContain('"@type":"SoftwareApplication"');
    expect(webApplication.head).toContain('"@type":"SoftwareApplication"');
    expect(webApplication.head).not.toContain('"review":');
  });

  it("désindexe une page inexistante et les dépôts sans contenu minimum", () => {
    const emptyProject = project({
      description: "",
      overview: undefined,
      features: undefined,
      languages: [],
      pushedAt: null,
    });
    const notFound = createSeoDocument("/inconnue", { kind: "not-found" }, origin);

    expect(isProjectIndexable(emptyProject)).toBe(false);
    expect(notFound.indexable).toBe(false);
    expect(notFound.head).toContain('content="noindex, nofollow"');
    expect(notFound.head).toContain("Page introuvable");
  });

  it("génère un sitemap à partir des seuls projets indexables", () => {
    const sitemap = createSitemap(
      [
        project(),
        project({
          slug: "vide",
          description: "",
          languages: [],
          pushedAt: null,
        }),
        project({ slug: "masque", noIndex: true }),
      ],
      origin,
    );

    expect(sitemap).toContain(`${origin}/projets/prepatrack`);
    expect(sitemap).toContain("<lastmod>2026-08-08T00:00:00.000Z</lastmod>");
    expect(sitemap).not.toContain("/projets/vide");
    expect(sitemap).not.toContain("/projets/masque");
  });

  it("échappe le contenu et génère une vraie carte sociale PNG", async () => {
    const details = project({
      name: "Projet <fiable>",
      description: "Créer & partager.",
    });
    const source = createProjectSocialImageSvg(details);
    const image = await createProjectSocialImage(details);

    expect(source).toContain("Projet &lt;fiable&gt;");
    expect(source).toContain("Créer &amp; partager.");
    expect(source).not.toContain("Projet <fiable>");
    expect(image.subarray(1, 4).toString("ascii")).toBe("PNG");
  });
});
