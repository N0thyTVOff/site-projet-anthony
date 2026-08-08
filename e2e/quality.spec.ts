import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const synchronizedAt = "2026-08-08T12:00:00.000Z";
const project = {
  slug: "prepatrack",
  name: "PrepaTrack",
  description: "Une application locale pour préparer les commandes.",
  status: "disponible",
  tags: ["web-application", "local-first"],
  repositoryUrl: "https://github.com/N0thyTVOff/PrepaTrack",
  featured: true,
  homepageUrl: "https://prepatrack.example.com",
  primaryLanguage: "TypeScript",
  languages: [
    { name: "TypeScript", bytes: 900 },
    { name: "CSS", bytes: 100 },
  ],
  license: {
    key: "agpl-3.0",
    name: "GNU Affero General Public License v3.0",
    spdxId: "AGPL-3.0",
    url: "https://api.github.com/licenses/agpl-3.0",
  },
  starsCount: 3,
  forksCount: 1,
  openIssuesCount: 2,
  defaultBranch: "main",
  createdAt: "2026-07-01T00:00:00.000Z",
  updatedAt: "2026-08-08T00:00:00.000Z",
  pushedAt: "2026-08-08T00:00:00.000Z",
} as const;

const projectDetails = {
  ...project,
  overview: "PrepaTrack simplifie le suivi des étapes de préparation.",
  features: [
    {
      title: "Suivi clair",
      description: "Visualiser chaque étape sans perdre le fil.",
    },
  ],
  releaseStatus: "published",
  releases: [
    {
      id: 1,
      name: "Version 1.2.0",
      tagName: "v1.2.0",
      publishedAt: "2026-08-07T00:00:00.000Z",
      notesHtml: "<p>Améliore le suivi et la fiabilité.</p>",
      url: "https://github.com/N0thyTVOff/PrepaTrack/releases/tag/v1.2.0",
      prerelease: false,
      author: {
        login: "N0thyTVOff",
        profileUrl: "https://github.com/N0thyTVOff",
      },
      assets: [],
    },
  ],
  recentActivity: [],
  githubDetailsSynchronizedAt: synchronizedAt,
  githubDetailsFreshness: "fresh",
} as const;

function apiResponse(data: unknown): string {
  return JSON.stringify({
    data,
    meta: {
      generatedAt: synchronizedAt,
      synchronizedAt,
      freshness: "fresh",
    },
  });
}

async function installSuccessfulApi(page: Page): Promise<void> {
  await page.route("**/api/projects**", async (route) => {
    const pathname = new URL(route.request().url()).pathname;
    const data = pathname === "/api/projects" ? [project] : projectDetails;
    await route.fulfill({
      status: 200,
      contentType: "application/json; charset=utf-8",
      body: apiResponse(data),
    });
  });
}

function collectConsoleErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

async function expectNoBlockingAccessibilityIssue(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(results.violations).toEqual([]);
}

test("parcourt le catalogue jusqu’aux notes de version au clavier", async ({ page }) => {
  const consoleErrors = collectConsoleErrors(page);
  await installSuccessfulApi(page);
  await page.goto("/projets");

  await expect(page.getByRole("heading", { name: "PrepaTrack" })).toBeVisible();
  const search = page.getByRole("searchbox", { name: "Rechercher" });
  await search.focus();
  await page.keyboard.type("PrepaTrack");
  await expect(page.getByText("1 projet affiché")).toBeVisible();

  await page.getByRole("link", { name: /Découvrir le projet/u }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/projets\/prepatrack$/u);
  await expect(page.getByRole("heading", { name: "PrepaTrack", level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Version 1.2.0" })).toBeVisible();
  await expect(page.getByText("Améliore le suivi et la fiabilité.")).toBeVisible();
  expect(consoleErrors).toEqual([]);
});

test("les pages principales respectent les règles WCAG automatisables", async ({
  page,
}) => {
  await installSuccessfulApi(page);
  for (const pathname of ["/", "/projets", "/projets/prepatrack"]) {
    await page.goto(pathname);
    await page.locator("main").waitFor();
    await expectNoBlockingAccessibilityIssue(page);
  }
});

test("le lien d’évitement et la réduction des animations sont effectifs", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await installSuccessfulApi(page);
  await page.goto("/projets");
  await page.getByRole("heading", { name: "PrepaTrack" }).waitFor();

  await page.keyboard.press("Tab");
  const skipLink = page.getByRole("link", { name: "Aller au contenu" });
  await expect(skipLink).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main#contenu")).toBeFocused();
  await expect
    .poll(() =>
      page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches),
    )
    .toBe(true);
});

test("une panne GitHub affiche une erreur stable sans boucle de requêtes", async ({
  page,
}) => {
  let requestCount = 0;
  await page.route("**/api/projects", async (route) => {
    requestCount += 1;
    await route.fulfill({
      status: 503,
      contentType: "application/json; charset=utf-8",
      body: JSON.stringify({ error: { code: "GITHUB_UNAVAILABLE" } }),
    });
  });
  await page.goto("/projets");

  const staticSnapshot =
    (await page.locator("#root").getAttribute("data-static-snapshot")) === "true";
  if (staticSnapshot) {
    await expect(page.locator("article.project-card").first()).toBeVisible();
    expect(requestCount).toBe(0);
  } else {
    await expect(page.getByRole("alert")).toContainText("Impossible de charger");
    await page.waitForTimeout(500);
    expect(requestCount).toBe(1);
  }
});

test("respecte les objectifs LCP et CLS sur un viewport mobile", async ({ page }) => {
  const consoleErrors = collectConsoleErrors(page);
  await installSuccessfulApi(page);
  await page.goto("/projets/prepatrack");
  await page.getByRole("heading", { name: "PrepaTrack", level: 1 }).waitFor();

  const metrics = await page.evaluate(async () => {
    const readMetric = (type: "largest-contentful-paint" | "layout-shift") =>
      new Promise<number>((resolve) => {
        let value = 0;
        const observer = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (type === "largest-contentful-paint") value = entry.startTime;
            if (
              type === "layout-shift" &&
              !(entry as PerformanceEntry & { hadRecentInput: boolean }).hadRecentInput
            ) {
              value += (entry as PerformanceEntry & { value: number }).value;
            }
          }
        });
        observer.observe({ type, buffered: true });
        setTimeout(() => {
          observer.disconnect();
          resolve(value);
        }, 250);
      });
    const [lcp, cls] = await Promise.all([
      readMetric("largest-contentful-paint"),
      readMetric("layout-shift"),
    ]);
    return { lcp, cls };
  });

  expect(metrics.lcp).toBeGreaterThan(0);
  expect(metrics.lcp).toBeLessThan(2500);
  expect(metrics.cls).toBeLessThan(0.1);
  expect(consoleErrors).toEqual([]);
});
