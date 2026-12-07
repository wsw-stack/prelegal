import type { CatalogDocument } from "./catalog";

export type KeyTerm = { name: string; value: string; missing: boolean };

/** One row per variable of the document, in catalog order, flagging those still empty. */
export function buildKeyTerms(doc: CatalogDocument, values: Record<string, string>): KeyTerm[] {
  return doc.variables.map((name) => {
    const value = (values[name] ?? "").trim();
    return value ? { name, value, missing: false } : { name, value: `[${name}]`, missing: true };
  });
}

/** Builds a safe download filename such as "Pilot-Agreement-Acme-Globex.pdf". */
export function pdfFilename(doc: CatalogDocument, values: Record<string, string>): string {
  const slug = (s: string) => s.trim().replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  // The party names are the first variables that look like companies; use whichever are filled in.
  const parties = ["Provider", "Customer", "Partner", "Company"].map((n) => slug(values[n] ?? "")).filter(Boolean);
  return [slug(doc.name), ...parties].join("-") + ".pdf";
}

/** CC BY 4.0 requires this attribution on every generated document. */
export function attributionFor(doc: CatalogDocument) {
  return {
    prefix: `Common Paper ${doc.name} `,
    version: { text: `Version ${doc.version}`, url: doc.standardUrl },
    middle: " free to use under ",
    license: { text: "CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0/" },
    suffix: ".",
  };
}
