// @vitest-environment node

import { describe, expect, it, vi } from "vitest";
import { GitHubProjectCatalog } from "./service";
import { projectFixture } from "../../src/test/project-fixture";

function repository(name: string, overrides: Record<string, unknown> = {}) {
  return {
    id: name === "PrepaTrack" ? 1 : 2,
    name,
    full_name: `N0thyTVOff/${name}`,
    owner: { login: "N0thyTVOff" },
    private: false,
    fork: false,
    archived: false,
    disabled: false,
    visibility: "public",
    html_url: `https://github.com/N0thyTVOff/${name}`,
    homepage: null,
    description: `Description ${name}`,
    language: "TypeScript",
    topics: ["typescript"],
    license: null,
    stargazers_count: 1,
    forks_count: 0,
    open_issues_count: 0,
    default_branch: "main",
    created_at: "2026-08-01T00:00:00Z",
    updated_at: "2026-08-07T00:00:00Z",
    pushed_at: "2026-08-08T00:00:00Z",
    ...overrides,
  };
}

function catalog(fetchImplementation: typeof fetch, now: () => number) {
  return new GitHubProjectCatalog({
    owner: "N0thyTVOff",
    token: "token-for-tests",
    cacheTtlMs: 300_000,
    requestTimeoutMs: 1000,
    fetchImplementation,
    now,
  });
}

describe("GitHub project catalog", () => {
  it("actualise les versions après le cache court avec des requêtes conditionnelles", async () => {
    let currentTime = 1_800_000_000_000;
    let version = "v1.0.0";
    const conditionalHeaders: string[] = [];
    const fetchImplementation = vi.fn<typeof fetch>(async (input, init) => {
      const url = input.toString();
      const headers = init?.headers as Record<string, string>;
      if (headers["If-None-Match"]) conditionalHeaders.push(headers["If-None-Match"]);
      if (url.includes("/events?")) {
        return new Response(JSON.stringify([]), { headers: { ETag: '"events"' } });
      }
      return new Response(
        JSON.stringify([
          {
            id: version === "v1.0.0" ? 1 : 2,
            name: version,
            tag_name: version,
            published_at:
              version === "v1.0.0" ? "2026-08-07T00:00:00Z" : "2026-08-08T00:00:00Z",
            html_url: `https://github.com/N0thyTVOff/PrepaTrack/releases/tag/${version}`,
            draft: false,
            prerelease: false,
            body: "Notes",
            author: { login: "N0thyTVOff", html_url: "https://github.com/N0thyTVOff" },
            assets: [],
          },
        ]),
        { headers: { ETag: `"${version}"` } },
      );
    });
    const projectCatalog = catalog(fetchImplementation, () => currentTime);
    const project = projectFixture();
    expect((await projectCatalog.getProjectDetails(project)).releases?.[0]?.tagName).toBe(
      "v1.0.0",
    );
    expect(fetchImplementation).toHaveBeenCalledTimes(2);
    await projectCatalog.getProjectDetails(project);
    expect(fetchImplementation).toHaveBeenCalledTimes(2);
    version = "v1.1.0";
    currentTime += 120_001;
    expect((await projectCatalog.getProjectDetails(project)).releases?.[0]?.tagName).toBe(
      "v1.1.0",
    );
    expect(conditionalHeaders).toEqual(['"v1.0.0"', '"events"']);
  });

  it("n’empêche pas la fiche de fonctionner quand les releases échouent", async () => {
    const fetchImplementation = vi.fn<typeof fetch>(async (input) =>
      input.toString().includes("/events?")
        ? new Response(JSON.stringify([]))
        : new Response(null, { status: 500 }),
    );
    await expect(
      catalog(fetchImplementation, () => 1_800_000_000_000).getProjectDetails(
        projectFixture(),
      ),
    ).resolves.toMatchObject({ releaseStatus: "unavailable", releases: [] });
  });

  it("parcourt les pages et enrichit les dépôts séquentiellement", async () => {
    let activeRequests = 0;
    let maximumActiveRequests = 0;
    const calls: string[] = [];
    const fetchImplementation = vi.fn<typeof fetch>(async (input) => {
      activeRequests += 1;
      maximumActiveRequests = Math.max(maximumActiveRequests, activeRequests);
      const url = input.toString();
      calls.push(url);
      await Promise.resolve();
      activeRequests -= 1;

      if (url.includes("page=2")) {
        return new Response(JSON.stringify([repository("codex-manager")]), {
          headers: { ETag: '"page-2"' },
        });
      }
      if (url.endsWith("/PrepaTrack/languages")) {
        return new Response(JSON.stringify({ TypeScript: 900, CSS: 100 }), {
          headers: { ETag: '"languages-1"' },
        });
      }
      if (url.endsWith("/codex-manager/languages")) {
        return new Response(JSON.stringify({ TypeScript: 500 }), {
          headers: { ETag: '"languages-2"' },
        });
      }
      return new Response(JSON.stringify([repository("PrepaTrack")]), {
        headers: {
          ETag: '"page-1"',
          Link: '<https://api.github.com/users/N0thyTVOff/repos?page=2>; rel="next"',
        },
      });
    });

    const result = await catalog(
      fetchImplementation,
      () => 1_800_000_000_000,
    ).listProjects();
    expect(result.freshness).toBe("fresh");
    expect(result.projects.map((project) => project.name)).toEqual([
      "PrepaTrack",
      "codex-manager",
    ]);
    expect(result.projects[0]?.languages[0]).toEqual({ name: "TypeScript", bytes: 900 });
    expect(calls).toHaveLength(4);
    expect(maximumActiveRequests).toBe(1);
  });

  it("réutilise les validateurs et une réponse 304", async () => {
    let currentTime = 1_800_000_000_000;
    let phase: "initial" | "conditional" = "initial";
    const conditionalHeaders: Array<Record<string, string>> = [];
    const fetchImplementation = vi.fn<typeof fetch>(async (input, init) => {
      const url = input.toString();
      if (phase === "conditional") {
        conditionalHeaders.push(init?.headers as Record<string, string>);
        return new Response(null, { status: 304 });
      }
      return new Response(
        JSON.stringify(
          url.endsWith("/languages") ? { TypeScript: 100 } : [repository("PrepaTrack")],
        ),
        { headers: { ETag: url.endsWith("/languages") ? '"languages"' : '"repos"' } },
      );
    });
    const projectCatalog = catalog(fetchImplementation, () => currentTime);
    const first = await projectCatalog.listProjects();
    phase = "conditional";
    currentTime += 300_001;
    const second = await projectCatalog.listProjects();

    expect(first.projects).toEqual(second.projects);
    expect(second.freshness).toBe("fresh");
    expect(conditionalHeaders).toHaveLength(2);
    expect(conditionalHeaders[0]?.["If-None-Match"]).toBe('"repos"');
    expect(conditionalHeaders[1]?.["If-None-Match"]).toBe('"languages"');
  });

  it("découvre un nouveau dépôt après expiration du cache", async () => {
    let currentTime = 1_800_000_000_000;
    let includeSecondRepository = false;
    const fetchImplementation = vi.fn<typeof fetch>(async (input) => {
      const url = input.toString();
      if (url.endsWith("/languages")) {
        return new Response(JSON.stringify({ TypeScript: 100 }));
      }
      const repositories = [repository("PrepaTrack")];
      if (includeSecondRepository) repositories.push(repository("nouveau-projet"));
      return new Response(JSON.stringify(repositories));
    });
    const projectCatalog = catalog(fetchImplementation, () => currentTime);
    expect((await projectCatalog.listProjects()).projects).toHaveLength(1);
    includeSecondRepository = true;
    currentTime += 300_001;
    expect(
      (await projectCatalog.listProjects()).projects.map((project) => project.name),
    ).toEqual(["PrepaTrack", "nouveau-projet"]);
  });

  it("sert le dernier instantané pendant une panne", async () => {
    let currentTime = 1_800_000_000_000;
    let unavailable = false;
    const fetchImplementation = vi.fn<typeof fetch>(async (input) => {
      if (unavailable) return new Response(null, { status: 500 });
      return new Response(
        JSON.stringify(
          input.toString().endsWith("/languages")
            ? { TypeScript: 100 }
            : [repository("PrepaTrack")],
        ),
      );
    });
    const projectCatalog = catalog(fetchImplementation, () => currentTime);
    const initial = await projectCatalog.listProjects();
    unavailable = true;
    currentTime += 300_001;
    const stale = await projectCatalog.listProjects();
    const callsAfterFailure = fetchImplementation.mock.calls.length;
    const blocked = await projectCatalog.listProjects();

    expect(stale.freshness).toBe("stale");
    expect(stale.synchronizedAt).toBe(initial.synchronizedAt);
    expect(blocked.freshness).toBe("stale");
    expect(fetchImplementation).toHaveBeenCalledTimes(callsAfterFailure);
  });

  it.each([
    [403, "rate_limited"],
    [404, "not_found"],
    [429, "rate_limited"],
    [500, "unavailable"],
  ] as const)("classe une première synchronisation GitHub %s", async (status, kind) => {
    const fetchImplementation = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response(null, { status, headers: { "Retry-After": "90" } }),
      );
    await expect(
      catalog(fetchImplementation, () => 1_800_000_000_000).listProjects(),
    ).rejects.toMatchObject({
      kind,
    });
  });

  it("ne rappelle pas GitHub avant Retry-After", async () => {
    let currentTime = 1_800_000_000_000;
    const fetchImplementation = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response(null, { status: 429, headers: { "Retry-After": "90" } }),
      );
    const projectCatalog = catalog(fetchImplementation, () => currentTime);
    await expect(projectCatalog.listProjects()).rejects.toMatchObject({
      retryAfterSeconds: 90,
    });
    currentTime += 10_000;
    await expect(projectCatalog.listProjects()).rejects.toMatchObject({
      kind: "rate_limited",
      retryAfterSeconds: 80,
    });
    expect(fetchImplementation).toHaveBeenCalledOnce();
  });

  it("conserve la nature d’une erreur non liée au quota pendant le délai de reprise", async () => {
    let currentTime = 1_800_000_000_000;
    const fetchImplementation = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(null, { status: 404 }));
    const projectCatalog = catalog(fetchImplementation, () => currentTime);
    await expect(projectCatalog.listProjects()).rejects.toMatchObject({
      kind: "not_found",
    });
    currentTime += 10_000;
    await expect(projectCatalog.listProjects()).rejects.toMatchObject({
      kind: "not_found",
    });
    expect(fetchImplementation).toHaveBeenCalledOnce();
  });
});
