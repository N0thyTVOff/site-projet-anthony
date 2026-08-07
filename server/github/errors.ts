export type GitHubErrorKind =
  "invalid_response" | "not_found" | "rate_limited" | "unauthorized" | "unavailable";

export class GitHubServiceError extends Error {
  readonly kind: GitHubErrorKind;
  readonly retryAfterSeconds: number | undefined;

  constructor(kind: GitHubErrorKind, message: string, retryAfterSeconds?: number) {
    super(message);
    this.name = "GitHubServiceError";
    this.kind = kind;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}
