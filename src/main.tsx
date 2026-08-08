import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { ClientRouter } from "./ClientRouter";
import { ErrorBoundary } from "./components/ErrorBoundary";
import type { PageData } from "./types/page";
import "./styles.css";

const root = document.querySelector<HTMLDivElement>("#root");

function readPageData(): PageData | undefined {
  const element = document.querySelector<HTMLScriptElement>("#page-data");
  if (!element?.textContent) return undefined;
  try {
    const value = JSON.parse(element.textContent) as unknown;
    if (typeof value !== "object" || value === null || !("kind" in value)) {
      return undefined;
    }
    return value as PageData;
  } catch {
    return undefined;
  }
}

if (!root) {
  throw new Error("Le conteneur principal de l’application est introuvable.");
}

const application = (
  <StrictMode>
    <ErrorBoundary>
      <ClientRouter pathname={window.location.pathname} pageData={readPageData()} />
    </ErrorBoundary>
  </StrictMode>
);

const isStaticSnapshot = root.dataset.staticSnapshot === "true";

if (root.childElementCount > 0 && !isStaticSnapshot) {
  hydrateRoot(root, application);
} else {
  if (isStaticSnapshot) root.replaceChildren();
  createRoot(root).render(application);
}
