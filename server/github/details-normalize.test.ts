// @vitest-environment node

import { describe, expect, it } from "vitest";
import { hasTags, normalizeActivity, normalizeReleases } from "./details-normalize";

function release(overrides: Record<string, unknown> = {}) {
  return {
    id: 1,
    name: "Version 1.0.0",
    tag_name: "v1.0.0",
    published_at: "2026-08-08T10:00:00Z",
    html_url: "https://github.com/N0thyTVOff/demo/releases/tag/v1.0.0",
    draft: false,
    prerelease: false,
    body: "**Stable**",
    author: {
      login: "N0thyTVOff",
      html_url: "https://github.com/N0thyTVOff",
    },
    assets: [
      {
        name: "demo.zip",
        browser_download_url:
          "https://github.com/N0thyTVOff/demo/releases/download/v1/demo.zip",
        size: 2048,
        download_count: 5,
      },
    ],
    ...overrides,
  };
}

describe("GitHub project details normalization", () => {
  it("exclut les brouillons et les URLs qui ne viennent pas de GitHub", () => {
    const normalized = normalizeReleases([
      release(),
      release({ id: 2, draft: true }),
      release({ id: 3, html_url: "https://example.com/release" }),
    ]);
    expect(normalized).toHaveLength(1);
    expect(normalized[0]).toMatchObject({ tagName: "v1.0.0", prerelease: false });
    expect(normalized[0]?.assets[0]).toMatchObject({ size: 2048, downloadCount: 5 });
  });

  it("ne conserve que huit événements publics et pertinents", () => {
    const events = Array.from({ length: 10 }, (_, index) => ({
      id: String(index),
      type: "PushEvent",
      public: true,
      created_at: "2026-08-08T10:00:00Z",
      actor: { login: "N0thyTVOff" },
      payload: { size: 2 },
    }));
    events.push({ ...events[0], id: "secret", public: false });
    expect(normalizeActivity(events, "https://github.com/N0thyTVOff/demo")).toHaveLength(
      8,
    );
    expect(
      normalizeActivity(events, "https://github.com/N0thyTVOff/demo")[0]?.label,
    ).toBe("2 commits publiés");
  });

  it("distingue un dépôt avec tags d’un dépôt sans version", () => {
    expect(hasTags([{ name: "v0.1.0" }])).toBe(true);
    expect(hasTags([])).toBe(false);
  });
});
