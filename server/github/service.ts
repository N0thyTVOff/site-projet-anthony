import type { GitHubConfig } from "../config";
import type { ProjectCatalog, ProjectCatalogResult } from "../projects";
import { GitHubServiceError } from "./errors";
import { GitHubHttpClient } from "./http";
import {
  isEligibleRepository,
  normalizeRepository,
  parseLanguages,
  parseRepositoryPage,
} from "./normalize";

interface CachedResource {
  readonly data: unknown;
  readonly etag?: string;
  readonly lastModified?: string;
  readonly nextUrl: string | null;
}

interface Snapshot extends ProjectCatalogResult {
  readonly expiresAt: number;
}

interface GitHubProjectCatalogOptions extends GitHubConfig {
  readonly fetchImplementation?: typeof fetch;
  readonly now?: () => number;
  readonly apiBaseUrl?: string;
}

const MAX_REPOSITORY_PAGES = 100;
const DEFAULT_FAILURE_BACKOFF_MS = 60_000;

export class GitHubProjectCatalog implements ProjectCatalog {
  private readonly owner: string;
  private readonly cacheTtlMs: number;
  private readonly now: () => number;
  private readonly apiBaseUrl: URL;
  private readonly client: GitHubHttpClient;
  private readonly resources = new Map<string, CachedResource>();
  private snapshot: Snapshot | undefined;
  private refreshPromise: Promise<Snapshot> | undefined;
  private blockedUntil = 0;
  private blockedError: GitHubServiceError | undefined;

  constructor(options: GitHubProjectCatalogOptions) {
    this.owner = options.owner;
    this.cacheTtlMs = options.cacheTtlMs;
    this.now = options.now ?? Date.now;
    this.apiBaseUrl = new URL(options.apiBaseUrl ?? "https://api.github.com");
    this.client = new GitHubHttpClient({
      ...(options.token ? { token: options.token } : {}),
      timeoutMs: options.requestTimeoutMs,
      ...(options.fetchImplementation
        ? { fetchImplementation: options.fetchImplementation }
        : {}),
      now: this.now,
      apiBaseUrl: this.apiBaseUrl.toString(),
    });
  }

  async listProjects(): Promise<ProjectCatalogResult> {
    const now = this.now();
    if (this.snapshot && now < this.snapshot.expiresAt) {
      return this.toResult(this.snapshot, "fresh");
    }

    if (now < this.blockedUntil) {
      if (this.snapshot) return this.toResult(this.snapshot, "stale");
      if (this.blockedError && this.blockedError.kind !== "rate_limited") {
        throw this.blockedError;
      }
      throw new GitHubServiceError(
        "rate_limited",
        "La synchronisation GitHub est temporairement suspendue.",
        Math.max(1, Math.ceil((this.blockedUntil - now) / 1000)),
      );
    }

    if (!this.refreshPromise) {
      this.refreshPromise = this.refresh().finally(() => {
        this.refreshPromise = undefined;
      });
    }

    try {
      const snapshot = await this.refreshPromise;
      return this.toResult(snapshot, "fresh");
    } catch (error) {
      const githubError =
        error instanceof GitHubServiceError
          ? error
          : new GitHubServiceError("unavailable", "La synchronisation GitHub a échoué.");
      const retryAfterMs =
        githubError.kind === "rate_limited" && githubError.retryAfterSeconds
          ? githubError.retryAfterSeconds * 1000
          : Math.min(this.cacheTtlMs, DEFAULT_FAILURE_BACKOFF_MS);
      this.blockedUntil = this.now() + retryAfterMs;
      this.blockedError = githubError;

      if (this.snapshot) return this.toResult(this.snapshot, "stale");
      throw githubError;
    }
  }

  private toResult(
    snapshot: Snapshot,
    freshness: "fresh" | "stale",
  ): ProjectCatalogResult {
    return {
      projects: snapshot.projects,
      synchronizedAt: snapshot.synchronizedAt,
      freshness,
    };
  }

  private async getResource(url: string): Promise<CachedResource> {
    const cached = this.resources.get(url);
    const response = await this.client.get(url, {
      ...(cached?.etag ? { etag: cached.etag } : {}),
      ...(cached?.lastModified ? { lastModified: cached.lastModified } : {}),
    });

    if (response.kind === "not_modified") {
      if (!cached) {
        throw new GitHubServiceError(
          "invalid_response",
          "GitHub a renvoyé 304 sans ressource en cache.",
        );
      }
      return cached;
    }

    const resource: CachedResource = {
      data: response.data,
      nextUrl: response.nextUrl,
      ...(response.etag ? { etag: response.etag } : {}),
      ...(response.lastModified ? { lastModified: response.lastModified } : {}),
    };
    this.resources.set(url, resource);
    return resource;
  }

  private repositoryListUrl(): string {
    const url = new URL(
      `/users/${encodeURIComponent(this.owner)}/repos`,
      this.apiBaseUrl,
    );
    url.searchParams.set("type", "owner");
    url.searchParams.set("sort", "updated");
    url.searchParams.set("direction", "desc");
    url.searchParams.set("per_page", "100");
    return url.toString();
  }

  private languageUrl(repositoryName: string): string {
    return new URL(
      `/repos/${encodeURIComponent(this.owner)}/${encodeURIComponent(repositoryName)}/languages`,
      this.apiBaseUrl,
    ).toString();
  }

  private async refresh(): Promise<Snapshot> {
    const repositories = [];
    let nextUrl: string | null = this.repositoryListUrl();
    let pageCount = 0;

    while (nextUrl) {
      pageCount += 1;
      if (pageCount > MAX_REPOSITORY_PAGES) {
        throw new GitHubServiceError(
          "invalid_response",
          "GitHub a renvoyé trop de pages de dépôts.",
        );
      }

      const page = await this.getResource(nextUrl);
      repositories.push(...parseRepositoryPage(page.data));
      nextUrl = page.nextUrl;
    }

    const projects = [];
    for (const repository of repositories) {
      if (!isEligibleRepository(repository, this.owner)) continue;
      const languagesResource = await this.getResource(this.languageUrl(repository.name));
      projects.push(
        normalizeRepository(repository, parseLanguages(languagesResource.data)),
      );
    }

    const synchronizedAt = new Date(this.now()).toISOString();
    const snapshot: Snapshot = {
      projects,
      synchronizedAt,
      freshness: "fresh",
      expiresAt: this.now() + this.cacheTtlMs,
    };
    this.snapshot = snapshot;
    this.blockedUntil = 0;
    this.blockedError = undefined;
    return snapshot;
  }
}
