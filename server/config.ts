import { resolve } from "node:path";

export interface ServerConfig {
  readonly host: string;
  readonly port: number;
  readonly clientDirectory: string;
  readonly production: boolean;
  readonly canonicalOrigin: string;
  readonly github: GitHubConfig;
}

export interface GitHubConfig {
  readonly owner: string;
  readonly token?: string;
  readonly cacheTtlMs: number;
  readonly requestTimeoutMs: number;
}

const DEFAULT_PORT = 3000;
const DEFAULT_GITHUB_CACHE_TTL_SECONDS = 300;
const DEFAULT_GITHUB_REQUEST_TIMEOUT_MS = 10_000;
const DEFAULT_CANONICAL_ORIGIN = "https://aviani.powernode.fr";
const GITHUB_OWNER_PATTERN = /^(?!-)(?!.*--)[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/iu;

function parsePort(value: string | undefined): number {
  if (value === undefined || value === "") {
    return DEFAULT_PORT;
  }

  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new Error("APP_PORT doit être un entier compris entre 1 et 65535.");
  }

  return port;
}

function parseCacheTtl(value: string | undefined): number {
  if (value === undefined || value === "") {
    return DEFAULT_GITHUB_CACHE_TTL_SECONDS * 1000;
  }

  const seconds = Number(value);
  if (!Number.isInteger(seconds) || seconds < 30 || seconds > 3600) {
    throw new Error("GITHUB_CACHE_TTL_SECONDS doit être compris entre 30 et 3600.");
  }

  return seconds * 1000;
}

function loadGitHubConfig(
  environment: NodeJS.ProcessEnv,
  production: boolean,
): GitHubConfig {
  const owner = environment.GITHUB_OWNER?.trim() || "N0thyTVOff";
  if (!GITHUB_OWNER_PATTERN.test(owner)) {
    throw new Error("GITHUB_OWNER contient un identifiant GitHub invalide.");
  }

  const token = environment.GITHUB_API_TOKEN?.trim();
  if (production && !token) {
    throw new Error("GITHUB_API_TOKEN est requis en production.");
  }
  if (token && /\s/u.test(token)) {
    throw new Error("GITHUB_API_TOKEN contient une valeur invalide.");
  }

  const common = {
    owner,
    cacheTtlMs: parseCacheTtl(environment.GITHUB_CACHE_TTL_SECONDS),
    requestTimeoutMs: DEFAULT_GITHUB_REQUEST_TIMEOUT_MS,
  };
  return token ? { ...common, token } : common;
}

function parseCanonicalOrigin(value: string | undefined): string {
  let url: URL;
  try {
    url = new URL(value?.trim() || DEFAULT_CANONICAL_ORIGIN);
  } catch {
    throw new Error("APP_CANONICAL_ORIGIN doit être une origine HTTPS valide.");
  }
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  ) {
    throw new Error("APP_CANONICAL_ORIGIN doit être une origine HTTPS valide.");
  }
  return url.origin;
}

export function loadServerConfig(
  environment: NodeJS.ProcessEnv = process.env,
  workingDirectory = process.cwd(),
): ServerConfig {
  const production = environment.NODE_ENV === "production";
  const host = environment.APP_HOST?.trim() || "127.0.0.1";
  if (/\s/u.test(host) || host.includes("\0")) {
    throw new Error("APP_HOST contient une valeur invalide.");
  }

  const clientDirectoryValue = environment.APP_CLIENT_DIR?.trim() || "dist";
  if (clientDirectoryValue.includes("\0")) {
    throw new Error("APP_CLIENT_DIR contient une valeur invalide.");
  }

  return {
    host,
    port: parsePort(environment.APP_PORT),
    clientDirectory: resolve(workingDirectory, clientDirectoryValue),
    production,
    canonicalOrigin: parseCanonicalOrigin(environment.APP_CANONICAL_ORIGIN),
    github: loadGitHubConfig(environment, production),
  };
}
