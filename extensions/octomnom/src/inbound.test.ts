import { EventEmitter } from "node:events";
import type { IncomingMessage } from "node:http";
import type { PluginRuntime } from "openclaw/plugin-sdk/runtime-store";
import { describe, expect, it, vi } from "vitest";
import { createMockServerResponse } from "../../../test/helpers/plugins/mock-http-response.js";
import { setOctomnomRuntime } from "./runtime.js";
import { createOctomnomBackendRequestHandler } from "./http.js";
import { formatOctomnomTarget, resolveOctomnomReplyTarget } from "./target.js";

type MockIncomingMessage = IncomingMessage & {
  destroyed?: boolean;
  destroy: () => MockIncomingMessage;
  socket: { remoteAddress: string };
};

function createJsonRequest(body: unknown): MockIncomingMessage {
  const req = new EventEmitter() as MockIncomingMessage;
  req.method = "POST";
  req.url = "/plugins/octomnom/backend-requested";
  req.headers = {
    "content-type": "application/json",
  };
  req.socket = { remoteAddress: "127.0.0.1" } as MockIncomingMessage["socket"];
  req.destroyed = false;
  req.destroy = (() => {
    req.destroyed = true;
    return req;
  }) as MockIncomingMessage["destroy"];

  void Promise.resolve().then(() => {
    req.emit("data", Buffer.from(JSON.stringify(body), "utf8"));
    req.emit("end");
  });

  return req;
}

function createMockRuntime(params?: {
  onDispatch?: (ctx: Record<string, unknown>) => void;
}): PluginRuntime {
  const sessionUpdatedAt = new Map<string, number>();
  return {
    channel: {
      routing: {
        resolveAgentRoute({
          accountId,
          peer,
        }: {
          accountId?: string | null;
          peer?: { kind?: string; id?: string } | null;
        }) {
          return {
            agentId: "octomnom-agent",
            channel: "octomnom",
            accountId: accountId ?? "default",
            sessionKey: `octomnom-agent:${peer?.id ?? "session"}`,
            mainSessionKey: "octomnom-agent:main",
            lastRoutePolicy: "session",
            matchedBy: "default",
          };
        },
      },
      session: {
        resolveStorePath(_store: string | undefined, { agentId }: { agentId: string }) {
          return agentId;
        },
        readSessionUpdatedAt({ sessionKey }: { sessionKey: string }) {
          return sessionUpdatedAt.get(sessionKey);
        },
        recordInboundSession({ sessionKey }: { sessionKey: string }) {
          sessionUpdatedAt.set(sessionKey, Date.now());
        },
      },
      reply: {
        resolveEnvelopeFormatOptions() {
          return {};
        },
        formatAgentEnvelope({ body }: { body: string }) {
          return body;
        },
        finalizeInboundContext(ctx: Record<string, unknown>) {
          return ctx as typeof ctx & { CommandAuthorized: boolean };
        },
        async dispatchReplyWithBufferedBlockDispatcher({
          ctx,
          dispatcherOptions,
        }: {
          ctx: { BodyForAgent?: string; Body?: string };
          dispatcherOptions: { deliver: (payload: { text: string }) => Promise<void> };
        }) {
          params?.onDispatch?.(ctx as Record<string, unknown>);
          expect(ctx.BodyForAgent).toContain("help the realtime agent answer");
          expect(ctx.BodyForAgent).toContain("User said hello");
          await dispatcherOptions.deliver({
            text: "OpenClaw backend context",
          });
        },
      },
    },
  } as unknown as PluginRuntime;
}

describe("Octomnom backend.requested ingress", () => {
  it("dispatches an agent turn and injects the assistant response into the Octomnom session", async () => {
    setOctomnomRuntime(createMockRuntime());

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

    const handler = createOctomnomBackendRequestHandler({
      cfg: {
        channels: {
          octomnom: {
            baseUrl: "http://127.0.0.1:8011",
          },
        },
      },
    });
    const req = createJsonRequest({
      type: "backend.requested",
      version: 1,
      session_id: "session-123",
      turn_id: "turn-abc",
      request: "help the realtime agent answer",
      user_transcript: "User said hello",
      context: {
        spawn_transcript: "spawn note",
        backend_conversation: [],
      },
    });
    const res = createMockServerResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(202);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "http://127.0.0.1:8011/api/v0/sessions/session-123/backend_messages",
    );
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({
      method: "POST",
      body: JSON.stringify({ text: "OpenClaw backend context" }),
    });

    vi.unstubAllGlobals();
  });

  it("uses the per-event reply target override when provided", async () => {
    let capturedOriginatingTo: string | undefined;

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

    setOctomnomRuntime(
      createMockRuntime({
        onDispatch: (ctx) => {
          capturedOriginatingTo =
            typeof ctx.OriginatingTo === "string" ? ctx.OriginatingTo : undefined;
        },
      }),
    );

    const handler = createOctomnomBackendRequestHandler({
      cfg: {
        channels: {
          octomnom: {
            baseUrl: "http://127.0.0.1:8011",
          },
        },
      },
    });
    const req = createJsonRequest({
      type: "backend.requested",
      version: 1,
      session_id: "session-123",
      turn_id: "turn-override",
      request: "help the realtime agent answer",
      user_transcript: "User said hello",
      reply_target: {
        base_url: "http://127.0.0.1:19091",
        bearer_token: "sample-token",
      },
      context: {
        spawn_transcript: "spawn note",
        backend_conversation: [],
      },
    });
    const res = createMockServerResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(202);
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
    expect(capturedOriginatingTo).toBeDefined();
    expect(formatOctomnomTarget(capturedOriginatingTo!)).toBe("session-123");
    expect(resolveOctomnomReplyTarget(capturedOriginatingTo!)).toEqual({
      baseUrl: "http://127.0.0.1:19091",
      bearerToken: "sample-token",
    });

    vi.unstubAllGlobals();
  });
});
