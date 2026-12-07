import type { CatalogDocument } from "@/lib/documents/catalog";
import { attributionFor, type KeyTerm } from "@/lib/documents/keyTerms";
import type { ParsedAgreement, Run } from "@/lib/documents/parse";

function Runs({ runs }: { runs: Run[] }) {
  return runs.map((run, i) =>
    run.href ? (
      <a key={i} className="underline" href={run.href} target="_blank" rel="noreferrer">
        {run.text}
      </a>
    ) : run.bold ? (
      <strong key={i}>{run.text}</strong>
    ) : run.term ? (
      <span key={i} className="font-semibold text-indigo-700">
        {run.text}
      </span>
    ) : (
      run.text
    ),
  );
}

function Attribution({ doc }: { doc: CatalogDocument }) {
  const a = attributionFor(doc);
  return (
    <p className="text-xs text-zinc-500">
      {a.prefix}
      <a className="underline" href={a.version.url} target="_blank" rel="noreferrer">
        {a.version.text}
      </a>
      {a.middle}
      <a className="underline" href={a.license.url} target="_blank" rel="noreferrer">
        {a.license.text}
      </a>
      {a.suffix}
    </p>
  );
}

/** On-screen rendering of any catalog agreement: a key-terms table, then the full standard terms. */
export function AgreementPreview({
  doc,
  agreement,
  terms,
}: {
  doc: CatalogDocument;
  agreement: ParsedAgreement;
  terms: KeyTerm[];
}) {
  return (
    <article className="space-y-8 bg-white px-6 py-10 font-serif text-[15px] leading-relaxed text-zinc-900 shadow-sm ring-1 ring-zinc-200 sm:px-12">
      <header className="space-y-2">
        <h1 className="text-center text-2xl font-bold">{doc.name}</h1>
        <p className="text-sm">
          The terms below are the {doc.name} Standard Terms. The key terms in indigo are defined by the details in this
          table.
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">Key Terms</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[28rem] border-collapse text-sm">
            <tbody>
              {terms.map((term) => (
                <tr key={term.name}>
                  <th className="w-1/3 border border-zinc-300 p-2 text-left align-top font-semibold">{term.name}</th>
                  <td className="border border-zinc-300 p-2 align-top">
                    {term.missing ? (
                      <span className="rounded bg-amber-100 px-1 text-amber-800">{term.value}</span>
                    ) : (
                      term.value
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Attribution doc={doc} />
      </section>

      <section className="space-y-6 border-t border-zinc-200 pt-8">
        <h2 className="text-center text-xl font-bold">Standard Terms</h2>
        {agreement.sections.map((section) => (
          <div key={section.number} className="space-y-3">
            <h3 className="font-bold">
              {section.number}. {section.title}
            </h3>
            {section.items.map((item, i) => (
              <p key={i} className="sm:text-justify" style={{ marginLeft: `${(item.depth - 1) * 1.5}rem` }}>
                {item.label}{" "}
                {item.title && (
                  <>
                    <strong>{item.title}.</strong>{" "}
                  </>
                )}
                <Runs runs={item.runs} />
              </p>
            ))}
          </div>
        ))}
        <Attribution doc={doc} />
      </section>
    </article>
  );
}
