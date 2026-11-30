import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Markdown } from "@/components/ui/Markdown";

function render(source: string): string {
  return renderToStaticMarkup(<Markdown source={source} />);
}

describe("Markdown", () => {
  it("drops raw HTML instead of rendering it", () => {
    const html = render("Before <script>alert('unsafe')</script> after");
    expect(html).not.toContain("<script");
    expect(html).toContain("Before");
    expect(html).toContain("after");
  });

  it("removes dangerous URL schemes", () => {
    const html = render("[unsafe](javascript:alert('x'))");
    expect(html).toContain(">unsafe</a>");
    expect(html).toContain('href=""');
    expect(html).not.toContain("javascript:");
  });

  it("preserves supported external, email, and relative URLs", () => {
    const html = render(
      "[web](https://www.acm.org) [email](mailto:chapter@cit.edu.in) [local](/events/)",
    );
    expect(html).toContain('href="https://www.acm.org"');
    expect(html).toContain('href="mailto:chapter@cit.edu.in"');
    expect(html).toContain('href="/events/"');
  });
});
