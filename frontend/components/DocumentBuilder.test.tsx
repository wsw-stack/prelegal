// @vitest-environment jsdom
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Clause } from "@/lib/nda/standardTerms";
import { defaultNdaData, type NdaData } from "@/lib/nda/types";

import { DocumentBuilder } from "./DocumentBuilder";

const toBlob = vi.fn();
vi.mock("@react-pdf/renderer", () => ({ pdf: () => ({ toBlob }) }));
vi.mock("./NdaPdf", () => ({ NdaPdf: () => null }));
vi.mock("./AgreementPdf", () => ({ AgreementPdf: () => null }));
vi.mock("@/lib/documents/templates", () => ({
  loadTemplate: vi.fn(async () =>
    [
      "# Pilot Agreement",
      "",
      '1. <span class="header_2" id="1">Pilot Access</span>',
      '    1. <span class="header_3" id="1.1">Access and Use.</span>  During the <span class="orderform_link">Pilot Period</span>, <span class="orderform_link">Customer</span> may use it.',
    ].join("\n"),
  ),
}));

const clauses: Clause[] = [
  { number: 1, title: "Introduction", body: [{ text: "Use for the " }, { text: "Purpose", term: true }, { text: "." }] },
];

const party = (company: string) => ({ name: "", title: "", company, noticeAddress: "" });

/** Makes the next chat request answer with `reply`, the chosen document and its fields. */
function replyWith(reply: string, nda: NdaData, documentId: string | null = "mutual-nda", values: Record<string, string> = {}) {
  vi.mocked(fetch).mockResolvedValueOnce(new Response(JSON.stringify({ reply, documentId, nda, values }), { status: 200 }));
}

function setup() {
  const user = userEvent.setup();
  render(<DocumentBuilder ndaClauses={clauses} />);
  const say = async (text: string, reply: string) => {
    await user.type(screen.getByRole("textbox", { name: "Message" }), `${text}{Enter}`);
    await screen.findByText(reply);
  };
  return { user, say };
}

beforeEach(() => vi.stubGlobal("fetch", vi.fn()));
afterEach(() => vi.unstubAllGlobals());

describe("DocumentBuilder", () => {
  it("starts with the chat and no document until one is chosen", () => {
    setup();
    expect(screen.getByRole("region", { name: "Chat with the AI assistant" })).toBeInTheDocument();
    expect(screen.getByText(/once you have chosen which one you need/)).toBeInTheDocument();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Download PDF" })).not.toBeInTheDocument();
  });

  it("shows the Mutual NDA with every required field missing once it is chosen", async () => {
    const { say } = setup();
    replyWith("Which two companies?", defaultNdaData);
    await say("I need an NDA", "Which two companies?");

    const preview = screen.getByRole("article");
    expect(screen.getByText("11 fields still empty (highlighted).")).toBeInTheDocument();
    expect(preview).toHaveTextContent("[Effective date]");
    expect(preview).toHaveTextContent("Use for the Purpose.");
  });

  it("fills in the preview and missing count from the chat", async () => {
    const { say } = setup();
    replyWith("Thanks! Who signs for Acme?", {
      ...defaultNdaData,
      effectiveDate: "2026-11-15",
      governingLaw: "Delaware",
      parties: [party("Acme"), party("Globex")],
    });
    await say("Acme and Globex, Delaware law, starting 15 Nov 2026", "Thanks! Who signs for Acme?");

    const preview = screen.getByRole("article");
    expect(within(preview).getByRole("cell", { name: "Acme" })).toBeInTheDocument();
    expect(within(preview).getByRole("cell", { name: "Globex" })).toBeInTheDocument();
    expect(preview).toHaveTextContent("November 15, 2026");
    expect(screen.getByText("7 fields still empty (highlighted).")).toBeInTheDocument();
  });

  it("shows another catalog document with its key terms and full text", async () => {
    const { say } = setup();
    replyWith("A pilot it is. Who is the Provider?", defaultNdaData, "pilot-agreement", { Provider: "Acme Inc." });
    await say("I want to trial your product", "A pilot it is. Who is the Provider?");

    const preview = await screen.findByRole("article");
    expect(within(preview).getByRole("heading", { name: "Pilot Agreement" })).toBeInTheDocument();
    expect(within(preview).getByRole("row", { name: /Provider Acme Inc\./ })).toBeInTheDocument();
    expect(within(preview).getByRole("row", { name: /Customer \[Customer\]/ })).toBeInTheDocument();
    expect(preview).toHaveTextContent("1.1 Access and Use. During the Pilot Period, Customer may use it.");
    expect(screen.getByText("7 fields still empty (highlighted).")).toBeInTheDocument();
  });

  it("keeps values when the assistant switches documents", async () => {
    const { say } = setup();
    replyWith("Pilot, then.", defaultNdaData, "pilot-agreement", { Provider: "Acme Inc.", "Governing Law": "Delaware" });
    await say("A pilot", "Pilot, then.");
    replyWith("Switching to a design partner agreement.", defaultNdaData, "design-partner-agreement", { Partner: "Globex" });
    await say("Actually a design partner agreement", "Switching to a design partner agreement.");

    const preview = await screen.findByRole("heading", { name: "Design Partner Agreement" });
    expect(preview).toBeInTheDocument();
    const article = screen.getByRole("article");
    expect(within(article).getByRole("row", { name: /Partner Globex/ })).toBeInTheDocument();
    expect(within(article).getByRole("row", { name: /Governing Law Delaware/ })).toBeInTheDocument();
  });

  it("sends the current fields with each message", async () => {
    const { say } = setup();
    const afterFirst = { ...defaultNdaData, parties: [party("Acme"), party("Globex")] as NdaData["parties"] };
    replyWith("Which state's law?", afterFirst);
    await say("Acme and Globex", "Which state's law?");
    replyWith("Delaware it is.", { ...afterFirst, governingLaw: "Delaware" });
    await say("Delaware", "Delaware it is.");

    const sent = JSON.parse(vi.mocked(fetch).mock.calls[1][1]!.body as string);
    expect(sent).toMatchObject({ documentId: "mutual-nda", nda: afterFirst, values: {} });
  });

  describe("PDF download", () => {
    let downloads: string[];

    beforeEach(() => {
      downloads = [];
      URL.createObjectURL = vi.fn(() => "blob:nda");
      URL.revokeObjectURL = vi.fn();
      vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
        downloads.push(this.download);
      });
    });

    afterEach(() => {
      vi.restoreAllMocks();
      toBlob.mockReset();
    });

    it("downloads a PDF named after the companies", async () => {
      toBlob.mockResolvedValue(new Blob(["%PDF-"]));
      const { user, say } = setup();
      replyWith("Done.", { ...defaultNdaData, parties: [party("Acme, Inc."), party("Globex")] });
      await say("Acme, Inc. and Globex", "Done.");

      await user.click(screen.getByRole("button", { name: "Download PDF" }));

      expect(await screen.findByRole("button", { name: "Download PDF" })).toBeEnabled();
      expect(downloads).toEqual(["Mutual-NDA-Acme-Inc-Globex.pdf"]);
    });

    it("downloads another document named after its parties", async () => {
      toBlob.mockResolvedValue(new Blob(["%PDF-"]));
      const { user, say } = setup();
      replyWith("Ok.", defaultNdaData, "pilot-agreement", { Provider: "Acme Inc.", Customer: "Globex" });
      await say("A pilot", "Ok.");

      await user.click(await screen.findByRole("button", { name: "Download PDF" }));

      await waitFor(() => expect(downloads).toEqual(["Pilot-Agreement-Acme-Inc-Globex.pdf"]));
    });

    it("shows an error and re-enables the button when generation fails", async () => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      toBlob.mockRejectedValue(new Error("boom"));
      const { user, say } = setup();
      replyWith("Which companies?", defaultNdaData);
      await say("An NDA", "Which companies?");

      await user.click(screen.getByRole("button", { name: "Download PDF" }));

      expect(await screen.findByText("Could not generate the PDF. Please try again.")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Download PDF" })).toBeEnabled();
      expect(downloads).toEqual([]);
    });
  });
});
