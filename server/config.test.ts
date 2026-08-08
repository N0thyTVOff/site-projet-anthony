// @vitest-environment node

import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { loadServerConfig } from "./config";

describe("server configuration", () => {
  it("fournit des valeurs locales sûres par défaut", () => {
    expect(loadServerConfig({}, "C:/application")).toEqual({
      host: "127.0.0.1",
      port: 3000,
      clientDirectory: resolve("C:/application", "dist"),
      production: false,
      canonicalOrigin: "https://aviani.powernode.fr",
      github: {
        owner: "N0thyTVOff",
        cacheTtlMs: 300_000,
        requestTimeoutMs: 10_000,
      },
    });
  });

  it("valide et normalise les valeurs configurées", () => {
    expect(
      loadServerConfig(
        {
          APP_HOST: " 0.0.0.0 ",
          APP_PORT: "8080",
          APP_CLIENT_DIR: "public-build",
          APP_CANONICAL_ORIGIN: "https://www.example.fr",
          GITHUB_OWNER: "N0thyTVOff",
          GITHUB_API_TOKEN: "github-token-for-tests",
          GITHUB_CACHE_TTL_SECONDS: "60",
          NODE_ENV: "production",
        },
        "C:/application",
      ),
    ).toEqual({
      host: "0.0.0.0",
      port: 8080,
      clientDirectory: resolve("C:/application", "public-build"),
      production: true,
      canonicalOrigin: "https://www.example.fr",
      github: {
        owner: "N0thyTVOff",
        token: "github-token-for-tests",
        cacheTtlMs: 60_000,
        requestTimeoutMs: 10_000,
      },
    });
  });

  it.each(["0", "65536", "abc", "12.5"])("refuse le port invalide %s", (port) => {
    expect(() => loadServerConfig({ APP_PORT: port })).toThrow("APP_PORT");
  });

  it("refuse un hôte ou un chemin contenant des caractères interdits", () => {
    expect(() => loadServerConfig({ APP_HOST: "invalid host" })).toThrow("APP_HOST");
    expect(() => loadServerConfig({ APP_CLIENT_DIR: "dist\0secret" })).toThrow(
      "APP_CLIENT_DIR",
    );
  });

  it.each([
    "http://aviani.powernode.fr",
    "https://aviani.powernode.fr/chemin",
    "https://user:secret@aviani.powernode.fr",
    "origine-invalide",
  ])("refuse l’origine canonique invalide %s", (origin) => {
    expect(() => loadServerConfig({ APP_CANONICAL_ORIGIN: origin })).toThrow(
      "APP_CANONICAL_ORIGIN",
    );
  });

  it.each(["29", "3601", "abc"])("refuse le cache GitHub invalide %s", (seconds) => {
    expect(() => loadServerConfig({ GITHUB_CACHE_TTL_SECONDS: seconds })).toThrow(
      "GITHUB_CACHE_TTL_SECONDS",
    );
  });

  it("valide le propriétaire et le jeton GitHub", () => {
    expect(() => loadServerConfig({ GITHUB_OWNER: "-invalid" })).toThrow("GITHUB_OWNER");
    expect(() => loadServerConfig({ GITHUB_API_TOKEN: "invalid token" })).toThrow(
      "GITHUB_API_TOKEN",
    );
    expect(() => loadServerConfig({ NODE_ENV: "production" })).toThrow(
      "GITHUB_API_TOKEN est requis",
    );
  });
});
