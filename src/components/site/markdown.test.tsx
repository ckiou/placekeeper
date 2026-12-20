import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { MarkdownArticle } from "./markdown";

const render = (md: string) => renderToStaticMarkup(<MarkdownArticle>{md}</MarkdownArticle>);

describe("MarkdownArticle", () => {
  it("renders headings, emphasis, lists and links", () => {
    const html = render("## Getting there\n\nTake the **ferry**.\n\n- one\n- two\n\n[Fullers](https://www.fullers.co.nz)");
    expect(html).toContain("<h2>Getting there</h2>");
    expect(html).toContain("<strong>ferry</strong>");
    expect(html).toContain("<li>one</li>");
    expect(html).toContain('href="https://www.fullers.co.nz" target="_blank" rel="noopener noreferrer"');
  });

  it("drops raw HTML, so scripts and event handlers never reach the page", () => {
    const html = render('Hi <script>alert(1)</script> <img src=x onerror="alert(2)"> <iframe src="https://evil.test"></iframe>');
    expect(html).not.toMatch(/<script|<img|<iframe|onerror|evil\.test/);
    // Words between inline tags may stay, as plain text that can't run.
    expect(html).toBe('<div class="pk-prose"><p>Hi alert(1)  </p></div>');

    const block = render("Intro\n\n<script>\nalert(1)\n</script>\n\nOutro");
    expect(block.replace(/\s+/g, "")).toBe('<divclass="pk-prose"><p>Intro</p><p>Outro</p></div>');
  });

  it("removes javascript: links and markdown images", () => {
    const html = render("[click](javascript:alert(1)) ![photo](https://evil.test/a.png)");
    expect(html).not.toContain("javascript:");
    expect(html).not.toContain("<img");
  });

  it("turns a level 1 heading into level 2 (the page title is level 1)", () => {
    expect(render("# Big")).toContain("<h2>Big</h2>");
    expect(render("# Big")).not.toContain("<h1");
  });
});
