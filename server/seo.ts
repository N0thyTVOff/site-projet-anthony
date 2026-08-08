import type { PageData } from "../src/types/page";
import type { ProjectDetails } from "../src/types/project-details";
import sharp from "sharp";

const SITE_NAME = "Anthony Viani";
const DEFAULT_DESCRIPTION =
  "Le blog personnel d’Anthony Viani : projets numériques, intelligence artificielle et retours d’expérience.";
const SOCIAL_IMAGE_WIDTH = 1200;
const SOCIAL_IMAGE_HEIGHT = 630;

export interface SeoDocument {
  readonly head: string;
  readonly indexable: boolean;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function escapeXml(value: string): string {
  return escapeHtml(value).replaceAll("'", "&apos;");
}

function serializeStructuredData(value: unknown): string {
  return JSON.stringify(value)
    .replaceAll("<", "\\u003c")
    .replaceAll(">", "\\u003e")
    .replaceAll("&", "\\u0026")
    .replaceAll("\u2028", "\\u2028")
    .replaceAll("\u2029", "\\u2029");
}

function absoluteUrl(origin: string, pathname: string): string {
  return new URL(pathname, origin).toString();
}

function summarize(value: string, maximumLength = 160): string {
  const normalized = value.replaceAll(/\s+/gu, " ").trim();
  if (normalized.length <= maximumLength) return normalized;
  const shortened = normalized.slice(0, maximumLength - 1);
  const lastSpace = shortened.lastIndexOf(" ");
  return `${shortened.slice(0, Math.max(lastSpace, maximumLength - 24)).trim()}…`;
}

function projectDescription(project: ProjectDetails): string {
  const description =
    project.overview?.trim() ||
    project.description.trim() ||
    project.features?.[0]?.description.trim();
  return description
    ? summarize(description)
    : `Découvrez ${project.name}, un projet public créé par Anthony Viani.`;
}

export function isProjectIndexable(project: ProjectDetails): boolean {
  if (project.noIndex) return false;
  const hasMeaningfulDescription = Boolean(
    project.overview?.trim() || project.description.trim() || project.features?.length,
  );
  const hasRepositoryContent =
    project.pushedAt !== null || project.languages.some((language) => language.bytes > 0);
  return hasMeaningfulDescription && hasRepositoryContent;
}

function applicationCategory(project: ProjectDetails): string | undefined {
  const tags = new Set(project.tags.map((tag) => tag.toLocaleLowerCase("en")));
  if (tags.has("web-application") || tags.has("web-app")) return "WebApplication";
  if (tags.has("mobile-application") || tags.has("mobile-app")) {
    return "MobileApplication";
  }
  if (tags.has("game")) return "GameApplication";
  return undefined;
}

function personStructuredData(origin: string) {
  return {
    "@type": "Person",
    "@id": `${origin}/#anthony-viani`,
    name: "Anthony Viani",
    url: `${origin}/`,
    sameAs: ["https://github.com/N0thyTVOff", "https://www.twitch.tv/anth_off"],
  };
}

function breadcrumbStructuredData(
  origin: string,
  items: readonly { readonly name: string; readonly pathname: string }[],
) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(origin, item.pathname),
    })),
  };
}

function projectStructuredData(project: ProjectDetails, origin: string) {
  const canonicalUrl = absoluteUrl(
    origin,
    `/projets/${encodeURIComponent(project.slug)}`,
  );
  const programmingLanguages = project.languages.map((language) => language.name);
  const sourceCode = {
    "@type": "SoftwareSourceCode",
    "@id": `${canonicalUrl}#source-code`,
    name: project.name,
    description: projectDescription(project),
    url: canonicalUrl,
    codeRepository: project.repositoryUrl,
    dateCreated: project.createdAt,
    dateModified: project.updatedAt,
    ...(programmingLanguages.length ? { programmingLanguage: programmingLanguages } : {}),
    ...(project.license?.spdxId
      ? { license: `https://spdx.org/licenses/${project.license.spdxId}.html` }
      : {}),
    author: { "@id": `${origin}/#anthony-viani` },
  };
  const category = applicationCategory(project);
  const application =
    category && project.homepageUrl
      ? {
          "@type": "SoftwareApplication",
          "@id": `${canonicalUrl}#application`,
          name: project.name,
          description: projectDescription(project),
          url: project.homepageUrl,
          applicationCategory: category,
          author: { "@id": `${origin}/#anthony-viani` },
          ...(project.installation?.compatibility.length
            ? { operatingSystem: project.installation.compatibility }
            : {}),
        }
      : undefined;
  return application ? [sourceCode, application] : [sourceCode];
}

function canonicalPath(pathname: string, pageData: PageData): string {
  if (pageData.kind === "home") return "/";
  if (pageData.kind === "catalog") return "/projets";
  if (pageData.kind === "project") {
    return `/projets/${encodeURIComponent(pageData.project.slug)}`;
  }
  return pathname;
}

function pagePresentation(pageData: PageData): {
  readonly title: string;
  readonly description: string;
  readonly imagePath: string;
  readonly indexable: boolean;
  readonly type: "website" | "article";
} {
  if (pageData.kind === "project") {
    return {
      title: `${pageData.project.name} — projet d’Anthony Viani`,
      description: projectDescription(pageData.project),
      imagePath: `/social/projects/${encodeURIComponent(pageData.project.slug)}.png`,
      indexable: isProjectIndexable(pageData.project),
      type: "article",
    };
  }
  if (pageData.kind === "catalog") {
    return {
      title: "Projets d’Anthony Viani — créations et expérimentations",
      description:
        "Explorez les projets publics d’Anthony Viani, leurs technologies, versions et évolutions sur GitHub.",
      imagePath: "/og.png",
      indexable: true,
      type: "website",
    };
  }
  if (pageData.kind === "home") {
    return {
      title: "Anthony Viani — projets, IA et création",
      description: DEFAULT_DESCRIPTION,
      imagePath: "/og.png",
      indexable: true,
      type: "website",
    };
  }
  if (pageData.kind === "unavailable") {
    return {
      title: "Projets temporairement indisponibles — Anthony Viani",
      description: "Le catalogue de projets est temporairement indisponible.",
      imagePath: "/og.png",
      indexable: false,
      type: "website",
    };
  }
  return {
    title: "Page introuvable — Anthony Viani",
    description: "Cette page n’existe pas ou n’est plus disponible.",
    imagePath: "/og.png",
    indexable: false,
    type: "website",
  };
}

export function createSeoDocument(
  pathname: string,
  pageData: PageData,
  origin: string,
): SeoDocument {
  const presentation = pagePresentation(pageData);
  const canonicalUrl = absoluteUrl(origin, canonicalPath(pathname, pageData));
  const imageUrl = absoluteUrl(origin, presentation.imagePath);
  const graph: unknown[] = [personStructuredData(origin)];

  if (pageData.kind === "catalog") {
    graph.push(
      breadcrumbStructuredData(origin, [
        { name: "Accueil", pathname: "/" },
        { name: "Projets", pathname: "/projets" },
      ]),
    );
  }
  if (pageData.kind === "project") {
    graph.push(
      breadcrumbStructuredData(origin, [
        { name: "Accueil", pathname: "/" },
        { name: "Projets", pathname: "/projets" },
        {
          name: pageData.project.name,
          pathname: `/projets/${encodeURIComponent(pageData.project.slug)}`,
        },
      ]),
      ...projectStructuredData(pageData.project, origin),
    );
  }

  const structuredData = { "@context": "https://schema.org", "@graph": graph };
  const robots = presentation.indexable
    ? "index, follow, max-image-preview:large"
    : "noindex, nofollow";
  const head = [
    `<title>${escapeHtml(presentation.title)}</title>`,
    `<meta name="description" content="${escapeHtml(presentation.description)}" />`,
    `<meta name="robots" content="${robots}" />`,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
    `<meta property="og:locale" content="fr_FR" />`,
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
    `<meta property="og:type" content="${presentation.type}" />`,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`,
    `<meta property="og:title" content="${escapeHtml(presentation.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(presentation.description)}" />`,
    `<meta property="og:image" content="${escapeHtml(imageUrl)}" />`,
    `<meta property="og:image:alt" content="Carte de partage pour ${escapeHtml(presentation.title)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(presentation.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(presentation.description)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(imageUrl)}" />`,
    `<script type="application/ld+json">${serializeStructuredData(structuredData)}</script>`,
  ].join("\n    ");

  return { head, indexable: presentation.indexable };
}

function latestProjectUpdate(projects: readonly ProjectDetails[]): string | undefined {
  return projects
    .map((project) => project.updatedAt)
    .filter((value) => !Number.isNaN(Date.parse(value)))
    .sort()
    .at(-1);
}

export function createSitemap(
  projects: readonly ProjectDetails[],
  origin: string,
): string {
  const indexableProjects = projects.filter(isProjectIndexable);
  const collectionUpdate = latestProjectUpdate(indexableProjects);
  const entries = [
    { pathname: "/", lastModified: collectionUpdate },
    { pathname: "/projets", lastModified: collectionUpdate },
    ...indexableProjects.map((project) => ({
      pathname: `/projets/${encodeURIComponent(project.slug)}`,
      lastModified: project.updatedAt,
    })),
  ];
  const urls = entries
    .map(
      ({ pathname, lastModified }) =>
        `  <url>\n    <loc>${escapeXml(absoluteUrl(origin, pathname))}</loc>${
          lastModified ? `\n    <lastmod>${escapeXml(lastModified)}</lastmod>` : ""
        }\n  </url>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export function createRobots(origin: string): string {
  return `User-agent: *\nAllow: /\n\nSitemap: ${absoluteUrl(origin, "/sitemap.xml")}\n`;
}

function wrapSocialText(value: string, maximumCharacters: number): readonly string[] {
  const words = value.replaceAll(/\s+/gu, " ").trim().split(" ");
  const lines: string[] = [];
  for (const word of words) {
    const current = lines.at(-1);
    if (!current || `${current} ${word}`.length > maximumCharacters) {
      lines.push(word);
    } else {
      lines[lines.length - 1] = `${current} ${word}`;
    }
  }
  return lines.slice(0, 3);
}

export function createProjectSocialImageSvg(project: ProjectDetails): string {
  const titleLines = wrapSocialText(project.name, 24);
  const descriptionLines = wrapSocialText(projectDescription(project), 62).slice(0, 2);
  const language = project.primaryLanguage ?? "Projet open source";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SOCIAL_IMAGE_WIDTH}" height="${SOCIAL_IMAGE_HEIGHT}" viewBox="0 0 ${SOCIAL_IMAGE_WIDTH} ${SOCIAL_IMAGE_HEIGHT}" role="img" aria-labelledby="title description">
  <title id="title">${escapeXml(project.name)}</title>
  <desc id="description">Carte de partage du projet ${escapeXml(project.name)}</desc>
  <defs>
    <linearGradient id="background" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#07111f" />
      <stop offset="1" stop-color="#112b45" />
    </linearGradient>
    <radialGradient id="glow" cx="82%" cy="18%" r="70%">
      <stop offset="0" stop-color="#32d6a0" stop-opacity=".32" />
      <stop offset="1" stop-color="#32d6a0" stop-opacity="0" />
    </radialGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#background)" />
  <rect width="1200" height="630" fill="url(#glow)" />
  <rect x="72" y="66" width="1056" height="498" rx="34" fill="#091827" stroke="#ffffff" stroke-opacity=".14" />
  <text x="116" y="126" fill="#77efc3" font-family="Arial, sans-serif" font-size="24" font-weight="700" letter-spacing="3">ANTHONY VIANI · PROJET</text>
  ${titleLines
    .map(
      (line, index) =>
        `<text x="112" y="${228 + index * 78}" fill="#ffffff" font-family="Arial, sans-serif" font-size="68" font-weight="800">${escapeXml(line)}</text>`,
    )
    .join("\n  ")}
  ${descriptionLines
    .map(
      (line, index) =>
        `<text x="116" y="${430 + index * 38}" fill="#c6d5e4" font-family="Arial, sans-serif" font-size="26">${escapeXml(line)}</text>`,
    )
    .join("\n  ")}
  <rect x="912" y="474" width="170" height="50" rx="25" fill="#77efc3" />
  <text x="997" y="507" text-anchor="middle" fill="#07111f" font-family="Arial, sans-serif" font-size="20" font-weight="700">${escapeXml(language)}</text>
</svg>`;
}

export async function createProjectSocialImage(project: ProjectDetails): Promise<Buffer> {
  return sharp(Buffer.from(createProjectSocialImageSvg(project)))
    .png({ compressionLevel: 9 })
    .toBuffer();
}
