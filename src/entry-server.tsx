import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { SiteRouter } from "./SiteRouter";
import type { PageData } from "./types/page";

export interface RenderResult {
  readonly html: string;
  readonly status: number;
}

export function render(
  pathname: string,
  pageData: PageData,
  status: number,
): RenderResult {
  return {
    html: renderToString(
      <StrictMode>
        <ErrorBoundary>
          <SiteRouter pathname={pathname} pageData={pageData} />
        </ErrorBoundary>
      </StrictMode>,
    ),
    status,
  };
}
