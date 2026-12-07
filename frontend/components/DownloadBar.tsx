"use client";

import { useState, type ReactNode } from "react";

/** A status line and a "Download PDF" button; `render` builds the PDF only when clicked. */
export function DownloadBar({
  status,
  filename,
  render,
  children,
}: {
  status: string;
  filename: string;
  render: () => Promise<Blob>;
  children: ReactNode;
}) {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function download() {
    setDownloading(true);
    setError(null);
    try {
      const blob = await render();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      // Some browsers only download from links in the document, and start the
      // download asynchronously, so keep the URL alive for a while.
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (e) {
      console.error(e);
      setError("Could not generate the PDF. Please try again.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-zinc-600">{status}</p>
        <button
          type="button"
          onClick={download}
          disabled={downloading}
          className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-500 disabled:opacity-60"
        >
          {downloading ? "Preparing PDF…" : "Download PDF"}
        </button>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {children}
    </div>
  );
}

export function missingStatus(count: number): string {
  return count === 0 ? "All fields are filled in." : `${count} field${count === 1 ? "" : "s"} still empty (highlighted).`;
}
