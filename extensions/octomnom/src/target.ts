const TARGET_PREFIX_RE = /^(octomnom:|session:)/iu;
const REPLY_TARGET_PREFIX = "octomnom+reply:";

export type OctomnomReplyTargetOverride = {
  baseUrl: string;
  bearerToken?: string;
};

type ParsedOctomnomTarget = {
  sessionId: string;
  replyTarget?: OctomnomReplyTargetOverride;
};

function parseReplyTargetEnvelope(raw: string): ParsedOctomnomTarget | undefined {
  const trimmed = raw.trim();
  if (!trimmed.startsWith(REPLY_TARGET_PREFIX)) {
    return undefined;
  }
  const encoded = trimmed.slice(REPLY_TARGET_PREFIX.length).trim();
  if (!encoded) {
    throw new Error("Octomnom reply target is missing encoded payload");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
  } catch (error) {
    throw new Error(
      `Invalid Octomnom reply target payload: ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  if (!parsed || typeof parsed !== "object") {
    throw new Error("Octomnom reply target payload must be an object");
  }

  const sessionId = typeof parsed.sessionId === "string" ? parsed.sessionId.trim() : "";
  const baseUrl = typeof parsed.baseUrl === "string" ? parsed.baseUrl.trim() : "";
  const bearerToken =
    typeof parsed.bearerToken === "string" && parsed.bearerToken.trim().length > 0
      ? parsed.bearerToken.trim()
      : undefined;
  if (!sessionId) {
    throw new Error("Octomnom reply target payload must include sessionId");
  }
  if (!baseUrl) {
    throw new Error("Octomnom reply target payload must include baseUrl");
  }

  return {
    sessionId,
    replyTarget: {
      baseUrl,
      bearerToken,
    },
  };
}

export function parseOctomnomTarget(raw: string): ParsedOctomnomTarget {
  const parsedReplyTarget = parseReplyTargetEnvelope(raw);
  if (parsedReplyTarget) {
    return parsedReplyTarget;
  }

  const sessionId = raw.trim().replace(TARGET_PREFIX_RE, "").trim();
  if (!sessionId) {
    throw new Error("Octomnom session_id is required");
  }
  return { sessionId };
}

export function normalizeOctomnomSessionTarget(raw: string): string | undefined {
  try {
    return parseOctomnomTarget(raw).sessionId;
  } catch {
    return undefined;
  }
}

export function formatOctomnomTarget(raw: string): string {
  return parseOctomnomTarget(raw).sessionId;
}

export function resolveOctomnomReplyTarget(raw: string): OctomnomReplyTargetOverride | undefined {
  return parseOctomnomTarget(raw).replyTarget;
}

export function encodeOctomnomReplyTarget(params: {
  sessionId: string;
  baseUrl: string;
  bearerToken?: string;
}): string {
  const sessionId = formatOctomnomTarget(params.sessionId);
  const baseUrl = params.baseUrl.trim();
  if (!baseUrl) {
    throw new Error("Octomnom reply target baseUrl is required");
  }
  const payload = {
    sessionId,
    baseUrl,
    ...(params.bearerToken?.trim() ? { bearerToken: params.bearerToken.trim() } : {}),
  };
  return `${REPLY_TARGET_PREFIX}${Buffer.from(JSON.stringify(payload), "utf8").toString("base64url")}`;
}

export function looksLikeOctomnomTargetId(raw: string): boolean {
  return Boolean(normalizeOctomnomSessionTarget(raw));
}
