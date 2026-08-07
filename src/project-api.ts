import { useCallback, useEffect, useState } from "react";
import type { ApiSuccess, ProjectSummary } from "./types/api";
import type { ProjectDetails } from "./types/project-details";

export interface ProjectData {
  readonly projects: readonly ProjectSummary[];
  readonly synchronizedAt: string;
  readonly freshness: "fresh" | "stale";
}

export interface ProjectDetailData {
  readonly project: ProjectDetails;
  readonly synchronizedAt: string;
  readonly freshness: "fresh" | "stale";
}

type ResourceState<T> =
  | { readonly status: "loading" }
  | { readonly status: "error"; readonly retry: () => void }
  | { readonly status: "ready"; readonly value: T };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function projectPayload(
  value: unknown,
): ApiSuccess<readonly ProjectSummary[]> | undefined {
  if (!isRecord(value) || !Array.isArray(value.data) || !isRecord(value.meta)) {
    return undefined;
  }
  if (
    typeof value.meta.synchronizedAt !== "string" ||
    (value.meta.freshness !== "fresh" && value.meta.freshness !== "stale")
  ) {
    return undefined;
  }
  return value as unknown as ApiSuccess<readonly ProjectSummary[]>;
}

function projectDetailPayload(value: unknown): ApiSuccess<ProjectDetails> | undefined {
  if (!isRecord(value) || !isRecord(value.data) || !isRecord(value.meta)) {
    return undefined;
  }
  if (
    typeof value.meta.synchronizedAt !== "string" ||
    (value.meta.freshness !== "fresh" && value.meta.freshness !== "stale")
  ) {
    return undefined;
  }
  return value as unknown as ApiSuccess<ProjectDetails>;
}

function useRemoteResource<T>(
  url: string,
  initialValue: T | undefined,
  parse: (value: unknown) => T | undefined,
): ResourceState<T> {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<ResourceState<T>>(
    initialValue ? { status: "ready", value: initialValue } : { status: "loading" },
  );
  const retry = useCallback(() => {
    setState({ status: "loading" });
    setAttempt((value) => value + 1);
  }, []);

  useEffect(() => {
    if (initialValue && attempt === 0) return;
    const controller = new AbortController();

    void fetch(url, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("Réponse indisponible");
        const parsed = parse(await response.json());
        if (!parsed) throw new Error("Réponse invalide");
        setState({ status: "ready", value: parsed });
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setState({ status: "error", retry });
      });

    return () => controller.abort();
  }, [attempt, initialValue, parse, retry, url]);

  return state;
}

function parseProjectCollection(value: unknown): ProjectData | undefined {
  const payload = projectPayload(value);
  if (!payload?.meta.synchronizedAt || !payload.meta.freshness) return undefined;
  return {
    projects: payload.data,
    synchronizedAt: payload.meta.synchronizedAt,
    freshness: payload.meta.freshness,
  };
}

function parseProjectDetail(value: unknown): ProjectDetailData | undefined {
  const payload = projectDetailPayload(value);
  if (!payload?.meta.synchronizedAt || !payload.meta.freshness) return undefined;
  return {
    project: payload.data,
    synchronizedAt: payload.meta.synchronizedAt,
    freshness: payload.meta.freshness,
  };
}

export function useProjectCollection(
  initialValue?: ProjectData,
): ResourceState<ProjectData> {
  return useRemoteResource("/api/projects", initialValue, parseProjectCollection);
}

export function useProjectDetail(
  slug: string,
  initialValue?: ProjectDetailData,
): ResourceState<ProjectDetailData> {
  return useRemoteResource(
    `/api/projects/${encodeURIComponent(slug)}`,
    initialValue,
    parseProjectDetail,
  );
}
