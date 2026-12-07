import { afterEach, describe, expect, it, vi } from "vitest";

import { initialState } from "@/lib/documents/state";
import { defaultNdaData } from "@/lib/nda/types";

import { ChatError, sendChat, type ChatMessage } from "./api";

const messages: ChatMessage[] = [{ role: "user", content: "Acme and Globex." }];

function stubFetch(status: number, body: unknown) {
  const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

afterEach(() => vi.unstubAllGlobals());

describe("sendChat", () => {
  it("posts the conversation and current fields to /api/chat", async () => {
    const fetch = stubFetch(200, { reply: "Hi", documentId: null, nda: defaultNdaData, values: {} });
    await sendChat(messages, initialState);

    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe("/api/chat");
    expect(init.method).toBe("POST");
    expect(init.headers).toEqual({ "Content-Type": "application/json" });
    expect(JSON.parse(init.body)).toEqual({ messages, ...initialState });
  });

  it("returns the reply, the chosen document and the updated fields", async () => {
    const turn = { reply: "Noted.", documentId: "pilot-agreement", nda: defaultNdaData, values: { Provider: "Acme" } };
    stubFetch(200, turn);
    await expect(sendChat(messages, initialState)).resolves.toEqual(turn);
  });

  it.each([
    [503, "The AI assistant is not configured. Set OPENROUTER_API_KEY."],
    [502, "The AI assistant didn't respond. Please try again."],
  ])("uses the server's message for a %i", async (status, detail) => {
    stubFetch(status, { detail });
    await expect(sendChat(messages, initialState)).rejects.toThrow(new ChatError(detail));
  });

  it("falls back to a generic message when there is no readable detail", async () => {
    stubFetch(422, { detail: [{ msg: "Field required" }] });
    await expect(sendChat(messages, initialState)).rejects.toThrow("Something went wrong. Please try again.");
  });

  it("reports a network failure", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    await expect(sendChat(messages, initialState)).rejects.toThrow("Could not reach the server.");
  });

  it("rejects a response without a reply and fields", async () => {
    stubFetch(200, { reply: "Hi" });
    await expect(sendChat(messages, initialState)).rejects.toBeInstanceOf(ChatError);
  });
});
