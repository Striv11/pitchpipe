import html from "../index.html?raw";
import { describe, expect, it } from "vitest";

function tags(name: string): string[] {
  return html.match(new RegExp(`<${name}\\b[^>]*>`, "g")) ?? [];
}

describe("static accessibility checks on index.html", () => {
  it("declares language, title and viewport", () => {
    expect(html).toMatch(/<html lang="[a-z-]+"/);
    expect(html).toMatch(/<title>[^<]+<\/title>/);
    expect(html).toMatch(/name="viewport"/);
  });

  it("has unique ids", () => {
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("has exactly one h1 and no skipped heading levels", () => {
    const levels = [...html.matchAll(/<h([1-6])\b/g)].map((m) => Number(m[1]));
    expect(levels.filter((l) => l === 1)).toHaveLength(1);
    levels.reduce((prev, l) => {
      expect(l - prev).toBeLessThanOrEqual(1);
      return l;
    }, 0);
  });

  it("gives every button an explicit type", () => {
    for (const b of tags("button")) expect(b).toMatch(/type="button"/);
  });

  it("labels form controls (wrapping label or aria-label)", () => {
    for (const control of ["select", "input"]) {
      for (const tag of tags(control)) {
        const id = /id="([^"]+)"/.exec(tag)?.[1];
        expect(id, tag).toBeDefined();
        const idx = html.indexOf(tag);
        const before = html.slice(0, idx);
        const insideLabel =
          before.lastIndexOf("<label") > before.lastIndexOf("</label>");
        expect(insideLabel || /aria-label=/.test(tag), `#${id}`).toBe(true);
      }
    }
  });

  it("gives role=meter an accessible name and value range", () => {
    const meter = tags("div").find((t) => t.includes('role="meter"'));
    expect(meter).toBeDefined();
    for (const a of [
      "aria-label",
      "aria-valuemin",
      "aria-valuemax",
      "aria-valuenow",
    ])
      expect(meter).toContain(a);
  });

  it("names lists and the error alert region", () => {
    for (const ol of tags("ol")) expect(ol).toMatch(/aria-label=/);
    expect(html).toMatch(/role="alert"/);
  });
});
