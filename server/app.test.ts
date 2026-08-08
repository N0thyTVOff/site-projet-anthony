// @vitest-environment node

import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { render } from "../src/entry-server";
import { createRequestHandler } from "./app";
import type { ServerConfig } from "./config";
import { GitHubServiceError } from "./github/errors";
import type { Logger } from "./logger";
import type { ProjectCatalog } from "./projects";

const template =
  '<!doctype html><html lang="fr"><head><!--page-head--><title>Titre par défaut</title><!--page-head-end--></head><body><div id="root"><!--app-html--></div><!--page-data--></body></html>';

function listen(server: Server): Promise<string> {
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      if (!address || typeof address === "string") {
        reject(new Error("Adresse de test indisponible."));
        return;
      }
      resolve(`http://127.0.0.1:${address.port}`);
    });
  });
}

function close(server: Server): Promise<void> {
  return new Promise((resolve, reject) => {
    server.close((error) => {
      if (error) reject(error);
      else resolve();
    });
  });
}

describe("application server", () => {
  let clientDirectory: string;
  let server: Server;
  let origin: string;
  const info = vi.fn();
  const error = vi.fn();
  const testLogger: Logger = { info, error };
  const projectCatalog: ProjectCatalog = {
    listProjects: async () => ({
      projects: [
        {
          slug: "prepatrack",
          name: "PrepaTrack",
          description: "Un projet de test.",
          status: "disponible",
          tags: ["TypeScript"],
          repositoryUrl: "https://github.com/N0thyTVOff/PrepaTrack",
          featured: false,
          homepageUrl: null,
          primaryLanguage: "TypeScript",
          languages: [{ name: "TypeScript", bytes: 100 }],
          license: null,
          starsCount: 1,
          forksCount: 0,
          openIssuesCount: 0,
          defaultBranch: "main",
          createdAt: "2026-08-01T00:00:00.000Z",
          updatedAt: "2026-08-08T00:00:00.000Z",
          pushedAt: "2026-08-08T00:00:00.000Z",
        },
      ],
      synchronizedAt: "2026-08-08T00:00:00.000Z",
      freshness: "fresh",
    }),
    getProjectDetails: async () => ({
      releaseStatus: "none",
      releases: [],
      recentActivity: [],
      githubDetailsSynchronizedAt: "2026-08-08T00:01:00.000Z",
      githubDetailsFreshness: "fresh",
    }),
  };

  beforeAll(async () => {
    clientDirectory = await mkdtemp(join(tmpdir(), "anthony-site-"));
    await writeFile(join(clientDirectory, "robots.txt"), "User-agent: *\n");
    await writeFile(join(clientDirectory, ".env"), "SECRET=not-public\n");
    const assetsDirectory = join(clientDirectory, "assets");
    await import("node:fs/promises").then(({ mkdir }) => mkdir(assetsDirectory));
    await writeFile(join(assetsDirectory, "application.js"), "console.info('ok');\n");

    const config: ServerConfig = {
      host: "127.0.0.1",
      port: 3000,
      clientDirectory,
      production: false,
      canonicalOrigin: "https://aviani.powernode.fr",
      github: {
        owner: "N0thyTVOff",
        cacheTtlMs: 300_000,
        requestTimeoutMs: 10_000,
      },
    };

    server = createServer(
      createRequestHandler({
        config,
        template,
        logger: testLogger,
        projectCatalog,
        renderPage: (pathname, _pageData, status) => {
          if (pathname === "/erreur") {
            throw new Error("message-secret-à-ne-pas-exposer");
          }
          return {
            html: `<main>Page ${pathname}</main>`,
            status,
          };
        },
      }),
    );
    origin = await listen(server);
  });

  afterAll(async () => {
    await close(server);
    await rm(clientDirectory, { recursive: true, force: true });
  });

  it("expose une route de santé minimale", async () => {
    const response = await fetch(`${origin}/api/health?ignored=secret`);
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-request-id")).toBeTruthy();
    await expect(response.json()).resolves.toEqual({
      data: { status: "ok" },
      meta: { generatedAt: expect.any(String) },
    });
    expect(info).toHaveBeenCalledWith(
      "request_completed",
      expect.objectContaining({ pathname: "/api/health", status: 200 }),
    );
  });

  it("expose le contrat de liste et de détail des projets", async () => {
    const listResponse = await fetch(`${origin}/api/projects`);
    const listPayload = (await listResponse.json()) as { data: Array<{ slug: string }> };
    expect(listResponse.status).toBe(200);
    expect(listPayload.data[0]?.slug).toBe("prepatrack");
    expect((await (await fetch(`${origin}/api/projects`)).json()).meta).toMatchObject({
      synchronizedAt: "2026-08-08T00:00:00.000Z",
      freshness: "fresh",
    });

    const detailResponse = await fetch(`${origin}/api/projects/PREPATRACK`);
    const detailPayload = (await detailResponse.json()) as {
      data: { name: string; releaseStatus: string };
    };
    expect(detailResponse.status).toBe(200);
    expect(detailPayload.data.name).toBe("PrepaTrack");
    expect(detailPayload.data.releaseStatus).toBe("none");
  });

  it("normalise les erreurs API", async () => {
    const missingProject = await fetch(`${origin}/api/projects/inconnu`);
    const projectError = (await missingProject.json()) as {
      error: { code: string; requestId: string };
    };
    expect(missingProject.status).toBe(404);
    expect(projectError.error.code).toBe("PROJECT_NOT_FOUND");
    expect(projectError.error.requestId).toBeTruthy();

    const missingRoute = await fetch(`${origin}/api/inconnue`);
    await expect(missingRoute.json()).resolves.toMatchObject({
      error: { code: "API_ROUTE_NOT_FOUND" },
    });

    const invalidSlug = await fetch(`${origin}/api/projects/%E0%A4%A`);
    expect(invalidSlug.status).toBe(400);
    await expect(invalidSlug.json()).resolves.toMatchObject({
      error: { code: "INVALID_PROJECT_SLUG" },
    });
  });

  it("refuse les méthodes non prises en charge", async () => {
    const response = await fetch(`${origin}/api/health`, { method: "POST" });
    expect(response.status).toBe(405);
    expect(response.headers.get("allow")).toBe("GET, HEAD");
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "METHOD_NOT_ALLOWED" },
    });
  });

  it("sert les ressources avec des politiques de cache adaptées", async () => {
    const asset = await fetch(`${origin}/assets/application.js`);
    expect(asset.status).toBe(200);
    expect(asset.headers.get("content-type")).toContain("text/javascript");
    expect(asset.headers.get("cache-control")).toContain("immutable");

    const publicFile = await fetch(`${origin}/robots.txt`);
    expect(publicFile.status).toBe(200);
    expect(publicFile.headers.get("cache-control")).toBe("public, max-age=3600");
    await expect(publicFile.text()).resolves.toContain(
      "Sitemap: https://aviani.powernode.fr/sitemap.xml",
    );

    const sitemap = await fetch(`${origin}/sitemap.xml`);
    expect(sitemap.status).toBe(200);
    expect(sitemap.headers.get("content-type")).toContain("application/xml");
    const sitemapBody = await sitemap.text();
    expect(sitemapBody).toContain("https://aviani.powernode.fr/projets/prepatrack");
    expect(sitemapBody).toContain("2026-08-08T00:00:00.000Z");

    const socialImage = await fetch(`${origin}/social/projects/prepatrack.png`);
    expect(socialImage.status).toBe(200);
    expect(socialImage.headers.get("content-type")).toContain("image/png");
    const socialImageBytes = new Uint8Array(await socialImage.arrayBuffer());
    expect(new TextDecoder().decode(socialImageBytes.slice(1, 4))).toBe("PNG");

    const hiddenFile = await fetch(`${origin}/.env`);
    expect(hiddenFile.status).toBe(404);
    expect(await hiddenFile.text()).toContain("Page /.env");
    expect(await (await fetch(`${origin}/.env`)).text()).not.toContain("not-public");
  });

  it("rend les pages et conserve leur statut HTTP", async () => {
    const page = await fetch(`${origin}/projets/prepatrack`);
    expect(page.status).toBe(200);
    const pageBody = await page.text();
    expect(pageBody).toContain("Page /projets/prepatrack");
    expect(pageBody).toContain("<title>PrepaTrack — projet d’Anthony Viani</title>");
    expect(pageBody).toContain(
      '<link rel="canonical" href="https://aviani.powernode.fr/projets/prepatrack"',
    );
    expect(pageBody).toContain('"@type":"SoftwareSourceCode"');
    expect(page.headers.get("cache-control")).toBe("no-cache");
    expect(await (await fetch(`${origin}/projets`)).text()).toContain('id="page-data"');

    const missingPage = await fetch(`${origin}/absente`);
    expect(missingPage.status).toBe(404);
    expect(missingPage.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    const missingBody = await missingPage.text();
    expect(missingBody).toContain("Page /absente");
    expect(missingBody).toContain('content="noindex, nofollow"');
  });

  it("livre le contenu essentiel d’un projet dans le HTML avant JavaScript", async () => {
    const ssrServer = createServer(
      createRequestHandler({
        config: {
          host: "127.0.0.1",
          port: 3000,
          clientDirectory,
          production: false,
          canonicalOrigin: "https://aviani.powernode.fr",
          github: {
            owner: "N0thyTVOff",
            cacheTtlMs: 300_000,
            requestTimeoutMs: 10_000,
          },
        },
        template,
        projectCatalog,
        logger: testLogger,
        renderPage: render,
      }),
    );
    const ssrOrigin = await listen(ssrServer);
    try {
      const response = await fetch(`${ssrOrigin}/projets/prepatrack`);
      const body = await response.text();
      const hydrationDataPosition = body.indexOf('id="page-data"');
      expect(response.status).toBe(200);
      expect(body).toContain("<title>PrepaTrack — projet d’Anthony Viani</title>");
      expect(body).toContain("Consulter le code sur GitHub");
      expect(body.indexOf("PrepaTrack")).toBeGreaterThan(-1);
      expect(body.indexOf("PrepaTrack")).toBeLessThan(hydrationDataPosition);
    } finally {
      await close(ssrServer);
    }
  });

  it("redirige HTTP et www vers l’origine canonique en production", async () => {
    const canonicalServer = createServer(
      createRequestHandler({
        config: {
          host: "127.0.0.1",
          port: 3000,
          clientDirectory,
          production: true,
          canonicalOrigin: "https://aviani.powernode.fr",
          github: {
            owner: "N0thyTVOff",
            token: "test-token",
            cacheTtlMs: 300_000,
            requestTimeoutMs: 10_000,
          },
        },
        template,
        projectCatalog,
        logger: testLogger,
        renderPage: () => ({ html: "", status: 200 }),
      }),
    );
    const canonicalTestOrigin = await listen(canonicalServer);
    try {
      const response = await fetch(`${canonicalTestOrigin}/projets?source=test`, {
        redirect: "manual",
        headers: {
          "x-forwarded-host": "www.aviani.powernode.fr",
          "x-forwarded-proto": "http",
        },
      });
      expect(response.status).toBe(308);
      expect(response.headers.get("location")).toBe(
        "https://aviani.powernode.fr/projets?source=test",
      );
    } finally {
      await close(canonicalServer);
    }
  });

  it("applique les redirections permanentes et les vraies 404 projet", async () => {
    const uppercase = await fetch(`${origin}/projets/PREPATRACK`, {
      redirect: "manual",
    });
    expect(uppercase.status).toBe(308);
    expect(uppercase.headers.get("location")).toBe("/projets/prepatrack");

    const trailingSlash = await fetch(`${origin}/projets/prepatrack/`, {
      redirect: "manual",
    });
    expect(trailingSlash.status).toBe(308);
    expect(trailingSlash.headers.get("location")).toBe("/projets/prepatrack");

    const missingProjectPage = await fetch(`${origin}/projets/inconnu`);
    expect(missingProjectPage.status).toBe(404);
  });

  it("ne renvoie pas de corps pour une requête HEAD", async () => {
    const response = await fetch(`${origin}/api/health`, { method: "HEAD" });
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("");
  });

  it("masque le détail des erreurs internes", async () => {
    const response = await fetch(`${origin}/erreur`);
    const body = await response.text();
    expect(response.status).toBe(500);
    expect(body).toContain("Une erreur interne est survenue");
    expect(body).not.toContain("message-secret");
    expect(error).toHaveBeenCalledWith(
      "request_failed",
      expect.objectContaining({ pathname: "/erreur", status: 500, errorType: "Error" }),
    );
  });

  it("normalise une limitation du service GitHub", async () => {
    const rateLimitedCatalog: ProjectCatalog = {
      listProjects: async () => {
        throw new GitHubServiceError("rate_limited", "détail interne", 120);
      },
    };
    const config: ServerConfig = {
      host: "127.0.0.1",
      port: 3000,
      clientDirectory,
      production: false,
      canonicalOrigin: "https://aviani.powernode.fr",
      github: {
        owner: "N0thyTVOff",
        cacheTtlMs: 300_000,
        requestTimeoutMs: 10_000,
      },
    };
    const rateLimitedServer = createServer(
      createRequestHandler({
        config,
        template,
        projectCatalog: rateLimitedCatalog,
        logger: testLogger,
        renderPage: () => ({ html: "", status: 200 }),
      }),
    );
    const rateLimitedOrigin = await listen(rateLimitedServer);
    try {
      const response = await fetch(`${rateLimitedOrigin}/api/projects`);
      expect(response.status).toBe(503);
      expect(response.headers.get("retry-after")).toBe("120");
      await expect(response.json()).resolves.toMatchObject({
        error: { code: "GITHUB_RATE_LIMITED" },
      });
    } finally {
      await close(rateLimitedServer);
    }
  });

  it("rend un état HTML indisponible avec le statut et le délai adaptés", async () => {
    const unavailableCatalog: ProjectCatalog = {
      listProjects: async () => {
        throw new GitHubServiceError("rate_limited", "détail interne", 90);
      },
    };
    const config: ServerConfig = {
      host: "127.0.0.1",
      port: 3000,
      clientDirectory,
      production: false,
      canonicalOrigin: "https://aviani.powernode.fr",
      github: {
        owner: "N0thyTVOff",
        cacheTtlMs: 300_000,
        requestTimeoutMs: 10_000,
      },
    };
    const unavailableServer = createServer(
      createRequestHandler({
        config,
        template,
        projectCatalog: unavailableCatalog,
        logger: testLogger,
        renderPage: render,
      }),
    );
    const unavailableOrigin = await listen(unavailableServer);
    try {
      const response = await fetch(`${unavailableOrigin}/projets`);
      expect(response.status).toBe(503);
      expect(response.headers.get("retry-after")).toBe("90");
      expect(await response.text()).toContain("Impossible de charger les projets");
    } finally {
      await close(unavailableServer);
    }
  });

  it("échappe les données hydratées avant leur insertion dans le HTML", async () => {
    const unsafeCatalog: ProjectCatalog = {
      listProjects: async () => ({
        ...(await projectCatalog.listProjects()),
        projects: [
          {
            ...(await projectCatalog.listProjects()).projects[0]!,
            description: "</script><script>indésirable</script>",
          },
        ],
      }),
    };
    const config: ServerConfig = {
      host: "127.0.0.1",
      port: 3000,
      clientDirectory,
      production: false,
      canonicalOrigin: "https://aviani.powernode.fr",
      github: {
        owner: "N0thyTVOff",
        cacheTtlMs: 300_000,
        requestTimeoutMs: 10_000,
      },
    };
    const safeServer = createServer(
      createRequestHandler({
        config,
        template,
        projectCatalog: unsafeCatalog,
        logger: testLogger,
        renderPage: (_pathname, _pageData, status) => ({ html: "", status }),
      }),
    );
    const safeOrigin = await listen(safeServer);
    try {
      const body = await (await fetch(`${safeOrigin}/projets`)).text();
      expect(body).not.toContain("</script><script>indésirable");
      expect(body).toContain("\\u003c/script\\u003e");
    } finally {
      await close(safeServer);
    }
  });

  it("exige le point d’injection du rendu serveur", () => {
    const config: ServerConfig = {
      host: "127.0.0.1",
      port: 3000,
      clientDirectory,
      production: false,
      canonicalOrigin: "https://aviani.powernode.fr",
      github: {
        owner: "N0thyTVOff",
        cacheTtlMs: 300_000,
        requestTimeoutMs: 10_000,
      },
    };
    expect(() =>
      createRequestHandler({
        config,
        template: "<html></html>",
        projectCatalog,
        renderPage: () => ({ html: "", status: 200 }),
      }),
    ).toThrow("point d’injection SSR");
  });

  it("exige le point d’injection des données hydratées", () => {
    const config: ServerConfig = {
      host: "127.0.0.1",
      port: 3000,
      clientDirectory,
      production: false,
      canonicalOrigin: "https://aviani.powernode.fr",
      github: {
        owner: "N0thyTVOff",
        cacheTtlMs: 300_000,
        requestTimeoutMs: 10_000,
      },
    };
    expect(() =>
      createRequestHandler({
        config,
        template: '<div id="root"><!--app-html--></div>',
        projectCatalog,
        renderPage: () => ({ html: "", status: 200 }),
      }),
    ).toThrow("données d’hydratation");
  });

  it("exige le point d’injection des métadonnées SEO", () => {
    const config: ServerConfig = {
      host: "127.0.0.1",
      port: 3000,
      clientDirectory,
      production: false,
      canonicalOrigin: "https://aviani.powernode.fr",
      github: {
        owner: "N0thyTVOff",
        cacheTtlMs: 300_000,
        requestTimeoutMs: 10_000,
      },
    };
    expect(() =>
      createRequestHandler({
        config,
        template: '<div id="root"><!--app-html--></div><!--page-data-->',
        projectCatalog,
        renderPage: () => ({ html: "", status: 200 }),
      }),
    ).toThrow("métadonnées SEO");
  });

  it("exige la fin du bloc de métadonnées SEO", () => {
    const config: ServerConfig = {
      host: "127.0.0.1",
      port: 3000,
      clientDirectory,
      production: false,
      canonicalOrigin: "https://aviani.powernode.fr",
      github: {
        owner: "N0thyTVOff",
        cacheTtlMs: 300_000,
        requestTimeoutMs: 10_000,
      },
    };
    expect(() =>
      createRequestHandler({
        config,
        template: '<!--page-head--><div id="root"><!--app-html--></div><!--page-data-->',
        projectCatalog,
        renderPage: () => ({ html: "", status: 200 }),
      }),
    ).toThrow("fin des métadonnées SEO");
  });
});
