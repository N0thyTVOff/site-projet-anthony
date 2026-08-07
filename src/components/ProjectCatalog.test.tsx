import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { projectFixture } from "../test/project-fixture";
import { ProjectCatalog } from "./ProjectCatalog";

function apiResponse() {
  return new Response(
    JSON.stringify({
      data: [projectFixture()],
      meta: {
        generatedAt: "2026-08-08T00:00:01.000Z",
        synchronizedAt: "2026-08-08T00:00:00.000Z",
        freshness: "fresh",
      },
    }),
    { status: 200, headers: { "Content-Type": "application/json" } },
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("ProjectCatalog remote states", () => {
  it("affiche le chargement puis les projets reçus", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(apiResponse()));
    render(<ProjectCatalog />);
    expect(screen.getByRole("status")).toHaveTextContent("Chargement");
    expect(await screen.findByRole("heading", { name: "PrepaTrack" })).toBeVisible();
  });

  it("permet de réessayer après une erreur", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error("réseau"))
      .mockResolvedValueOnce(apiResponse());
    vi.stubGlobal("fetch", fetchMock);
    render(<ProjectCatalog />);

    const retry = await screen.findByRole("button", { name: "Réessayer" });
    fireEvent.click(retry);
    expect(await screen.findByRole("heading", { name: "PrepaTrack" })).toBeVisible();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("refuse une réponse HTTP ou JSON invalide", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(new Response("indisponible", { status: 503 }))
        .mockResolvedValueOnce(
          new Response(JSON.stringify({ data: [] }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          }),
        ),
    );
    const { unmount } = render(<ProjectCatalog />);
    expect(await screen.findByRole("alert")).toBeVisible();
    unmount();
    render(<ProjectCatalog />);
    expect(await screen.findByRole("alert")).toBeVisible();
  });
});
