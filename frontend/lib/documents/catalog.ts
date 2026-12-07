import catalog from "../../../templates/catalog.json";

export type CatalogDocument = {
  id: string;
  name: string;
  version: string;
  variables: string[];
  standardUrl: string;
};

/** The Mutual NDA has its own cover-page form; every other document is a list of variables. */
export const NDA_ID = "mutual-nda";

const documents: CatalogDocument[] = catalog.templates.map((t) => ({
  id: t.id,
  name: t.name,
  version: t.version,
  variables: t.variables,
  standardUrl: t.standard_url,
}));

export function getDocument(id: string | null): CatalogDocument | undefined {
  return documents.find((d) => d.id === id);
}
