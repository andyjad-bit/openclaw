import type { OctomnomBackendMessageResult } from "./types.js";

type FetchLike = (input: string, init: RequestInit) => Promise<Response>;

type PostOctomnomBackendMessageParams = {
  baseUrl: string;
  bearerToken?: string;
  sessionId: string;
  text: string;
  fetchFn?: FetchLike;
};

type OctomnomBackendMessageResponse = {
  ok?: boolean;
  session_id?: string;
  enqueued_chars?: number;
  delivery?: string;
};

export function buildOctomnomBackendMessageUrl(params: {
  baseUrl: string;
  sessionId: string;
}): string {
  const baseUrl = params.baseUrl.trim().replace(/\/+$/u, "");
  const sessionId = encodeURIComponent(params.sessionId);
  return `${baseUrl}/api/v0/sessions/${sessionId}/backend_messages`;
}

function buildBackendMessageId(result: { sessionId: string; enqueuedChars?: number }): string {
  return `octomnom:${result.sessionId}:backend:${String(result.enqueuedChars ?? 0)}`;
}

function normalizeBackendMessageResult(
  sessionId: string,
  payload: OctomnomBackendMessageResponse,
): OctomnomBackendMessageResult {
  const resolvedSessionId = payload.session_id?.trim() || sessionId;
  const result = {
    ok: payload.ok !== false,
    sessionId: resolvedSessionId,
    enqueuedChars: payload.enqueued_chars,
    delivery: payload.delivery,
  };
  return {
    ...result,
    messageId: buildBackendMessageId(result),
  };
}

export async function postOctomnomBackendMessage(
  params: PostOctomnomBackendMessageParams,
): Promise<OctomnomBackendMessageResult> {
  const fetchFn = params.fetchFn ?? globalThis.fetch;
  const text = params.text.trim();
  if (!text) {
    throw new Error("Octomnom backend message text is required");
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (params.bearerToken) {
    headers.Authorization = `Bearer ${params.bearerToken}`;
  }

  const response = await fetchFn(buildOctomnomBackendMessageUrl(params), {
    method: "POST",
    headers,
    body: JSON.stringify({ text }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(
      `Octomnom backend message injection failed (${String(response.status)}): ${
        body || response.statusText
      }`,
    );
  }

  const payload = (await response.json()) as OctomnomBackendMessageResponse;
  return normalizeBackendMessageResult(params.sessionId, payload);
}
