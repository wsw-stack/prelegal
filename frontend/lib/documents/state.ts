import { defaultNdaData, type NdaData } from "@/lib/nda/types";

/** What the chat has worked out so far: the chosen document and its filled-in fields. */
export type DocumentState = {
  /** A catalog id, or null while the user is still deciding. */
  documentId: string | null;
  /** The Mutual NDA's cover-page fields. */
  nda: NdaData;
  /** Variable name to value, for every other document. Kept when switching documents. */
  values: Record<string, string>;
};

export const initialState: DocumentState = { documentId: null, nda: defaultNdaData, values: {} };
