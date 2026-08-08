import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const DEFAULT_PORT = 4397;
const PROJECT_SLUG_PATTERN = /^[a-z0-9][a-z0-9-]*$/u;

async function responseBody(url, type = "text") {
  const response = await fetch(url, {
    headers: { Accept: type === "json" ? "application/json" : "*/*" },
    redirect: "error",
  });
  if (!response.ok)
    throw new Error(`Ressource statique indisponible (${response.status}).`);
  if (type === "json") return response.json();
  if (type === "bytes") return new Uint8Array(await response.arrayBuffer());
  return response.text();
}

async function writeRoute(outputDirectory, pathname, content) {
  const relativePath = pathname === "/" ? "" : pathname.replace(/^\//u, "");
  const directory = join(outputDirectory, relativePath);
  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, "index.html"), content);
}

function markStaticPage(content) {
  const root = '<div id="root">';
  if (!content.includes(root)) {
    throw new Error("Le HTML SSR ne contient pas la racine attendue.");
  }
  return content.replace(root, '<div id="root" data-static-snapshot="true">');
}

function projectSlugs(payload) {
  if (!payload || typeof payload !== "object" || !Array.isArray(payload.data)) {
    throw new Error("Le catalogue statique reçu est invalide.");
  }
  return payload.data.map((project) => {
    const slug = project && typeof project === "object" ? project.slug : undefined;
    if (typeof slug !== "string" || !PROJECT_SLUG_PATTERN.test(slug)) {
      throw new Error("Un slug GitHub ne peut pas être publié statiquement.");
    }
    return slug;
  });
}

export async function createStaticFallback(baseUrl, outputDirectory) {
  const health = await responseBody(`${baseUrl}/api/health`, "json");
  const projects = await responseBody(`${baseUrl}/api/projects`, "json");
  const slugs = projectSlugs(projects);

  await writeRoute(outputDirectory, "/api/health", `${JSON.stringify(health)}\n`);
  await writeRoute(outputDirectory, "/api/projects", `${JSON.stringify(projects)}\n`);

  for (const slug of slugs) {
    const encodedSlug = encodeURIComponent(slug);
    const detail = await responseBody(`${baseUrl}/api/projects/${encodedSlug}`, "json");
    await writeRoute(
      outputDirectory,
      `/api/projects/${slug}`,
      `${JSON.stringify(detail)}\n`,
    );
  }

  const routes = ["/", "/projets", ...slugs.map((slug) => `/projets/${slug}`)];
  for (const route of routes) {
    await writeRoute(
      outputDirectory,
      route,
      markStaticPage(await responseBody(`${baseUrl}${route}`)),
    );
  }

  await writeFile(
    join(outputDirectory, "robots.txt"),
    await responseBody(`${baseUrl}/robots.txt`),
  );
  await writeFile(
    join(outputDirectory, "sitemap.xml"),
    await responseBody(`${baseUrl}/sitemap.xml`),
  );

  for (const slug of slugs) {
    const socialDirectory = join(outputDirectory, "social", "projects");
    await mkdir(socialDirectory, { recursive: true });
    await writeFile(
      join(socialDirectory, `${slug}.png`),
      await responseBody(
        `${baseUrl}/social/projects/${encodeURIComponent(slug)}.png`,
        "bytes",
      ),
    );
  }

  return { projects: slugs.length, routes: routes.length };
}

async function waitForServer(baseUrl, child) {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    if (child.exitCode !== null)
      throw new Error("Le serveur de génération s’est arrêté.");
    try {
      const response = await fetch(`${baseUrl}/api/health`);
      if (response.ok) return;
    } catch {
      // Le serveur peut prendre quelques instants à charger son bundle.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error("Le serveur de génération n’a pas démarré à temps.");
}

async function stopServer(child) {
  if (child.exitCode !== null) return;
  child.kill("SIGTERM");
  await Promise.race([
    new Promise((resolve) => child.once("exit", resolve)),
    new Promise((resolve) => setTimeout(resolve, 5_000)),
  ]);
  if (child.exitCode === null) child.kill("SIGKILL");
}

async function run() {
  const token = process.env.GITHUB_API_TOKEN?.trim();
  if (!token)
    throw new Error("GITHUB_API_TOKEN est requis pour l’instantané de release.");

  const port = Number(process.env.STATIC_FALLBACK_PORT || DEFAULT_PORT);
  if (!Number.isInteger(port) || port < 1024 || port > 65_535) {
    throw new Error("STATIC_FALLBACK_PORT est invalide.");
  }

  const baseUrl = `http://127.0.0.1:${port.toString()}`;
  const child = spawn(process.execPath, ["server-dist/index.js"], {
    env: {
      ...process.env,
      NODE_ENV: "development",
      APP_HOST: "127.0.0.1",
      APP_PORT: port.toString(),
      APP_CLIENT_DIR: "dist",
      APP_CANONICAL_ORIGIN:
        process.env.APP_CANONICAL_ORIGIN || "https://aviani.powernode.fr",
      GITHUB_API_TOKEN: token,
    },
    stdio: "ignore",
  });

  try {
    await waitForServer(baseUrl, child);
    const result = await createStaticFallback(baseUrl, "dist");
    console.log(
      `${result.projects.toString()} projets et ${result.routes.toString()} pages statiques générés.`,
    );
  } finally {
    await stopServer(child);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await run();
}
