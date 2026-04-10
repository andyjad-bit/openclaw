import { describe, expect, it } from "vitest";
import {
  encodeOctomnomReplyTarget,
  formatOctomnomTarget,
  normalizeOctomnomSessionTarget,
  resolveOctomnomReplyTarget,
} from "./target.js";

describe("octomnom target helpers", () => {
  it("round-trips encoded reply targets", () => {
    const encoded = encodeOctomnomReplyTarget({
      sessionId: "session-123",
      baseUrl: "http://127.0.0.1:19091",
      bearerToken: "sample-token",
    });

    expect(formatOctomnomTarget(encoded)).toBe("session-123");
    expect(normalizeOctomnomSessionTarget(encoded)).toBe("session-123");
    expect(resolveOctomnomReplyTarget(encoded)).toEqual({
      baseUrl: "http://127.0.0.1:19091",
      bearerToken: "sample-token",
    });
  });

  it("preserves legacy plain session targets", () => {
    expect(formatOctomnomTarget("session:session-abc")).toBe("session-abc");
    expect(resolveOctomnomReplyTarget("session:session-abc")).toBeUndefined();
  });
});
