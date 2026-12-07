"use client";

import { useEffect, useMemo, useState } from "react";

import type { CatalogDocument } from "@/lib/documents/catalog";
import { buildKeyTerms, pdfFilename } from "@/lib/documents/keyTerms";
import { parseAgreement, type ParsedAgreement } from "@/lib/documents/parse";
import { loadTemplate } from "@/lib/documents/templates";

import { AgreementPreview } from "./AgreementPreview";
import { DownloadBar, missingStatus } from "./DownloadBar";

/** Preview and PDF download for any catalog document except the Mutual NDA. */
export function AgreementDocument({ doc, values }: { doc: CatalogDocument; values: Record<string, string> }) {
  const [loaded, setLoaded] = useState<{ id: string; agreement: ParsedAgreement } | null>(null);
  const [failed, setFailed] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadTemplate(doc.id)
      .then((markdown) => {
        if (!cancelled) setLoaded({ id: doc.id, agreement: parseAgreement(markdown) });
      })
      .catch((e) => {
        console.error(e);
        if (!cancelled) setFailed(doc.id);
      });
    return () => {
      cancelled = true;
    };
  }, [doc.id]);

  const terms = useMemo(() => buildKeyTerms(doc, values), [doc, values]);
  const agreement = loaded?.id === doc.id ? loaded.agreement : null;

  if (failed === doc.id) return <p className="text-sm text-red-600">Could not load the {doc.name} template.</p>;
  if (!agreement) return <p className="text-sm text-zinc-500">Loading the {doc.name}…</p>;

  return (
    <DownloadBar
      status={missingStatus(terms.filter((t) => t.missing).length)}
      filename={pdfFilename(doc, values)}
      render={async () => {
        // Loaded on demand: the PDF renderer is large and only needed here.
        const [{ pdf }, { AgreementPdf }] = await Promise.all([import("@react-pdf/renderer"), import("./AgreementPdf")]);
        return pdf(<AgreementPdf doc={doc} agreement={agreement} terms={terms} />).toBlob();
      }}
    >
      <AgreementPreview doc={doc} agreement={agreement} terms={terms} />
    </DownloadBar>
  );
}
