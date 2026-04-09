import { describe, expect, it } from "vitest";
import { buildOctomnomBackendMessageUrl, postOctomnomBackendMessage } from "./client.js";

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

describe("postOctomnomBackendMessage", () => {
  it("posts backend message text to the Octomnom API v0 session endpoint", async () => {
    const calls: Array<{ input: string; init: RequestInit }> = [];
    const result = await postOctomnomBackendMessage({
      baseUrl: "http://127.0.0.1:8011/",
      bearerToken: "shared",
      sessionId: "session-123",
      text: "  backend hint  ",
      fetchFn: async (input, init) => {
        calls.push({ input, init });
        return jsonResponse({
          ok: true,
          session_id: "session-123",
          enqueued_chars: 12,
          delivery: "api_backend_completer",
        });
      },
    });

    expect(calls).toHaveLength(1);
    expect(calls[0]?.input).toBe(
      "http://127.0.0.1:8011/api/v0/sessions/session-123/backend_messages",
    );
    expect(calls[0]?.init).toMatchObject({
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer shared",
      },
      body: JSON.stringify({ text: "backend hint" }),
    });
    expect(result).toMatchObject({
      ok: true,
      sessionId: "session-123",
      enqueuedChars: 12,
      delivery: "api_backend_completer",
    });
    expect(result.messageId).toBe("octomnom:session-123:backend:12");
  });

  it("encodes session ids when building the backend message URL", () => {
    expect(
      buildOctomnomBackendMessageUrl({
        baseUrl: "https://octomnom.example/base",
        sessionId: "session/with space",
      }),
    ).toBe("https://octomnom.example/base/api/v0/sessions/session%2Fwith%20space/backend_messages");
  });
});
