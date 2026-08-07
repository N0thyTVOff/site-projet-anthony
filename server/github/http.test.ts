// @vitest-environment node

import { describe, expect, it, vi } from "vitest";
import { GitHubServiceError } from "./errors";
import { GitHubHttpClient, parseNextLink } from "./http";

function client(fetchImplementation: typeof fetch, now = 1_800_000_000_000) {
  return new GitHubHttpClient({
    token: "token-for-tests",
    timeoutMs: 1000,
    fetchImplementation,
    now: () => now,
  });
}

describe("GitHub HTTP client", () => {
  it("envoie les en-têtes attendus et lit les validateurs", async () => {
    const fetchImplementation = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify([{ id: 1 }]), {
        status: 200,
        headers: {
          ETag: '"etag-2"',
          "Last-Modified": "Sat, 08 Aug 2026 00:00:00 GMT",
          Link: '<https://api.github.com/users/N0thyTVOff/repos?page=2>; rel="next"',
        },
      }),
    );

    const response = await client(fetchImplementation).get(
      "https://api.github.com/users/N0thyTVOff/repos",
      { etag: '"etag-1"', lastModified: "Fri, 07 Aug 2026 00:00:00 GMT" },
    );
    expect(response).toMatchObject({
      kind: "success",
      etag: '"etag-2"',
      lastModified: "Sat, 08 Aug 2026 00:00:00 GMT",
      nextUrl: "https://api.github.com/users/N0thyTVOff/repos?page=2",
    });
    const request = fetchImplementation.mock.calls[0];
    const headers = request?.[1]?.headers as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer token-for-tests");
    expect(headers["If-None-Match"]).toBe('"etag-1"');
    expect(headers["If-Modified-Since"]).toBe("Fri, 07 Aug 2026 00:00:00 GMT");
    expect(headers["X-GitHub-Api-Version"]).toBe("2026-03-10");
  });

  it("reconnaît une réponse inchangée", async () => {
    const fetchImplementation = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(null, { status: 304 }));
    await expect(
      client(fetchImplementation).get("https://api.github.com/users/N0thyTVOff/repos"),
    ).resolves.toEqual({ kind: "not_modified" });
  });

  it.each([403, 429])("respecte la limitation GitHub %s", async (status) => {
    const fetchImplementation = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response(null, { status, headers: { "Retry-After": "120" } }),
      );
    await expect(
      client(fetchImplementation).get("https://api.github.com/users/N0thyTVOff/repos"),
    ).rejects.toMatchObject({ kind: "rate_limited", retryAfterSeconds: 120 });
  });

  it("utilise la remise à zéro du quota lorsqu’elle est fournie", async () => {
    const now = 1_800_000_000_000;
    const fetchImplementation = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(null, {
        status: 403,
        headers: { "X-RateLimit-Reset": String(now / 1000 + 30) },
      }),
    );
    await expect(
      client(fetchImplementation, now).get(
        "https://api.github.com/users/N0thyTVOff/repos",
      ),
    ).rejects.toMatchObject({ retryAfterSeconds: 30 });
  });

  it.each([
    [401, "unauthorized"],
    [404, "not_found"],
    [500, "unavailable"],
    [418, "invalid_response"],
  ] as const)("classe le statut %s", async (status, kind) => {
    const fetchImplementation = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(null, { status }));
    await expect(
      client(fetchImplementation).get("https://api.github.com/users/N0thyTVOff/repos"),
    ).rejects.toMatchObject({ kind });
  });

  it("classe les erreurs réseau et JSON", async () => {
    const networkFailure = vi.fn<typeof fetch>().mockRejectedValue(new Error("secret"));
    await expect(
      client(networkFailure).get("https://api.github.com/users/N0thyTVOff/repos"),
    ).rejects.toMatchObject({ kind: "unavailable" });

    const invalidJson = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response("not-json", { status: 200 }));
    await expect(
      client(invalidJson).get("https://api.github.com/users/N0thyTVOff/repos"),
    ).rejects.toMatchObject({ kind: "invalid_response" });
  });

  it("refuse une requête ou une pagination vers une autre origine", async () => {
    const fetchImplementation = vi.fn<typeof fetch>();
    await expect(
      client(fetchImplementation).get("https://example.com/repos"),
    ).rejects.toBeInstanceOf(GitHubServiceError);
    expect(() =>
      parseNextLink(
        '<https://example.com/repos?page=2>; rel="next"',
        "https://api.github.com",
      ),
    ).toThrow("origine inattendue");
  });
});
