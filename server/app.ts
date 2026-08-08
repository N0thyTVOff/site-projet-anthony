import { randomUUID } from "node:crypto";
import { readFile, stat } from "node:fs/promises";
import type { IncomingMessage, RequestListener, ServerResponse } from "node:http";
import { extname, isAbsolute, relative, resolve, sep } from "node:path";
import type { RenderResult } from "../src/entry-server";
import { projectPresentationPolicy } from "../src/content/project-presentation";
import type { PageData } from "../src/types/page";
import type { ProjectDetails } from "../src/types/project-details";
import type {
  ApiErrorResponse,
  ApiSuccess,
  HealthStatus,
  ProjectSummary,
} from "../src/types/api";
import type { ServerConfig } from "./config";
import { GitHubServiceError } from "./github/errors";
import { logger as defaultLogger, type Logger } from "./logger";
import { isCatalogPath, isProjectPath, resolveProjectRoute } from "./project-routes";
import {
  findProject,
  mergeProjectEditorial,
  presentableProjects,
  type ProjectCatalog,
  type ProjectCatalogResult,
} from "./projects";
import {
  createProjectSocialImage,
  createRobots,
  createSeoDocument,
  createSitemap,
} from "./seo";

interface RequestHandlerOptions {
  readonly config: ServerConfig;
  readonly template: string;
  readonly renderPage: (
    pathname: string,
    pageData: PageData,
    status: number,
  ) => RenderResult;
  readonly projectCatalog: ProjectCatalog;
  readonly logger?: Logger;
}

const CONTENT_TYPES: Readonly<Record<string, string>> = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp",
  ".xml": "application/xml; charset=utf-8",
};

function setCommonHeaders(response: ServerResponse, requestId: string): void {
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  response.setHeader("X-Request-Id", requestId);
}

function sendBody(
  response: ServerResponse,
  status: number,
  body: string | Buffer,
  method: string,
): void {
  response.statusCode = status;
  response.end(method === "HEAD" ? undefined : body);
}

function sendJson<T>(
  response: ServerResponse,
  status: number,
  payload: T,
  method: string,
): void {
  response.setHeader("Content-Type", CONTENT_TYPES[".json"]);
  response.setHeader("Cache-Control", "no-store");
  sendBody(response, status, JSON.stringify(payload), method);
}

function sendApiError(
  response: ServerResponse,
  status: number,
  code: string,
  message: string,
  requestId: string,
  method: string,
): void {
  const payload: ApiErrorResponse = {
    error: { code, message, requestId },
  };
  sendJson(response, status, payload, method);
}

function toSafeStaticPath(clientDirectory: string, pathname: string): string | undefined {
  let decodedPathname: string;
  try {
    decodedPathname = decodeURIComponent(pathname);
  } catch {
    return undefined;
  }

  if (decodedPathname.split("/").some((segment) => segment.startsWith("."))) {
    return undefined;
  }

  const filePath = resolve(clientDirectory, `.${decodedPathname}`);
  const pathFromClientDirectory = relative(clientDirectory, filePath);
  if (
    pathFromClientDirectory === "" ||
    pathFromClientDirectory.startsWith(`..${sep}`) ||
    pathFromClientDirectory === ".." ||
    isAbsolute(pathFromClientDirectory)
  ) {
    return undefined;
  }

  return filePath;
}

async function serveStaticFile(
  request: IncomingMessage,
  response: ServerResponse,
  clientDirectory: string,
  pathname: string,
): Promise<boolean> {
  const filePath = toSafeStaticPath(clientDirectory, pathname);
  if (!filePath) {
    return false;
  }

  try {
    const fileStats = await stat(filePath);
    if (!fileStats.isFile()) {
      return false;
    }

    const extension = extname(filePath).toLocaleLowerCase("en");
    response.setHeader(
      "Content-Type",
      CONTENT_TYPES[extension] ?? "application/octet-stream",
    );
    response.setHeader(
      "Cache-Control",
      pathname.startsWith("/assets/")
        ? "public, max-age=31536000, immutable"
        : "public, max-age=3600",
    );
    const content = await readFile(filePath);
    sendBody(response, 200, content, request.method ?? "GET");
    return true;
  } catch (error) {
    const errorCode = (error as NodeJS.ErrnoException).code;
    if (errorCode === "ENOENT" || errorCode === "EISDIR") {
      return false;
    }
    throw error;
  }
}

function apiSuccess<T>(
  data: T,
  projectMetadata?: Pick<ProjectCatalogResult, "freshness" | "synchronizedAt">,
): ApiSuccess<T> {
  return {
    data,
    meta: {
      generatedAt: new Date().toISOString(),
      ...(projectMetadata
        ? {
            synchronizedAt: projectMetadata.synchronizedAt,
            freshness: projectMetadata.freshness,
          }
        : {}),
    },
  };
}

function sendGitHubError(
  response: ServerResponse,
  error: GitHubServiceError,
  requestId: string,
  method: string,
): void {
  const mapping = {
    invalid_response: {
      status: 502,
      code: "GITHUB_INVALID_RESPONSE",
      message: "GitHub a renvoyé une réponse inexploitable.",
    },
    not_found: {
      status: 503,
      code: "GITHUB_OWNER_NOT_FOUND",
      message: "La source GitHub est temporairement indisponible.",
    },
    rate_limited: {
      status: 503,
      code: "GITHUB_RATE_LIMITED",
      message: "GitHub limite temporairement les actualisations.",
    },
    unauthorized: {
      status: 503,
      code: "GITHUB_AUTHENTICATION_FAILED",
      message: "La synchronisation GitHub est temporairement indisponible.",
    },
    unavailable: {
      status: 503,
      code: "GITHUB_UNAVAILABLE",
      message: "GitHub est temporairement indisponible.",
    },
  } as const;
  const publicError = mapping[error.kind];
  if (error.retryAfterSeconds) {
    response.setHeader("Retry-After", error.retryAfterSeconds.toString());
  }
  sendApiError(
    response,
    publicError.status,
    publicError.code,
    publicError.message,
    requestId,
    method,
  );
}

async function readProjectCatalog(
  catalog: ProjectCatalog,
  response: ServerResponse,
  requestId: string,
  method: string,
): Promise<ProjectCatalogResult | undefined> {
  try {
    return await catalog.listProjects();
  } catch (error) {
    if (error instanceof GitHubServiceError) {
      sendGitHubError(response, error, requestId, method);
      return undefined;
    }
    throw error;
  }
}

function parseRequestUrl(request: IncomingMessage): URL {
  return new URL(request.url ?? "/", "http://application.internal");
}

function requestMethodAllowed(method: string): boolean {
  return method === "GET" || method === "HEAD";
}

function firstHeaderValue(
  value: string | readonly string[] | undefined,
): string | undefined {
  const firstValue = Array.isArray(value) ? value[0] : value;
  return firstValue?.split(",", 1)[0]?.trim();
}

function canonicalRedirectLocation(
  request: IncomingMessage,
  requestUrl: URL,
  config: ServerConfig,
): string | undefined {
  if (!config.production) return undefined;
  const canonicalOrigin = new URL(config.canonicalOrigin);
  const forwardedProtocol = firstHeaderValue(request.headers["x-forwarded-proto"]);
  const forwardedHost = firstHeaderValue(request.headers["x-forwarded-host"]);
  const requestHost = forwardedHost ?? firstHeaderValue(request.headers.host);
  const socketUsesTls =
    "encrypted" in request.socket && request.socket.encrypted === true;
  const requestProtocol = forwardedProtocol ?? (socketUsesTls ? "https" : "http");
  if (
    requestProtocol.toLocaleLowerCase("en") === "https" &&
    requestHost?.toLocaleLowerCase("en") === canonicalOrigin.host.toLocaleLowerCase("en")
  ) {
    return undefined;
  }
  return new URL(
    `${requestUrl.pathname}${requestUrl.search}`,
    canonicalOrigin,
  ).toString();
}

async function enrichProject(
  catalog: ProjectCatalog,
  project: ProjectSummary,
): Promise<ProjectDetails> {
  if (!catalog.getProjectDetails) return project;
  try {
    return { ...project, ...(await catalog.getProjectDetails(project)) };
  } catch {
    return {
      ...project,
      releaseStatus: "unavailable",
      releases: [],
      recentActivity: [],
    };
  }
}

function serializePageData(pageData: PageData): string {
  const json = JSON.stringify(pageData)
    .replaceAll("<", "\\u003c")
    .replaceAll(">", "\\u003e")
    .replaceAll("&", "\\u0026")
    .replaceAll("\u2028", "\\u2028")
    .replaceAll("\u2029", "\\u2029");
  return `<script id="page-data" type="application/json">${json}</script>`;
}

function injectPageHead(template: string, head: string): string {
  return template.replace(/<!--page-head-->[\s\S]*?<!--page-head-end-->/u, head);
}

export function createRequestHandler(options: RequestHandlerOptions): RequestListener {
  if (!options.template.includes("<!--app-html-->")) {
    throw new Error("Le modèle HTML ne contient pas le point d’injection SSR.");
  }
  if (!options.template.includes("<!--page-data-->")) {
    throw new Error("Le modèle HTML ne contient pas les données d’hydratation.");
  }
  if (!options.template.includes("<!--page-head-->")) {
    throw new Error("Le modèle HTML ne contient pas les métadonnées SEO.");
  }
  if (!options.template.includes("<!--page-head-end-->")) {
    throw new Error("Le modèle HTML ne contient pas la fin des métadonnées SEO.");
  }

  const applicationLogger = options.logger ?? defaultLogger;

  return (request, response): void => {
    const requestId = randomUUID();
    const method = request.method ?? "GET";
    setCommonHeaders(response, requestId);

    void (async () => {
      let pathname = "/invalid-request";

      try {
        const requestUrl = parseRequestUrl(request);
        pathname = requestUrl.pathname;

        const canonicalLocation = canonicalRedirectLocation(
          request,
          requestUrl,
          options.config,
        );
        if (canonicalLocation) {
          response.setHeader("Location", canonicalLocation);
          response.setHeader("Cache-Control", "public, max-age=3600");
          sendBody(response, 308, "", method);
          return;
        }

        if (!requestMethodAllowed(method)) {
          response.setHeader("Allow", "GET, HEAD");
          sendApiError(
            response,
            405,
            "METHOD_NOT_ALLOWED",
            "Cette méthode HTTP n’est pas autorisée.",
            requestId,
            method,
          );
          return;
        }

        if (pathname === "/api/health") {
          const health: HealthStatus = { status: "ok" };
          sendJson(response, 200, apiSuccess(health), method);
          return;
        }

        if (pathname === "/api/projects") {
          const catalog = await readProjectCatalog(
            options.projectCatalog,
            response,
            requestId,
            method,
          );
          if (!catalog) return;
          sendJson<ApiSuccess<readonly ProjectSummary[]>>(
            response,
            200,
            apiSuccess(
              presentableProjects(catalog.projects, projectPresentationPolicy),
              catalog,
            ),
            method,
          );
          return;
        }

        const projectApiMatch = /^\/api\/projects\/([^/]+)$/u.exec(pathname);
        if (projectApiMatch) {
          const encodedSlug = projectApiMatch[1];
          let slug: string | undefined;
          try {
            slug = encodedSlug ? decodeURIComponent(encodedSlug) : undefined;
          } catch {
            sendApiError(
              response,
              400,
              "INVALID_PROJECT_SLUG",
              "Le nom de projet est invalide.",
              requestId,
              method,
            );
            return;
          }

          const catalog = await readProjectCatalog(
            options.projectCatalog,
            response,
            requestId,
            method,
          );
          if (!catalog) return;
          const project = slug
            ? findProject(
                slug,
                presentableProjects(catalog.projects, projectPresentationPolicy),
              )
            : undefined;
          if (!project) {
            sendApiError(
              response,
              404,
              "PROJECT_NOT_FOUND",
              "Ce projet est introuvable.",
              requestId,
              method,
            );
            return;
          }

          sendJson(
            response,
            200,
            apiSuccess(
              await enrichProject(
                options.projectCatalog,
                mergeProjectEditorial(
                  project,
                  catalog.projects,
                  projectPresentationPolicy,
                ),
              ),
              catalog,
            ),
            method,
          );
          return;
        }

        if (pathname.startsWith("/api/")) {
          sendApiError(
            response,
            404,
            "API_ROUTE_NOT_FOUND",
            "Cette route API n’existe pas.",
            requestId,
            method,
          );
          return;
        }

        if (pathname === "/robots.txt") {
          response.setHeader("Content-Type", CONTENT_TYPES[".txt"]);
          response.setHeader("Cache-Control", "public, max-age=3600");
          sendBody(response, 200, createRobots(options.config.canonicalOrigin), method);
          return;
        }

        if (pathname === "/sitemap.xml") {
          const catalog = await options.projectCatalog.listProjects();
          const projects = presentableProjects(
            catalog.projects,
            projectPresentationPolicy,
          ).map((project) =>
            mergeProjectEditorial(project, catalog.projects, projectPresentationPolicy),
          );
          response.setHeader("Content-Type", CONTENT_TYPES[".xml"]);
          response.setHeader("Cache-Control", "public, max-age=300");
          sendBody(
            response,
            200,
            createSitemap(projects, options.config.canonicalOrigin),
            method,
          );
          return;
        }

        const socialImageMatch = /^\/social\/projects\/([^/]+)\.png$/u.exec(pathname);
        if (socialImageMatch) {
          const encodedSlug = socialImageMatch[1];
          let slug: string | undefined;
          try {
            slug = encodedSlug ? decodeURIComponent(encodedSlug) : undefined;
          } catch {
            slug = undefined;
          }
          const catalog = await options.projectCatalog.listProjects();
          const project = slug
            ? findProject(
                slug,
                presentableProjects(catalog.projects, projectPresentationPolicy),
              )
            : undefined;
          if (!project) {
            response.setHeader("Content-Type", CONTENT_TYPES[".txt"]);
            response.setHeader("X-Robots-Tag", "noindex");
            sendBody(response, 404, "Projet introuvable.", method);
            return;
          }
          const projectDetails = mergeProjectEditorial(
            project,
            catalog.projects,
            projectPresentationPolicy,
          );
          response.setHeader("Content-Type", "image/png");
          response.setHeader("Cache-Control", "public, max-age=300");
          sendBody(response, 200, await createProjectSocialImage(projectDetails), method);
          return;
        }

        if (
          pathname !== "/" &&
          (await serveStaticFile(
            request,
            response,
            options.config.clientDirectory,
            pathname,
          ))
        ) {
          return;
        }

        let pageData: PageData = { kind: "not-found" };
        let pageStatus = 404;

        if (isCatalogPath(pathname) || isProjectPath(pathname)) {
          try {
            const catalog = await options.projectCatalog.listProjects();
            const resolution = resolveProjectRoute(
              pathname,
              catalog,
              projectPresentationPolicy,
            );
            if (resolution.kind === "redirect") {
              response.setHeader("Location", resolution.location);
              response.setHeader("Cache-Control", "public, max-age=3600");
              sendBody(response, resolution.status, "", method);
              return;
            }
            pageData = resolution.pageData;
            pageStatus = resolution.status;
            if (pageData.kind === "project") {
              pageData = {
                ...pageData,
                project: await enrichProject(options.projectCatalog, pageData.project),
              };
            }
          } catch (error) {
            if (!(error instanceof GitHubServiceError)) throw error;
            pageData = {
              kind: "unavailable",
              ...(error.retryAfterSeconds
                ? { retryAfterSeconds: error.retryAfterSeconds }
                : {}),
            };
            pageStatus = 503;
            if (error.retryAfterSeconds) {
              response.setHeader("Retry-After", error.retryAfterSeconds.toString());
            }
          }
        }

        const renderedPage = options.renderPage(pathname, pageData, pageStatus);
        const seo = createSeoDocument(pathname, pageData, options.config.canonicalOrigin);
        const html = injectPageHead(options.template, seo.head)
          .replace("<!--app-html-->", renderedPage.html)
          .replace("<!--page-data-->", serializePageData(pageData));
        response.setHeader("Content-Type", CONTENT_TYPES[".html"]);
        response.setHeader("Cache-Control", "no-cache");
        if (!seo.indexable) response.setHeader("X-Robots-Tag", "noindex, nofollow");
        sendBody(response, renderedPage.status, html, method);
      } catch (error) {
        applicationLogger.error("request_failed", {
          requestId,
          method,
          pathname,
          status: 500,
          errorType: error instanceof Error ? error.name : "UnknownError",
        });

        if (pathname.startsWith("/api/")) {
          sendApiError(
            response,
            500,
            "INTERNAL_ERROR",
            "Une erreur interne est survenue.",
            requestId,
            method,
          );
          return;
        }

        response.setHeader("Content-Type", CONTENT_TYPES[".html"]);
        response.setHeader("Cache-Control", "no-store");
        sendBody(
          response,
          500,
          '<!doctype html><html lang="fr"><title>Erreur interne</title><body><main><h1>Une erreur interne est survenue.</h1><p>Veuillez réessayer plus tard.</p></main></body></html>',
          method,
        );
      } finally {
        applicationLogger.info("request_completed", {
          requestId,
          method,
          pathname,
          status: response.statusCode,
        });
      }
    })();
  };
}
