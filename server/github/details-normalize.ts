import type { ProjectActivity, ProjectRelease } from "../../src/types/project-details";
import { renderSafeGitHubMarkdown } from "./markdown";

function record(value: unknown): Record<string, unknown> | undefined {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

function nonNegativeInteger(value: unknown): number | undefined {
  return Number.isInteger(value) && Number(value) >= 0 ? Number(value) : undefined;
}

function date(value: unknown): string | undefined {
  if (typeof value !== "string" || Number.isNaN(Date.parse(value))) return undefined;
  return new Date(value).toISOString();
}

function githubUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  try {
    const url = new URL(value);
    return url.origin === "https://github.com" && !url.username && !url.password
      ? url.toString()
      : undefined;
  } catch {
    return undefined;
  }
}

export function normalizeReleases(value: unknown): readonly ProjectRelease[] {
  if (!Array.isArray(value)) return [];
  const releases: ProjectRelease[] = [];

  for (const item of value) {
    const release = record(item);
    const author = record(release?.author);
    const id = nonNegativeInteger(release?.id);
    const name = typeof release?.name === "string" ? release.name.trim() : "";
    const tagName = typeof release?.tag_name === "string" ? release.tag_name.trim() : "";
    const publishedAt = date(release?.published_at);
    const url = githubUrl(release?.html_url);
    const login = typeof author?.login === "string" ? author.login.trim() : "";
    const profileUrl = githubUrl(author?.html_url);
    if (
      release?.draft !== false ||
      typeof release.prerelease !== "boolean" ||
      id === undefined ||
      !tagName ||
      !publishedAt ||
      !url ||
      !login ||
      !profileUrl
    ) {
      continue;
    }

    const assets = Array.isArray(release.assets)
      ? release.assets.flatMap((candidate) => {
          const asset = record(candidate);
          const assetName = typeof asset?.name === "string" ? asset.name.trim() : "";
          const assetUrl = githubUrl(asset?.browser_download_url);
          const size = nonNegativeInteger(asset?.size);
          const downloadCount = nonNegativeInteger(asset?.download_count);
          return assetName &&
            assetUrl &&
            size !== undefined &&
            downloadCount !== undefined
            ? [{ name: assetName, url: assetUrl, size, downloadCount }]
            : [];
        })
      : [];

    releases.push({
      id,
      name: name || tagName,
      tagName,
      publishedAt,
      notesHtml: renderSafeGitHubMarkdown(
        typeof release.body === "string" ? release.body : "",
      ),
      url,
      prerelease: release.prerelease,
      author: { login, profileUrl },
      assets,
    });
  }

  return releases.sort((left, right) =>
    right.publishedAt.localeCompare(left.publishedAt),
  );
}

function activityLabel(
  type: string,
  payload: Record<string, unknown>,
): string | undefined {
  if (type === "PushEvent") {
    const size = nonNegativeInteger(payload.size);
    return size === undefined
      ? undefined
      : `${size} commit${size > 1 ? "s" : ""} publié${size > 1 ? "s" : ""}`;
  }
  if (type === "ReleaseEvent") return "Une version a été publiée";
  if (type === "IssuesEvent") return "Une issue a été mise à jour";
  if (type === "PullRequestEvent") return "Une pull request a été mise à jour";
  if (type === "CreateEvent") {
    return payload.ref_type === "tag" ? "Un tag a été créé" : undefined;
  }
  return undefined;
}

export function normalizeActivity(
  value: unknown,
  repositoryUrl: string,
): readonly ProjectActivity[] {
  if (!Array.isArray(value)) return [];
  const activity: ProjectActivity[] = [];
  for (const item of value) {
    const event = record(item);
    const actor = record(event?.actor);
    const payload = record(event?.payload);
    const id = typeof event?.id === "string" ? event.id : "";
    const type = typeof event?.type === "string" ? event.type : "";
    const actorLogin = typeof actor?.login === "string" ? actor.login.trim() : "";
    const actorUrl = githubUrl(`https://github.com/${encodeURIComponent(actorLogin)}`);
    const occurredAt = date(event?.created_at);
    const label = payload ? activityLabel(type, payload) : undefined;
    if (
      !id ||
      event?.public !== true ||
      !actorLogin ||
      !actorUrl ||
      !occurredAt ||
      !label
    ) {
      continue;
    }
    activity.push({
      id,
      label,
      occurredAt,
      actor: actorLogin,
      actorUrl,
      url: repositoryUrl,
    });
    if (activity.length === 8) break;
  }
  return activity;
}

export function hasTags(value: unknown): boolean {
  return (
    Array.isArray(value) &&
    value.some((tag) => {
      const candidate = record(tag);
      return typeof candidate?.name === "string" && candidate.name.trim().length > 0;
    })
  );
}
