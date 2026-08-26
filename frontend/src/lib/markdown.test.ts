import { describe, expect, it } from "vitest";
import { renderMarkdown } from "./markdown";

describe("renderMarkdown", () => {
  it("renders bold and italic inline", () => {
    expect(renderMarkdown("**fett** und *kursiv*")).toBe("<p><strong>fett</strong> und <em>kursiv</em></p>");
  });

  it("renders headings by level", () => {
    expect(renderMarkdown("# A\n## B\n### C")).toBe("<h3>A</h3>\n<h4>B</h4>\n<h5>C</h5>");
  });

  it("renders bullet lists", () => {
    expect(renderMarkdown("- eins\n- zwei")).toBe("<ul>\n<li>eins</li>\n<li>zwei</li>\n</ul>");
  });

  it("escapes raw HTML so it can never inject tags", () => {
    expect(renderMarkdown("<script>alert(1)</script>")).toBe(
      "<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>"
    );
  });
});
