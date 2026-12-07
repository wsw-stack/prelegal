/** A run of text; `term` marks a variable defined on the cover page. */
export type Run = { text: string; bold?: boolean; term?: boolean; href?: string };

/** A numbered clause, or a lettered sub-item (`depth` 2 and up). */
export type Item = { depth: number; label: string; title?: string; runs: Run[] };

export type Section = { number: string; title: string; items: Item[] };

export type ParsedAgreement = { title: string; sections: Section[] };

const INLINE =
  /\*\*(.+?)\*\*|<span class="\w+_link">([^<]*)<\/span>|\[([^\]]+)\]\((https?:[^)]+)\)|<span[^>]*>([^<]*)<\/span>/g;
const HEADING = /^<span class="header_\d"[^>]*>(.*?)<\/span>\s*(.*)$/;
const NUMBERED = /^(?:\d+|[a-z]|[ivx]+)\.\s+(.*)$/;
const ROMAN = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x", "xi", "xii", "xiii", "xiv", "xv"];

/** Sub-item markers, counted here because Markdown sources may repeat "1." for every item. */
function marker(depth: number, index: number): string {
  if (depth === 2) return `${String.fromCharCode(97 + (index % 26))}.`;
  return `${ROMAN[index] ?? index + 1}.`;
}

export function parseRuns(text: string): Run[] {
  const runs: Run[] = [];
  let last = 0;
  for (const m of text.matchAll(INLINE)) {
    if (m.index > last) runs.push({ text: text.slice(last, m.index) });
    // Bold text can hold variables, e.g. a whole disclaimer in capitals.
    if (m[1] !== undefined) runs.push(...parseRuns(m[1]).map((r) => ({ ...r, bold: true })));
    else if (m[2] !== undefined) runs.push({ text: m[2], term: true });
    else if (m[3] !== undefined) runs.push({ text: m[3], href: m[4] });
    // Other spans only carry an anchor id: `<span id="3.1"></span>` is empty, `<span id="5.3.a">if</span>` keeps its text.
    else if (m[5]) runs.push(...parseRuns(m[5]));
    last = m.index + m[0].length;
  }
  if (last < text.length) runs.push({ text: text.slice(last) });
  return runs;
}

/**
 * Parses a Common Paper agreement: numbered top-level sections, nested clauses
 * indented four spaces, and lettered sub-items below those.
 */
export function parseAgreement(markdown: string): ParsedAgreement {
  let title = "";
  const sections: Section[] = [];
  // How many items have been seen so far at each depth since their parent started.
  const counts: number[] = [];

  for (const raw of markdown.split("\n")) {
    if (!raw.trim()) continue;
    const heading = /^#\s+(.*)$/.exec(raw);
    if (heading) {
      title = heading[1].trim();
      continue;
    }

    const depth = Math.floor((raw.length - raw.trimStart().length) / 4);
    const numbered = NUMBERED.exec(raw.trim());
    const body = numbered ? numbered[1] : raw.trim();

    counts[depth] = (counts[depth] ?? 0) + 1;
    counts.length = depth + 1;

    if (depth === 0) {
      const t = HEADING.exec(body);
      sections.push({ number: String(counts[0]), title: (t ? t[1] : body).replace(/<[^>]+>/g, "").trim(), items: [] });
      continue;
    }
    // Text before any section heading has nowhere to go.
    const section = sections.at(-1);
    if (!section) continue;

    const label = depth === 1 ? `${section.number}.${counts[1]}` : marker(depth, counts[depth] - 1);
    const t = depth === 1 ? HEADING.exec(body) : null;
    section.items.push(
      t
        ? { depth, label, title: t[1].trim().replace(/\.$/, ""), runs: parseRuns(t[2]) }
        : { depth, label, runs: parseRuns(body) },
    );
  }

  if (sections.length === 0) throw new Error("No sections found in the agreement template");
  return { title, sections };
}
