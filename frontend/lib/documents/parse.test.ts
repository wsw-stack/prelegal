import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import catalog from "../../../templates/catalog.json";
import { parseAgreement, parseRuns } from "./parse";

describe("parseRuns", () => {
  it("splits bold text, variables and links, and drops anchors", () => {
    expect(
      parseRuns('<span id="1.1"></span>**"Fees"** are due to <span class="orderform_link">Provider</span>, see [Terms](https://x.io/t).'),
    ).toEqual([
      { text: '"Fees"', bold: true },
      { text: " are due to " },
      { text: "Provider", term: true },
      { text: ", see " },
      { text: "Terms", href: "https://x.io/t" },
      { text: "." },
    ]);
  });
});

describe("parseAgreement", () => {
  const md = [
    "# Sample Agreement",
    "",
    '1. <span class="header_2" id="1">Access</span>',
    '    1. <span class="header_3" id="1.1">Use.</span>  <span class="coverpage_link">Customer</span> may use it.',
    "    1. Plain clause that Markdown numbers itself.",
    "        a. First item",
    "        a. Second item",
    "            i. Nested",
    '1. <span class="header_2" id="2">Payment</span>',
    "    1. Pay up.",
  ].join("\n");

  it("numbers sections, clauses and sub-items by position", () => {
    const { title, sections } = parseAgreement(md);
    expect(title).toBe("Sample Agreement");
    expect(sections.map((s) => [s.number, s.title])).toEqual([
      ["1", "Access"],
      ["2", "Payment"],
    ]);
    expect(sections[0].items.map((i) => [i.depth, i.label])).toEqual([
      [1, "1.1"],
      [1, "1.2"],
      [2, "a."],
      [2, "b."],
      [3, "i."],
    ]);
    expect(sections[1].items[0].label).toBe("2.1");
  });

  it("separates a clause heading from its text", () => {
    const [first] = parseAgreement(md).sections[0].items;
    expect(first.title).toBe("Use");
    expect(first.runs).toEqual([{ text: "Customer", term: true }, { text: " may use it." }]);
  });

  it("rejects text with no sections", () => {
    expect(() => parseAgreement("# Empty")).toThrow("No sections");
  });

  it.each(catalog.templates.filter((t) => t.id !== "mutual-nda").map((t) => [t.id, t.files[0]]))(
    "parses the %s template without leaking markup",
    (_id, file) => {
      const templates = path.join(__dirname, "../../../templates");
      expect(readdirSync(templates)).toContain(file);
      const { sections } = parseAgreement(readFileSync(path.join(templates, file), "utf8"));
      const text = sections.flatMap((s) => s.items.flatMap((i) => i.runs.map((r) => r.text))).join(" ");
      expect(sections.length).toBeGreaterThan(2);
      expect(text).not.toMatch(/<span|\*\*/);
    },
  );
});
