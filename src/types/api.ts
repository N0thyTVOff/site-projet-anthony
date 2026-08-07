export interface ApiMetadata {
  readonly generatedAt: string;
  readonly synchronizedAt?: string;
  readonly freshness?: "fresh" | "stale";
}

export interface ApiSuccess<T> {
  readonly data: T;
  readonly meta: ApiMetadata;
}

export interface ApiErrorDetails {
  readonly code: string;
  readonly message: string;
  readonly requestId: string;
}

export interface ApiErrorResponse {
  readonly error: ApiErrorDetails;
}

export interface ProjectSummary {
  readonly slug: string;
  readonly name: string;
  readonly description: string;
  readonly status: "en cours" | "disponible";
  readonly tags: readonly string[];
  readonly repositoryUrl: string;
  readonly featured: boolean;
  readonly homepageUrl: string | null;
  readonly primaryLanguage: string | null;
  readonly languages: readonly ProjectLanguage[];
  readonly license: ProjectLicense | null;
  readonly starsCount: number;
  readonly forksCount: number;
  readonly openIssuesCount: number;
  readonly defaultBranch: string;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly pushedAt: string | null;
}

export interface ProjectLanguage {
  readonly name: string;
  readonly bytes: number;
}

export interface ProjectLicense {
  readonly key: string;
  readonly name: string;
  readonly spdxId: string | null;
  readonly url: string | null;
}

export interface HealthStatus {
  readonly status: "ok";
}
