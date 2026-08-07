// @vitest-environment node

import { describe, expect, it } from "vitest";
import type { ProjectSummary } from "../src/types/api";
import { findProject } from "./projects";

describe("project API data", () => {
  it("retrouve un projet sans tenir compte de la casse", () => {
    const project = { slug: "prepatrack", name: "PrepaTrack" } as ProjectSummary;
    expect(findProject("PREPATRACK", [project])?.name).toBe("PrepaTrack");
    expect(findProject("inconnu", [project])).toBeUndefined();
  });
});
