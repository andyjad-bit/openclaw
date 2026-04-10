import { describe, expect, it, vi } from "vitest";
import { sendOctomnomChannelText } from "./outbound.js";
import { encodeOctomnomReplyTarget } from "./target.js";

describe("sendOctomnomChannelText", () => {
  it("uses the encoded reply target override embedded in the destination", async () => {
    const fetchMock = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          ok: true,
          session_id: "session-123",
          enqueued_chars: 24,
          delivery: "api_backend_completer",
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        },
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    const to = encodeOctomnomReplyTarget({
      sessionId: "session-123",
      baseUrl: "http://127.0.0.1:19091",
      bearerToken: "sample-token",
    });

    await sendOctomnomChannelText({
      cfg: {
        channels: {
          octomnom: {
            baseUrl: "http://127.0.0.1:8011",
            bearerToken: "default-token",
          },
        },
      },
      to,
      text: "OpenClaw backend context",
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "http://127.0.0.1:19091/api/v0/sessions/session-123/backend_messages",
    );
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({
      method: "POST",
      headers: {
        Authorization: "Bearer sample-token",
      },
      body: JSON.stringify({ text: "OpenClaw backend context" }),
    });

    vi.unstubAllGlobals();
  });
});
