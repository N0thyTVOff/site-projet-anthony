// @vitest-environment node

import { describe, expect, it } from "vitest";
import { renderSafeGitHubMarkdown } from "./markdown";

describe("release notes Markdown", () => {
  it("rend le Markdown GitHub utile", () => {
    const html = renderSafeGitHubMarkdown("## Correctifs\n\n- premier\n- second");
    expect(html).toContain("<h2>Correctifs</h2>");
    expect(html).toContain("<li>premier</li>");
  });

  it("retire les scripts, attributs et protocoles dangereux", () => {
    const html = renderSafeGitHubMarkdown(
      '<script>alert(1)</script><a href="javascript:alert(1)" onclick="alert(2)">piège</a>',
    );
    expect(html).not.toMatch(/script|javascript:|onclick/iu);
    expect(html).toContain("piège");
  });
});
