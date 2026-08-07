import { GitHubServiceError } from "./errors";

export interface ConditionalHeaders {
  readonly etag?: string;
  readonly lastModified?: string;
}

export interface GitHubSuccessResponse {
  readonly kind: "success";
  readonly data: unknown;
  readonly etag?: string;
  readonly lastModified?: string;
  readonly nextUrl: string | null;
}

export interface GitHubNotModifiedResponse {
  readonly kind: "not_modified";
}

export type GitHubHttpResponse = GitHubSuccessResponse | GitHubNotModifiedResponse;

interface GitHubHttpClientOptions {
  readonly token?: string;
  readonly timeoutMs: number;
  readonly fetchImplementation?: typeof fetch;
  readonly now?: () => number;
  readonly apiBaseUrl?: string;
}

function optionalHeader(value: string | null): string | undefined {
  return value?.trim() || undefined;
}

function parseRetryAfter(response: Response, now: number): number {
  const retryAfter = response.headers.get("retry-after");
  if (retryAfter) {
    const seconds = Number(retryAfter);
    if (Number.isFinite(seconds) && seconds >= 0) {
      return Math.max(1, Math.ceil(seconds));
    }

    const retryDate = Date.parse(retryAfter);
    if (!Number.isNaN(retryDate)) {
      return Math.max(1, Math.ceil((retryDate - now) / 1000));
    }
  }

  const reset = Number(response.headers.get("x-ratelimit-reset"));
  if (Number.isFinite(reset) && reset > 0) {
    return Math.max(1, Math.ceil(reset - now / 1000));
  }

  return 60;
}

export function parseNextLink(
  linkHeader: string | null,
  apiOrigin: string,
): string | null {
  if (!linkHeader) {
    return null;
  }

  for (const part of linkHeader.split(",")) {
    const match = /^\s*<([^>]+)>\s*;\s*rel="([^"]+)"\s*$/u.exec(part);
    if (!match?.[1] || match[2] !== "next") {
      continue;
    }

    const nextUrl = new URL(match[1]);
    if (nextUrl.origin !== apiOrigin) {
      throw new GitHubServiceError(
        "invalid_response",
        "GitHub a renvoyé une pagination vers une origine inattendue.",
      );
    }
    return nextUrl.toString();
  }

  return null;
}

export class GitHubHttpClient {
  private readonly token: string | undefined;
  private readonly timeoutMs: number;
  private readonly fetchImplementation: typeof fetch;
  private readonly now: () => number;
  private readonly apiOrigin: string;

  constructor(options: GitHubHttpClientOptions) {
    this.token = options.token;
    this.timeoutMs = options.timeoutMs;
    this.fetchImplementation = options.fetchImplementation ?? fetch;
    this.now = options.now ?? Date.now;
    this.apiOrigin = new URL(options.apiBaseUrl ?? "https://api.github.com").origin;
  }

  async get(
    url: string,
    conditional: ConditionalHeaders = {},
  ): Promise<GitHubHttpResponse> {
    const requestUrl = new URL(url);
    if (requestUrl.origin !== this.apiOrigin) {
      throw new GitHubServiceError(
        "invalid_response",
        "La requête GitHub cible une origine inattendue.",
      );
    }

    const headers: Record<string, string> = {
      Accept: "application/vnd.github+json",
      "User-Agent": "site-projet-anthony",
      "X-GitHub-Api-Version": "2026-03-10",
    };
    if (this.token) headers.Authorization = `Bearer ${this.token}`;
    if (conditional.etag) headers["If-None-Match"] = conditional.etag;
    if (conditional.lastModified) {
      headers["If-Modified-Since"] = conditional.lastModified;
    }

    let response: Response;
    try {
      response = await this.fetchImplementation(requestUrl, {
        method: "GET",
        headers,
        redirect: "follow",
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (error) {
      throw new GitHubServiceError(
        "unavailable",
        error instanceof Error ? error.name : "GitHubNetworkError",
      );
    }

    if (response.status === 304) {
      return { kind: "not_modified" };
    }

    if (response.status === 403 || response.status === 429) {
      throw new GitHubServiceError(
        "rate_limited",
        "GitHub a temporairement limité les requêtes.",
        parseRetryAfter(response, this.now()),
      );
    }

    if (response.status === 401) {
      throw new GitHubServiceError(
        "unauthorized",
        "GitHub a refusé les informations d’authentification.",
      );
    }

    if (response.status === 404) {
      throw new GitHubServiceError("not_found", "La ressource GitHub est introuvable.");
    }

    if (response.status >= 500) {
      throw new GitHubServiceError(
        "unavailable",
        "GitHub est temporairement indisponible.",
      );
    }

    if (!response.ok) {
      throw new GitHubServiceError(
        "invalid_response",
        `GitHub a renvoyé le statut ${response.status}.`,
      );
    }

    let data: unknown;
    try {
      data = await response.json();
    } catch {
      throw new GitHubServiceError(
        "invalid_response",
        "GitHub a renvoyé une réponse JSON invalide.",
      );
    }

    const common = {
      kind: "success" as const,
      data,
      nextUrl: parseNextLink(response.headers.get("link"), this.apiOrigin),
    };
    const etag = optionalHeader(response.headers.get("etag"));
    const lastModified = optionalHeader(response.headers.get("last-modified"));
    return {
      ...common,
      ...(etag ? { etag } : {}),
      ...(lastModified ? { lastModified } : {}),
    };
  }
}
