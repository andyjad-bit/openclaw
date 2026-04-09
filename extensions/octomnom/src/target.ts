const TARGET_PREFIX_RE = /^(octomnom:|session:)/iu;

export function normalizeOctomnomSessionTarget(raw: string): string | undefined {
  const trimmed = raw.trim().replace(TARGET_PREFIX_RE, "").trim();
  return trimmed || undefined;
}

export function formatOctomnomTarget(raw: string): string {
  const sessionId = normalizeOctomnomSessionTarget(raw);
  if (!sessionId) {
    throw new Error("Octomnom session_id is required");
  }
  return sessionId;
}

export function looksLikeOctomnomTargetId(raw: string): boolean {
  return Boolean(normalizeOctomnomSessionTarget(raw));
}
