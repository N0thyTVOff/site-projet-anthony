import type {
  ProjectLanguage,
  ProjectLicense,
  ProjectSummary,
} from "../../src/types/api";
import { GitHubServiceError } from "./errors";

export interface GitHubRepository {
  readonly id: number;
  readonly name: string;
  readonly fullName: string;
  readonly ownerLogin: string;
  readonly private: boolean;
  readonly fork: boolean;
  readonly archived: boolean;
  readonly disabled: boolean;
  readonly visibility: string;
  readonly htmlUrl: string;
  readonly homepage: string | null;
  readonly description: string | null;
  readonly primaryLanguage: string | null;
  readonly topics: readonly string[];
  readonly license: ProjectLicense | null;
  readonly starsCount: number;
  readonly forksCount: number;
  readonly openIssuesCount: number;
  readonly defaultBranch: string;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly pushedAt: string | null;
}

const REPOSITORY_NAME_PATTERN = /^[a-z\d._-]{1,100}$/iu;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function stringValue(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function nullableString(value: unknown): string | null | undefined {
  return value === null ? null : stringValue(value);
}

function nonNegativeInteger(value: unknown): number | undefined {
  return Number.isInteger(value) && Number(value) >= 0 ? Number(value) : undefined;
}

function isoDate(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const timestamp = Date.parse(value);
  return Number.isNaN(timestamp) ? undefined : new Date(timestamp).toISOString();
}

function nullableIsoDate(value: unknown): string | null | undefined {
  return value === null ? null : isoDate(value);
}

function safeHttpUrl(value: unknown, requiredOrigin?: string): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(value);
    if (
      (url.protocol !== "http:" && url.protocol !== "https:") ||
      url.username ||
      url.password ||
      (requiredOrigin && url.origin !== requiredOrigin)
    ) {
      return null;
    }
    return url.toString();
  } catch {
    return null;
  }
}

function parseLicense(value: unknown): ProjectLicense | null | undefined {
  if (value === null) return null;
  if (!isRecord(value)) return undefined;
  const key = stringValue(value.key);
  const name = stringValue(value.name);
  const spdxId = nullableString(value.spdx_id);
  if (!key || !name || spdxId === undefined) return undefined;
  return {
    key,
    name,
    spdxId: spdxId === "NOASSERTION" ? null : spdxId,
    url: safeHttpUrl(value.url),
  };
}

export function isValidRepositoryName(value: string): boolean {
  return value !== "." && value !== ".." && REPOSITORY_NAME_PATTERN.test(value);
}

function parseRepository(value: unknown): GitHubRepository | undefined {
  if (!isRecord(value) || !isRecord(value.owner)) return undefined;

  const id = nonNegativeInteger(value.id);
  const name = stringValue(value.name);
  const fullName = stringValue(value.full_name);
  const ownerLogin = stringValue(value.owner.login);
  const htmlUrl = safeHttpUrl(value.html_url, "https://github.com");
  const homepage = nullableString(value.homepage);
  const description = nullableString(value.description);
  const primaryLanguage = nullableString(value.language);
  const topics = Array.isArray(value.topics)
    ? value.topics.filter((topic): topic is string => typeof topic === "string")
    : undefined;
  const license = parseLicense(value.license);
  const starsCount = nonNegativeInteger(value.stargazers_count);
  const forksCount = nonNegativeInteger(value.forks_count);
  const openIssuesCount = nonNegativeInteger(value.open_issues_count);
  const defaultBranch = stringValue(value.default_branch);
  const createdAt = isoDate(value.created_at);
  const updatedAt = isoDate(value.updated_at);
  const pushedAt = nullableIsoDate(value.pushed_at);

  if (
    id === undefined ||
    !name ||
    !isValidRepositoryName(name) ||
    !fullName ||
    !ownerLogin ||
    !htmlUrl ||
    homepage === undefined ||
    description === undefined ||
    primaryLanguage === undefined ||
    !topics ||
    license === undefined ||
    starsCount === undefined ||
    forksCount === undefined ||
    openIssuesCount === undefined ||
    !defaultBranch ||
    !createdAt ||
    !updatedAt ||
    pushedAt === undefined ||
    typeof value.private !== "boolean" ||
    typeof value.fork !== "boolean" ||
    typeof value.archived !== "boolean" ||
    typeof value.disabled !== "boolean" ||
    typeof value.visibility !== "string"
  ) {
    return undefined;
  }

  return {
    id,
    name,
    fullName,
    ownerLogin,
    private: value.private,
    fork: value.fork,
    archived: value.archived,
    disabled: value.disabled,
    visibility: value.visibility,
    htmlUrl,
    homepage,
    description,
    primaryLanguage,
    topics,
    license,
    starsCount,
    forksCount,
    openIssuesCount,
    defaultBranch,
    createdAt,
    updatedAt,
    pushedAt,
  };
}

export function parseRepositoryPage(value: unknown): readonly GitHubRepository[] {
  if (!Array.isArray(value)) {
    throw new GitHubServiceError(
      "invalid_response",
      "GitHub a renvoyé une liste de dépôts invalide.",
    );
  }
  return value.map(parseRepository).filter((repository) => repository !== undefined);
}

export function parseLanguages(value: unknown): readonly ProjectLanguage[] {
  if (!isRecord(value)) {
    throw new GitHubServiceError(
      "invalid_response",
      "GitHub a renvoyé une liste de langages invalide.",
    );
  }

  const languages: ProjectLanguage[] = [];
  for (const [name, bytesValue] of Object.entries(value)) {
    const bytes = nonNegativeInteger(bytesValue);
    if (!name || bytes === undefined) {
      throw new GitHubServiceError(
        "invalid_response",
        "GitHub a renvoyé un langage invalide.",
      );
    }
    languages.push({ name, bytes });
  }
  return languages.sort(
    (left, right) => right.bytes - left.bytes || left.name.localeCompare(right.name),
  );
}

export function isEligibleRepository(
  repository: GitHubRepository,
  owner: string,
): boolean {
  return (
    repository.ownerLogin.toLocaleLowerCase("en") === owner.toLocaleLowerCase("en") &&
    repository.fullName.toLocaleLowerCase("en") ===
      `${owner}/${repository.name}`.toLocaleLowerCase("en") &&
    !repository.private &&
    !repository.fork &&
    !repository.archived &&
    !repository.disabled &&
    repository.visibility === "public"
  );
}

export function normalizeRepository(
  repository: GitHubRepository,
  languages: readonly ProjectLanguage[],
): ProjectSummary {
  return {
    slug: repository.name.toLocaleLowerCase("en"),
    name: repository.name,
    description: repository.description?.trim() ?? "",
    status: "disponible",
    tags: [...repository.topics].sort((left, right) => left.localeCompare(right)),
    repositoryUrl: repository.htmlUrl,
    featured: false,
    homepageUrl: safeHttpUrl(repository.homepage),
    primaryLanguage: repository.primaryLanguage,
    languages,
    license: repository.license,
    starsCount: repository.starsCount,
    forksCount: repository.forksCount,
    openIssuesCount: repository.openIssuesCount,
    defaultBranch: repository.defaultBranch,
    createdAt: repository.createdAt,
    updatedAt: repository.updatedAt,
    pushedAt: repository.pushedAt,
  };
}
