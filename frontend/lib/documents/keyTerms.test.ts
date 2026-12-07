import { describe, expect, it } from "vitest";

import { getDocument } from "./catalog";
import { attributionFor, buildKeyTerms, pdfFilename } from "./keyTerms";

const pilot = getDocument("pilot-agreement")!;

describe("buildKeyTerms", () => {
  it("lists every variable and marks the empty ones", () => {
    const terms = buildKeyTerms(pilot, { Provider: " Acme Inc. ", Customer: "  " });
    expect(terms.map((t) => t.name)).toEqual(pilot.variables);
    expect(terms.find((t) => t.name === "Provider")).toEqual({ name: "Provider", value: "Acme Inc.", missing: false });
    expect(terms.find((t) => t.name === "Customer")).toEqual({ name: "Customer", value: "[Customer]", missing: true });
  });
});

describe("pdfFilename", () => {
  it("uses the document name and any party names", () => {
    expect(pdfFilename(pilot, { Provider: "Acme, Inc.", Customer: "Globex" })).toBe("Pilot-Agreement-Acme-Inc-Globex.pdf");
    expect(pdfFilename(pilot, {})).toBe("Pilot-Agreement.pdf");
  });
});

describe("attributionFor", () => {
  it("credits Common Paper's version of the document under CC BY 4.0", () => {
    const a = attributionFor(pilot);
    expect(a.prefix).toBe("Common Paper Pilot Agreement ");
    expect(a.version).toEqual({ text: "Version 1.1", url: pilot.standardUrl });
    expect(a.license.text).toBe("CC BY 4.0");
  });
});
