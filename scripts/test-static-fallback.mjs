import { mkdtemp, readFile, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createStaticFallback } from "./create-static-fallback.mjs";

const project = {
  slug: "projet-test",
  name: "Projet test",
  description: "Instantané public de test.",
};
const metadata = {
  generatedAt: "2026-08-08T00:00:00.000Z",
  synchronizedAt: "2026-08-08T00:00:00.000Z",
  freshness: "fresh",
};

const server = createServer((request, response) => {
  const pathname = new URL(request.url || "/", "http://localhost").pathname;
  response.statusCode = 200;
  if (pathname === "/api/health") {
    response.setHeader("Content-Type", "application/json");
    response.end(JSON.stringify({ status: "ok" }));
    return;
  }
  if (pathname === "/api/projects") {
    response.setHeader("Content-Type", "application/json");
    response.end(JSON.stringify({ data: [project], meta: metadata }));
    return;
  }
  if (pathname === "/api/projects/projet-test") {
    response.setHeader("Content-Type", "application/json");
    response.end(JSON.stringify({ data: project, meta: metadata }));
    return;
  }
  if (pathname === "/robots.txt") {
    response.end("User-agent: *\nAllow: /\n");
    return;
  }
  if (pathname === "/sitemap.xml") {
    response.end(
      "<urlset><url><loc>https://example.test/projets/projet-test</loc></url></urlset>",
    );
    return;
  }
  if (pathname === "/social/projects/projet-test.png") {
    response.end(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
    return;
  }
  response.end(
    `<!doctype html><title>${pathname}</title><div id="root"><main>${pathname}</main></div>`,
  );
});

const outputDirectory = await mkdtemp(join(tmpdir(), "static-fallback-"));
try {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!address || typeof address === "string")
    throw new Error("Adresse de test absente.");

  const result = await createStaticFallback(
    `http://127.0.0.1:${address.port.toString()}`,
    outputDirectory,
  );
  if (result.projects !== 1 || result.routes !== 3)
    throw new Error("Comptage incorrect.");

  const collection = JSON.parse(
    await readFile(join(outputDirectory, "api", "projects", "index.html"), "utf8"),
  );
  if (collection.data[0]?.slug !== project.slug) throw new Error("Catalogue absent.");

  const detail = JSON.parse(
    await readFile(
      join(outputDirectory, "api", "projects", project.slug, "index.html"),
      "utf8",
    ),
  );
  if (detail.data?.name !== project.name) throw new Error("Détail absent.");

  const projectPage = await readFile(
    join(outputDirectory, "projets", project.slug, "index.html"),
    "utf8",
  );
  if (
    !projectPage.includes(`/projets/${project.slug}`) ||
    !projectPage.includes('data-static-snapshot="true"')
  ) {
    throw new Error("Page SSR statique absente.");
  }

  const socialImage = await readFile(
    join(outputDirectory, "social", "projects", `${project.slug}.png`),
  );
  if (socialImage.length !== 4) throw new Error("Carte sociale absente.");

  console.log("Instantané API, pages SSR et ressources SEO statiques validés.");
} finally {
  await new Promise((resolve) => server.close(resolve));
  await rm(outputDirectory, { recursive: true, force: true });
}
