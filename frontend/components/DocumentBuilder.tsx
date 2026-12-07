"use client";

import { useState } from "react";

import { getDocument, NDA_ID } from "@/lib/documents/catalog";
import { initialState, type DocumentState } from "@/lib/documents/state";
import type { Clause } from "@/lib/nda/standardTerms";

import { AgreementDocument } from "./AgreementDocument";
import { ChatPanel } from "./ChatPanel";
import { NdaDocument } from "./NdaDocument";

/** AI chat on the left, live document preview on the right, and PDF download. */
export function DocumentBuilder({ ndaClauses }: { ndaClauses: Clause[] }) {
  const [state, setState] = useState<DocumentState>(initialState);
  const doc = getDocument(state.documentId);

  return (
    <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-8 px-4 py-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="space-y-6">
        <header className="space-y-2">
          <h1 className="text-2xl font-semibold text-zinc-900">Legal document creator</h1>
          <p className="text-sm text-zinc-600">
            Tell the AI assistant what you need and it will guide you through the details. The document on the right
            updates as you go, and you can download it as a PDF.
          </p>
        </header>
        <ChatPanel
          state={state}
          // Values are kept per variable name, so details carry over when the document changes.
          onTurn={(turn) => setState((s) => ({ ...turn, values: { ...s.values, ...turn.values } }))}
        />
      </div>

      <div className="space-y-4 lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:self-start lg:overflow-y-auto">
        {!doc ? (
          <div className="rounded-lg border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-600">
            Your document will appear here once you have chosen which one you need.
          </div>
        ) : doc.id === NDA_ID ? (
          <NdaDocument data={state.nda} clauses={ndaClauses} />
        ) : (
          <AgreementDocument doc={doc} values={state.values} />
        )}
      </div>
    </div>
  );
}
