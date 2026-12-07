"use client";

import { useMemo } from "react";

import { buildCoverPage, pdfFilename } from "@/lib/nda/coverPage";
import type { Clause } from "@/lib/nda/standardTerms";
import type { NdaData } from "@/lib/nda/types";

import { DownloadBar, missingStatus } from "./DownloadBar";
import { NdaPreview } from "./NdaPreview";

/** Preview and PDF download for the Mutual NDA. */
export function NdaDocument({ data, clauses }: { data: NdaData; clauses: Clause[] }) {
  const cover = useMemo(() => buildCoverPage(data), [data]);
  const missingCount = useMemo(
    () => [...cover.sections.flatMap((s) => s.lines), ...cover.partyRows.flatMap((r) => r.values)].filter((f) => f.missing).length,
    [cover],
  );

  return (
    <DownloadBar
      status={missingStatus(missingCount)}
      filename={pdfFilename(data)}
      render={async () => {
        // Loaded on demand: the PDF renderer is large and only needed here.
        const [{ pdf }, { NdaPdf }] = await Promise.all([import("@react-pdf/renderer"), import("./NdaPdf")]);
        return pdf(<NdaPdf cover={cover} clauses={clauses} />).toBlob();
      }}
    >
      <NdaPreview cover={cover} clauses={clauses} />
    </DownloadBar>
  );
}
