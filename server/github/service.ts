import type { GitHubConfig } from "../config";
import type { ProjectCatalog, ProjectCatalogResult } from "../projects";
import type { ProjectSummary } from "../../src/types/api";
import type { ProjectDetails } from "../../src/types/project-details";
import { hasTags, normalizeActivity, normalizeReleases } from "./details-normalize";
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

type GitHubDetails = Pick<
  ProjectDetails,
  | "releaseStatus"
  | "releases"
  | "recentActivity"
  | "githubDetailsSynchronizedAt"
  | "githubDetailsFreshness"
>;

interface DetailsSnapshot extends GitHubDetails {
  readonly expiresAt: number;
}

interface GitHubProjectCatalogOptions extends GitHubConfig {
  readonly fetchImplementation?: typeof fetch;
  readonly now?: () => number;
  readonly apiBaseUrl?: string;
  readonly detailsCacheTtlMs?: number;
}

const MAX_REPOSITORY_PAGES = 100;
const DEFAULT_FAILURE_BACKOFF_MS = 60_000;
const DEFAULT_DETAILS_CACHE_TTL_MS = 120_000;
const MAX_RELEASE_PAGES = 20;

export class GitHubProjectCatalog implements ProjectCatalog {
  private readonly owner: string;
  private readonly cacheTtlMs: number;
  private readonly now: () => number;
  private readonly apiBaseUrl: URL;
  private readonly client: GitHubHttpClient;
  private readonly detailsCacheTtlMs: number;
  private readonly resources = new Map<string, CachedResource>();
  private readonly detailSnapshots = new Map<string, DetailsSnapshot>();
  private readonly detailRefreshes = new Map<string, Promise<DetailsSnapshot>>();
  private snapshot: Snapshot | undefined;
  private refreshPromise: Promise<Snapshot> | undefined;
  private blockedUntil = 0;
  private blockedError: GitHubServiceError | undefined;

  constructor(options: GitHubProjectCatalogOptions) {
    this.owner = options.owner;
    this.cacheTtlMs = options.cacheTtlMs;
    this.now = options.now ?? Date.now;
    this.apiBaseUrl = new URL(options.apiBaseUrl ?? "https://api.github.com");
    this.detailsCacheTtlMs = options.detailsCacheTtlMs ?? DEFAULT_DETAILS_CACHE_TTL_MS;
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

  async getProjectDetails(project: ProjectSummary): Promise<GitHubDetails> {
    const cached = this.detailSnapshots.get(project.slug);
    if (cached && this.now() < cached.expiresAt) return this.toDetails(cached, "fresh");

    let refresh = this.detailRefreshes.get(project.slug);
    if (!refresh) {
      refresh = this.refreshDetails(project).finally(() => {
        this.detailRefreshes.delete(project.slug);
      });
      this.detailRefreshes.set(project.slug, refresh);
    }

    try {
      return this.toDetails(await refresh, "fresh");
    } catch {
      if (cached) return this.toDetails(cached, "stale");
      return {
        releaseStatus: "unavailable",
        releases: [],
        recentActivity: [],
        githubDetailsSynchronizedAt: new Date(this.now()).toISOString(),
        githubDetailsFreshness: "stale",
      };
    }
  }

  private toDetails(
    snapshot: DetailsSnapshot,
    freshness: "fresh" | "stale",
  ): GitHubDetails {
    return {
      releaseStatus: snapshot.releaseStatus,
      releases: snapshot.releases,
      recentActivity: snapshot.recentActivity,
      githubDetailsSynchronizedAt: snapshot.githubDetailsSynchronizedAt,
      githubDetailsFreshness: freshness,
    };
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

  private repositoryResourceUrl(repositoryName: string, resource: string): string {
    return new URL(
      `/repos/${encodeURIComponent(this.owner)}/${encodeURIComponent(repositoryName)}/${resource}`,
      this.apiBaseUrl,
    ).toString();
  }

  private async releaseHistory(repositoryName: string) {
    const releases = [];
    const first = new URL(this.repositoryResourceUrl(repositoryName, "releases"));
    first.searchParams.set("per_page", "100");
    let nextUrl: string | null = first.toString();
    let pageCount = 0;
    while (nextUrl) {
      pageCount += 1;
      if (pageCount > MAX_RELEASE_PAGES) {
        throw new GitHubServiceError(
          "invalid_response",
          "GitHub a renvoyé trop de pages de versions.",
        );
      }
      const page = await this.getResource(nextUrl);
      releases.push(...normalizeReleases(page.data));
      nextUrl = page.nextUrl;
    }
    return releases.sort((left, right) =>
      right.publishedAt.localeCompare(left.publishedAt),
    );
  }

  private async refreshDetails(project: ProjectSummary): Promise<DetailsSnapshot> {
    const releasesResult = await this.releaseHistory(project.name)
      .then(async (releases) => {
        if (releases.length) return { releaseStatus: "published" as const, releases };
        const tagsUrl = new URL(this.repositoryResourceUrl(project.name, "tags"));
        tagsUrl.searchParams.set("per_page", "1");
        const tags = await this.getResource(tagsUrl.toString());
        return {
          releaseStatus: hasTags(tags.data) ? ("tags_only" as const) : ("none" as const),
          releases,
        };
      })
      .catch(() => ({ releaseStatus: "unavailable" as const, releases: [] }));

    const eventsUrl = new URL(this.repositoryResourceUrl(project.name, "events"));
    eventsUrl.searchParams.set("per_page", "30");
    const recentActivity = await this.getResource(eventsUrl.toString())
      .then((resource) => normalizeActivity(resource.data, project.repositoryUrl))
      .catch(() => []);

    const githubDetailsSynchronizedAt = new Date(this.now()).toISOString();
    const snapshot: DetailsSnapshot = {
      ...releasesResult,
      recentActivity,
      githubDetailsSynchronizedAt,
      githubDetailsFreshness: "fresh",
      expiresAt: this.now() + this.detailsCacheTtlMs,
    };
    this.detailSnapshots.set(project.slug, snapshot);
    return snapshot;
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
