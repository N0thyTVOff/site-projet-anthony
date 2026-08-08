// @vitest-environment node

import { describe, expect, it } from "vitest";
import { createProjectPresentationPolicy } from "./project-presentation";

describe("project presentation policy", () => {
  it("dérive les exclusions et redirections du registre éditorial", () => {
    expect(
      createProjectPresentationPolicy({
        public: { aliases: ["ancien-public"] },
        interne: { excluded: true },
      }),
    ).toMatchObject({
      excludedSlugs: ["interne"],
      renamedSlugs: { "ancien-public": "public" },
    });
  });
});
