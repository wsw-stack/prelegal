import { Document, Font, Link, Page, StyleSheet, Text, View } from "@react-pdf/renderer";

import type { CatalogDocument } from "@/lib/documents/catalog";
import { attributionFor, type KeyTerm } from "@/lib/documents/keyTerms";
import type { ParsedAgreement } from "@/lib/documents/parse";

// Never split words with hyphens; legal text and URLs should stay intact.
Font.registerHyphenationCallback((word) => [word]);

const styles = StyleSheet.create({
  page: { paddingVertical: 56, paddingHorizontal: 64, fontFamily: "Times-Roman", fontSize: 10.5, lineHeight: 1.4 },
  title: { fontFamily: "Times-Bold", fontSize: 18, textAlign: "center", marginBottom: 12 },
  intro: { fontSize: 9.5, marginBottom: 12 },
  heading: { fontFamily: "Times-Bold", fontSize: 13, marginBottom: 6 },
  sectionHeading: { fontFamily: "Times-Bold", fontSize: 11.5, marginTop: 8, marginBottom: 4 },
  table: { marginBottom: 8, borderTopWidth: 1, borderLeftWidth: 1, borderColor: "#999" },
  row: { flexDirection: "row" },
  cell: { flex: 1, minHeight: 20, padding: 4, borderRightWidth: 1, borderBottomWidth: 1, borderColor: "#999" },
  nameCell: { flex: 0.6, fontFamily: "Times-Bold" },
  missing: { backgroundColor: "#fef3c7" },
  attribution: { marginTop: 10, fontSize: 8, color: "#555" },
  link: { color: "#555" },
  item: { marginBottom: 5, textAlign: "justify" },
  bold: { fontFamily: "Times-Bold" },
});

function Attribution({ doc }: { doc: CatalogDocument }) {
  const a = attributionFor(doc);
  return (
    <Text style={styles.attribution}>
      {a.prefix}
      <Link style={styles.link} src={a.version.url}>
        {a.version.text}
      </Link>
      {a.middle}
      <Link style={styles.link} src={a.license.url}>
        {a.license.text}
      </Link>
      {a.suffix}
    </Text>
  );
}

/** Printable PDF rendering of any catalog agreement; mirrors AgreementPreview. */
export function AgreementPdf({
  doc,
  agreement,
  terms,
}: {
  doc: CatalogDocument;
  agreement: ParsedAgreement;
  terms: KeyTerm[];
}) {
  return (
    <Document title={doc.name} creator="prelegal">
      <Page size="LETTER" style={styles.page}>
        <Text style={styles.title}>{doc.name}</Text>
        <Text style={styles.intro}>
          The terms that follow are the {doc.name} Standard Terms. They are completed by the key terms below.
        </Text>
        <Text style={styles.heading}>Key Terms</Text>
        <View style={styles.table}>
          {terms.map((term) => (
            <View key={term.name} style={styles.row} wrap={false}>
              <Text style={[styles.cell, styles.nameCell]}>{term.name}</Text>
              <View style={styles.cell}>
                <Text style={term.missing ? styles.missing : undefined}>{term.value}</Text>
              </View>
            </View>
          ))}
        </View>
        <Attribution doc={doc} />
      </Page>

      <Page size="LETTER" style={styles.page}>
        <Text style={styles.title}>Standard Terms</Text>
        {agreement.sections.map((section) => (
          <View key={section.number}>
            <Text style={styles.sectionHeading}>
              {section.number}. {section.title}
            </Text>
            {section.items.map((item, i) => (
              <Text key={i} style={[styles.item, { marginLeft: (item.depth - 1) * 16 }]}>
                {item.label} {item.title && <Text style={styles.bold}>{item.title}. </Text>}
                {item.runs.map((run, j) => (
                  <Text key={j} style={run.bold || run.term ? styles.bold : undefined}>
                    {run.text}
                  </Text>
                ))}
              </Text>
            ))}
          </View>
        ))}
        <Attribution doc={doc} />
      </Page>
    </Document>
  );
}
